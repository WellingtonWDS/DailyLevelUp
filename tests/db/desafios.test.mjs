// Migração 012: desafios com aposta de ouro e ligas semanais.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(() => resetDatabase());

const como = (userId, q) => sql(q, { userId });
const ouro = (userId) => sql(`SELECT COALESCE((SELECT gold FROM user_gold WHERE user_id = ${userId}), 0) AS g`)[0].g;
const darOuro = (userId, g) => exec(`INSERT INTO user_gold (user_id, gold) VALUES (${userId}, ${g}) ON CONFLICT (user_id) DO UPDATE SET gold = ${g}`);
const amigos = (a, b) => exec(`INSERT INTO friendships (user_a, user_b, requested_by, status) VALUES (${Math.min(a, b)}, ${Math.max(a, b)}, ${a}, 'ACCEPTED')`);
const tarefa = (userId, { rapida = false } = {}) => {
    const id = sql("SELECT * FROM api.create_task('Tarefa', NULL, 1, (NOW() + INTERVAL '1 day')::timestamp)", { userId })[0].task_id;
    if (!rapida) aged(id);
    return sql(`SELECT * FROM api.complete_task(${id})`, { userId })[0];
};
const desafios = (userId) => como(userId, "SELECT * FROM api.challenges()");

test("desafio: só entre amigos, aposta coberta, relâmpago não conta e o vencedor leva tudo", () => {
    const ana = createUser("d_ana");
    const bia = createUser("d_bia");
    const caio = createUser("d_caio");
    darOuro(ana, 100); darOuro(bia, 30);

    assert.throws(() => como(ana, `SELECT * FROM api.challenge_friend(${caio}, 10)`), /amigos/);
    amigos(ana, bia);
    assert.throws(() => como(ana, `SELECT * FROM api.challenge_friend(${bia}, 101)`), /0 a 100/);
    const { challenge_id: id } = como(ana, `SELECT * FROM api.challenge_friend(${bia}, 50)`)[0];
    assert.equal(ouro(ana), 50, "a aposta sai na hora");
    assert.throws(() => como(ana, `SELECT * FROM api.challenge_friend(${bia}, 0)`), /já têm um desafio/);

    assert.throws(() => como(bia, `SELECT * FROM api.respond_challenge(${id}, true)`), /insuficiente/);
    darOuro(bia, 60);
    como(bia, `SELECT * FROM api.respond_challenge(${id}, true)`);
    assert.equal(ouro(bia), 10);

    tarefa(ana); tarefa(ana); tarefa(bia); tarefa(bia, { rapida: true });
    const [d] = desafios(ana);
    assert.equal(d.status, "ACTIVE");
    assert.equal(d.my_tasks, 2);
    assert.equal(d.their_tasks, 1, "relâmpago não conta");

    // O desafio acaba agora: as tarefas e o início vão para meia hora atrás.
    exec(`UPDATE active_tasks SET completed_at = completed_at - INTERVAL '30 minutes', created_at = created_at - INTERVAL '30 minutes' WHERE user_id IN (${ana}, ${bia})`);
    exec(`UPDATE challenges SET starts_at = LOCALTIMESTAMP - INTERVAL '1 hour', ends_at = LOCALTIMESTAMP - INTERVAL '1 minute' WHERE challenge_id = ${id}`);
    const [fim] = desafios(bia);
    assert.equal(fim.status, "DONE");
    assert.equal(fim.won, false);
    assert.equal(ouro(ana), 50 + 100);
    assert.equal(sql(`SELECT title FROM hero_journal WHERE user_id = ${ana} AND kind = 'CHALLENGE'`)[0].title, "Venceu o desafio contra d_bia (2 × 1)");
});

test("desafio: empate devolve; recusar, cancelar e convite vencido devolvem a aposta", () => {
    const eva = createUser("d_eva");
    const fabio = createUser("d_fabio");
    amigos(eva, fabio);
    darOuro(eva, 100); darOuro(fabio, 100);

    const a = como(eva, `SELECT * FROM api.challenge_friend(${fabio}, 20)`)[0].challenge_id;
    como(fabio, `SELECT * FROM api.respond_challenge(${a}, true)`);
    exec(`UPDATE challenges SET ends_at = LOCALTIMESTAMP WHERE challenge_id = ${a}`);
    desafios(eva);
    assert.deepEqual([ouro(eva), ouro(fabio)], [100, 100], "0 × 0 é empate");

    const b = como(eva, `SELECT * FROM api.challenge_friend(${fabio}, 30)`)[0].challenge_id;
    como(fabio, `SELECT * FROM api.respond_challenge(${b}, false)`);
    assert.equal(ouro(eva), 100);

    const c = como(eva, `SELECT * FROM api.challenge_friend(${fabio}, 30)`)[0].challenge_id;
    assert.throws(() => como(fabio, `SELECT * FROM api.cancel_challenge(${c})`), /Só dá para cancelar/);
    como(eva, `SELECT * FROM api.cancel_challenge(${c})`);
    assert.equal(ouro(eva), 100);

    const d = como(eva, `SELECT * FROM api.challenge_friend(${fabio}, 30)`)[0].challenge_id;
    exec(`UPDATE challenges SET created_at = LOCALTIMESTAMP - INTERVAL '4 days' WHERE challenge_id = ${d}`);
    desafios(fabio);
    assert.equal(sql(`SELECT status FROM challenges WHERE challenge_id = ${d}`)[0].status, "EXPIRED");
    assert.equal(ouro(eva), 100);
});

test("liga: opcional, grupo de até 30, mostra só nome, patente e XP; sobe, desce e paga o pódio", () => {
    const quem = Array.from({ length: 6 }, (_, i) => createUser(`l_${i}`));
    assert.equal(como(quem[0], "SELECT * FROM api.league()")[0].joined, false);

    for (const u of quem) como(u, "SELECT * FROM api.join_league()");
    // Semana passada: um grupo de 6 no Prata, com XP de 60 a 10.
    const passada = sql("SELECT (date_trunc('week', CURRENT_DATE) - INTERVAL '7 days')::date::text AS d")[0].d;
    quem.forEach((u, i) => {
        exec(`UPDATE league_players SET tier = 'PRATA' WHERE user_id = ${u}`);
        exec(`INSERT INTO league_entries (user_id, week_start, tier, group_no) VALUES (${u}, '${passada}', 'PRATA', 1)`);
        exec(`INSERT INTO xp_history (user_id, transaction_type, description, xp_amount, accumulated_xp, created_at, source_type)
              VALUES (${u}, 'EARNED', 'x', ${60 - i * 10}, 0, '${passada}'::date + 2, 'TASK')`);
    });

    const g0 = ouro(quem[0]);
    const l = como(quem[0], "SELECT * FROM api.league()")[0];
    assert.equal(l.joined, true);
    assert.equal(l.last_result.result, "UP");
    assert.equal(l.tier, "OURO");
    assert.equal(ouro(quem[0]) - g0, 30, "1º lugar");
    assert.deepEqual(Object.keys(l.standings[0]).sort(), ["is_me", "name", "position", "rank", "xp"]);

    assert.equal(como(quem[5], "SELECT * FROM api.league()")[0].tier, "BRONZE", "o último desce");
    assert.equal(como(quem[2], "SELECT * FROM api.league()")[0].tier, "PRATA", "o meio fica");

    // Esta semana cada um entra no grupo da sua nova divisão.
    tarefa(quem[2]);
    const meio = como(quem[2], "SELECT * FROM api.league()")[0];
    assert.equal(meio.standings.find((s) => s.is_me).xp > 0, true);

    como(quem[2], "SELECT * FROM api.leave_league()");
    assert.equal(como(quem[3], "SELECT * FROM api.league()")[0].standings.length, 1, "quem sai some da tabela");
});
