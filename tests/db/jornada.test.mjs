// Migração 010: diário do herói, retrato do mês, volta por cima, tela Jornada e resumo semanal.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(() => resetDatabase());

const LOOK = `'{"skin":"clara","hair":"longo","hairColor":"ruivo","tunic":"azul"}'`;
const personagem = (userId, nome) => sql(`SELECT * FROM api.create_character('${nome}', ${LOOK}, ARRAY['VIGOR'])`, { userId });
const tarefa = (userId, attribute = "INTELLECT") => {
    const id = sql("SELECT * FROM api.create_task('Tarefa', NULL, 1, (NOW() + INTERVAL '1 day')::timestamp)", { userId })[0].task_id;
    aged(id);
    sql(`SELECT * FROM api.set_task_attribute(${id}, '${attribute}')`, { userId });
    return id;
};
const concluir = (userId, id) => sql(`SELECT * FROM api.complete_task(${id})`, { userId })[0];
const diario = (userId) => sql(`SELECT kind, ref, title FROM hero_journal WHERE user_id = ${userId} ORDER BY entry_id`);
const tem = (userId, kind, ref) => diario(userId).some((j) => j.kind === kind && j.ref === ref);
const attrXp = (level) => sql(`SELECT game.attribute_xp_for_level(${level}) AS xp`)[0].xp;
// Tarefa concluída "há N dias", sem passar pelo jogo.
const concluidaHa = (userId, dias) => exec(`INSERT INTO active_tasks (user_id, title, weight_id, due_date, status, completed_at)
    VALUES (${userId}, 'Antiga', 1, NOW() - INTERVAL '${dias} days', 'COMPLETED', NOW() - INTERVAL '${dias} days')`);

test("diário: nível, patente, atributo de 5 em 5, sequência e personagem entram sozinhos", () => {
    const ana = createUser("j_ana");
    personagem(ana, "Ana");
    assert.ok(tem(ana, "CHARACTER", "1"));

    exec(`UPDATE users SET current_level = 6 WHERE user_id = ${ana}`);
    for (const n of ["2", "3", "4", "5", "6"]) assert.ok(tem(ana, "LEVEL", n), `nível ${n}`);
    assert.ok(diario(ana).some((j) => j.kind === "RANK" && j.title === "Virou Aprendiz"));

    exec(`INSERT INTO character_attributes (user_id, attribute, xp) VALUES (${ana}, 'VIGOR', ${attrXp(11)})
          ON CONFLICT (user_id, attribute) DO UPDATE SET xp = EXCLUDED.xp`);
    assert.ok(tem(ana, "ATTRIBUTE", "VIGOR:5") && tem(ana, "ATTRIBUTE", "VIGOR:10"));
    assert.ok(!tem(ana, "ATTRIBUTE", "VIGOR:6"), "só de 5 em 5");

    exec(`INSERT INTO user_streaks (user_id, current_streak, longest_streak) VALUES (${ana}, 7, 7)
          ON CONFLICT (user_id) DO UPDATE SET current_streak = 7, longest_streak = GREATEST(user_streaks.longest_streak, 7)`);
    assert.ok(tem(ana, "STREAK", "7"));
    exec(`UPDATE user_streaks SET current_streak = 0 WHERE user_id = ${ana}`);
    exec(`UPDATE user_streaks SET current_streak = 7 WHERE user_id = ${ana}`);
    assert.equal(diario(ana).filter((j) => j.kind === "STREAK").length, 1, "o mesmo marco não repete");
});

test("diário: preenchimento do passado pelos níveis e pelos dias seguidos", () => {
    const bia = createUser("j_bia");
    const req = sql("SELECT level_number, xp_required FROM levels WHERE level_number IN (2, 3) ORDER BY 1");
    exec(`UPDATE users SET current_level = 3 WHERE user_id = ${bia}`);
    exec(`DELETE FROM hero_journal WHERE user_id = ${bia}`);
    exec(`INSERT INTO xp_history (user_id, transaction_type, description, xp_amount, accumulated_xp, created_at, source_type) VALUES
          (${bia}, 'EARNED', 'x', 1, ${req[0].xp_required}, '2026-03-01 10:00', 'TASK'),
          (${bia}, 'EARNED', 'x', 1, ${req[1].xp_required}, '2026-04-02 10:00', 'TASK')`);
    exec(`INSERT INTO user_streak_days (user_id, activity_date) SELECT ${bia}, DATE '2026-05-01' + g FROM generate_series(0, 7) g`);
    exec("SELECT game.backfill_journal()");
    const rows = sql(`SELECT kind, ref, occurred_at::date AS d FROM hero_journal WHERE user_id = ${bia} AND kind IN ('LEVEL', 'STREAK') ORDER BY 1, 2`);
    assert.deepEqual(rows, [
        { kind: "LEVEL", ref: "2", d: "2026-03-01" }, { kind: "LEVEL", ref: "3", d: "2026-04-02" },
        { kind: "STREAK", ref: "7", d: "2026-05-07" }]);
    exec("SELECT game.backfill_journal()");
    assert.equal(sql(`SELECT COUNT(*)::int AS n FROM hero_journal WHERE user_id = ${bia} AND kind = 'LEVEL'`)[0].n, 2, "pode rodar de novo");
});

test("volta por cima: 3+ dias fora dobra o XP de atributo e o ouro das missões do dia", () => {
    const caio = createUser("j_caio");
    const dani = createUser("j_dani");
    concluidaHa(caio, 4); // 3 dias inteiros fora
    concluidaHa(dani, 2); // só 1 dia fora: dia normal
    assert.equal(sql(`SELECT game.comeback_days(${caio}) AS d`)[0].d, 3);
    assert.equal(sql(`SELECT game.comeback_days(${dani}) AS d`)[0].d, null);

    const hojeCaio = sql("SELECT * FROM api.today()", { userId: caio })[0];
    const hojeDani = sql("SELECT * FROM api.today()", { userId: dani })[0];
    assert.deepEqual(hojeCaio.comeback, { days_away: 3 });
    assert.equal(hojeDani.comeback, null);
    assert.equal(hojeCaio.missions[0].gold, 2 * sql(`SELECT gold FROM daily_missions WHERE user_id = ${caio} AND slot = 1 AND mission_date = CURRENT_DATE`)[0].gold);

    const a = concluir(caio, tarefa(caio));
    const b = concluir(dani, tarefa(dani));
    assert.equal(a.xp_awarded, b.xp_awarded, "o XP geral não muda");
    assert.equal(a.attribute_xp_awarded, 2 * b.attribute_xp_awarded);
    assert.ok(tem(caio, "COMEBACK", sql("SELECT CURRENT_DATE::text AS d")[0].d));

    // A segunda tarefa do dia da volta também dobra (a conta olha antes de hoje).
    assert.equal(concluir(caio, tarefa(caio)).attribute_xp_awarded, a.attribute_xp_awarded);

    // Missão de "concluir 1 tarefa" fechada na volta paga o dobro.
    exec(`UPDATE daily_missions SET kind = 'TASKS_COUNT', target = 1, gold = 10, completed_at = NULL WHERE user_id = ${caio} AND mission_date = CURRENT_DATE`);
    const antes = sql(`SELECT gold FROM user_gold WHERE user_id = ${caio}`)[0].gold;
    sql("SELECT * FROM api.today()", { userId: caio });
    assert.equal(sql(`SELECT gold FROM user_gold WHERE user_id = ${caio}`)[0].gold - antes, 60);
});

test("jornada: dia 1, números, diário, retrato do mês guardado uma vez e o ano", () => {
    const eva = createUser("j_eva");
    personagem(eva, "Eva");
    concluir(eva, tarefa(eva, "VIGOR"));
    concluir(eva, tarefa(eva, "VIGOR"));
    concluir(eva, tarefa(eva, "SPIRIT"));

    const j = sql("SELECT * FROM api.journey()", { userId: eva })[0];
    assert.equal(j.day_one.level, 1);
    assert.equal(j.now.name, "Eva");
    assert.equal(j.stats.tasks_completed, 3);
    assert.equal(j.stats.active_days, 1);
    assert.equal(j.journal[0].kind !== undefined, true);
    assert.equal(j.snapshots.length, 1);
    assert.equal(j.snapshots[0].stats.tasks_completed, 3);
    assert.equal(j.year.tasks_completed, 3);
    assert.equal(j.year.top_attribute, "VIGOR");

    concluir(eva, tarefa(eva));
    const k = sql("SELECT * FROM api.journey()", { userId: eva })[0];
    assert.equal(k.snapshots.length, 1, "um retrato por mês");
    assert.equal(k.snapshots[0].stats.tasks_completed, 3, "o retrato guarda como estava");
    assert.equal(sql("SELECT * FROM api.journey(2020)", { userId: eva })[0].year.tasks_completed, 0);
    assert.throws(() => sql("SELECT * FROM api.journey()"), /./, "sem login não lê");
});

test("resumo semanal: domingo a partir das 18 h, desligável", () => {
    const fabio = createUser("j_fabio");
    sql(`SELECT * FROM api.save_push_subscription('https://push.exemplo.com/j/1', '${"B".repeat(87)}', 'auth-1234567')`, { userId: fabio });
    concluir(fabio, tarefa(fabio));
    const domingo = sql("SELECT (date_trunc('week', CURRENT_DATE) + INTERVAL '6 days 19 hours')::timestamp::text AS t")[0].t;
    const sabado = sql("SELECT (date_trunc('week', CURRENT_DATE) + INTERVAL '5 days 19 hours')::timestamp::text AS t")[0].t;
    const semana = (t) => sql(`SELECT * FROM game.push_due_users('${t}'::timestamp)`).filter((r) => r.user_id === fabio && r.kind === "WEEKLY");

    const [r] = semana(domingo);
    assert.match(r.title, /Sua semana/);
    assert.match(r.body, /^1 tarefa e \+\d+ XP/);
    assert.equal(r.url, "./dashboard.html#journey");
    assert.deepEqual(semana(sabado), []);

    sql("SELECT * FROM api.set_reminders(true, 19, true, false)", { userId: fabio });
    assert.deepEqual(semana(domingo), []);
});
