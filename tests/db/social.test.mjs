// Migração 011: anti-trapaça, amigos, times, chefão semanal e privacidade.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser } from "./db.mjs";

before(() => resetDatabase());

const tarefa = (userId, attribute = "VIGOR", { antiga = true } = {}) => {
    const id = sql("SELECT * FROM api.create_task('Tarefa', NULL, 1, (NOW() + INTERVAL '1 day')::timestamp)", { userId })[0].task_id;
    sql(`SELECT * FROM api.set_task_attribute(${id}, '${attribute}')`, { userId });
    // Criada há 1 hora: não é relâmpago.
    if (antiga) exec(`UPDATE active_tasks SET created_at = LOCALTIMESTAMP - INTERVAL '1 hour' WHERE task_id = ${id}`);
    return id;
};
const concluir = (userId, id) => sql(`SELECT * FROM api.complete_task(${id})`, { userId })[0];
const como = (userId, q) => sql(q, { userId });
const ouro = (userId) => sql(`SELECT COALESCE((SELECT gold FROM user_gold WHERE user_id = ${userId}), 0) AS g`)[0].g;

test("tarefa relâmpago dá metade do XP e não conta para o time", () => {
    const ana = createUser("s_ana");
    const normal = concluir(ana, tarefa(ana));
    const rapida = concluir(ana, tarefa(ana, "VIGOR", { antiga: false }));
    assert.equal(normal.quick_task, false);
    assert.equal(rapida.quick_task, true);
    assert.equal(rapida.base_xp_reward, Math.floor(normal.base_xp_reward / 2));

    como(ana, "SELECT * FROM api.create_team('Relâmpagos')");
    const antes = como(ana, "SELECT * FROM api.team()")[0].week.tasks;
    concluir(ana, tarefa(ana, "VIGOR", { antiga: false }));
    assert.equal(como(ana, "SELECT * FROM api.team()")[0].week.tasks, antes, "relâmpago não conta");
    concluir(ana, tarefa(ana));
    assert.equal(como(ana, "SELECT * FROM api.team()")[0].week.tasks, antes + 1);
});

test("teto de 150 XP por atributo por dia", () => {
    const bia = createUser("s_bia");
    exec(`INSERT INTO attribute_xp_daily (user_id, attribute, day, xp) VALUES (${bia}, 'SPIRIT', CURRENT_DATE, 145)`);
    const r = concluir(bia, tarefa(bia, "SPIRIT"));
    assert.equal(r.attribute_xp_awarded, 5);
    assert.equal(r.attribute_capped, true);
    assert.equal(concluir(bia, tarefa(bia, "SPIRIT")).attribute_xp_awarded, 0);
    assert.ok(concluir(bia, tarefa(bia, "VIGOR")).attribute_xp_awarded > 0, "outro atributo segue livre");
});

test("amigos: pedido, aceite, perfil sem tarefas, parabéns uma vez por dia e privacidade", () => {
    const caio = createUser("s_caio");
    const dani = createUser("s_dani");
    const eva = createUser("s_eva");

    assert.throws(() => como(caio, "SELECT * FROM api.request_friend('ninguem_aqui')"), /Ninguém/);
    assert.throws(() => como(caio, "SELECT * FROM api.request_friend('s_caio')"), /você/);
    assert.equal(como(caio, "SELECT * FROM api.request_friend('S_Dani')")[0].status, "PENDING");
    assert.deepEqual(como(dani, "SELECT * FROM api.friends()")[0].incoming, [{ user_id: caio, username: "s_caio" }]);
    assert.throws(() => como(caio, `SELECT * FROM api.cheer(${dani})`), /amigos/, "pendente ainda não vê");

    como(dani, `SELECT * FROM api.respond_friend(${caio}, true)`);
    const [amigo] = como(caio, "SELECT * FROM api.friends()")[0].friends;
    assert.deepEqual(Object.keys(amigo).sort(),
        ["achievements", "appearance", "cheered_today", "current_streak", "level", "name", "rank", "user_id", "username"]);

    assert.equal(como(caio, `SELECT * FROM api.cheer(${dani})`)[0].sent, true);
    assert.equal(como(caio, `SELECT * FROM api.cheer(${dani})`)[0].sent, false);
    assert.equal(como(dani, "SELECT * FROM api.friends()")[0].cheers.length, 1);
    assert.throws(() => como(eva, `SELECT * FROM api.cheer(${caio})`), /amigos/);

    // Pedido cruzado vira amizade; remover desfaz.
    como(eva, "SELECT * FROM api.request_friend('s_caio')");
    assert.equal(como(caio, "SELECT * FROM api.request_friend('s_eva')")[0].status, "ACCEPTED");
    como(caio, `SELECT * FROM api.remove_friend(${eva})`);
    assert.equal(como(eva, "SELECT * FROM api.friends()")[0].friends.length, 0);

    // As tabelas não abrem direto para quem usa o app.
    assert.throws(() => exec("SET ROLE dlu_authenticated; SELECT * FROM friendships"), /permission denied/);
});

test("times: código, limite de 10, chefão, missão, recompensa, líder e saída", () => {
    const lider = createUser("s_lider");
    const { invite_code } = como(lider, "SELECT * FROM api.create_team('Guilda do Café')")[0];
    assert.match(invite_code, /^[A-HJ-NP-Z2-9]{6}$/);
    assert.throws(() => como(lider, "SELECT * FROM api.create_team('Outro')"), /já está num time/);

    const membros = Array.from({ length: 9 }, (_, i) => createUser(`s_m${i}`));
    for (const m of membros) como(m, `SELECT * FROM api.join_team('${invite_code.toLowerCase()}')`);
    const extra = createUser("s_extra");
    assert.throws(() => como(extra, `SELECT * FROM api.join_team('${invite_code}')`), /10 pessoas/);
    assert.throws(() => como(extra, "SELECT * FROM api.join_team('ZZZZZZ')"), /não encontrado/);

    // Colega de time vê o perfil e pode mandar parabéns sem ser amigo.
    assert.equal(como(membros[0], `SELECT * FROM api.cheer(${membros[1]})`)[0].sent, true);

    // Chefão com pouca vida para o teste: a próxima tarefa derruba e paga quem ajudou.
    como(lider, "SELECT * FROM api.team()"); // cria a semana
    exec(`UPDATE team_weeks SET boss_hp = 1, mission_target = 1`);
    const g0 = ouro(membros[0]);
    const g1 = ouro(membros[1]);
    concluir(membros[0], tarefa(membros[0]));
    const t = como(lider, "SELECT * FROM api.team()")[0];
    assert.equal(t.week.defeated, true);
    assert.equal(t.week.mission_done, true);
    assert.equal(t.members.length, 10);
    assert.equal(t.members[0].user_id, membros[0], "quem mais bateu vem primeiro");
    assert.equal(ouro(membros[0]) - g0, 90, "60 do chefão + 30 da missão");
    assert.equal(ouro(membros[1]) - g1, 0, "quem não ajudou não ganha");
    assert.equal(sql(`SELECT COUNT(*)::int AS n FROM hero_journal WHERE user_id = ${membros[0]} AND kind = 'BOSS'`)[0].n, 1);

    // Só o líder tira alguém e troca o código.
    assert.throws(() => como(membros[0], `SELECT * FROM api.kick_member(${membros[1]})`), /líder/);
    como(lider, `SELECT * FROM api.kick_member(${membros[8]})`);
    const novo = como(lider, "SELECT * FROM api.new_team_code()")[0].invite_code;
    assert.notEqual(novo, invite_code);
    assert.throws(() => como(extra, `SELECT * FROM api.join_team('${invite_code}')`), /não encontrado/);

    // O líder sai: o mais antigo assume.
    como(lider, "SELECT * FROM api.leave_team()");
    assert.equal(como(membros[0], "SELECT * FROM api.team()")[0].is_leader, true);
    assert.deepEqual(como(lider, "SELECT * FROM api.team()"), []);
});
