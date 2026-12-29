// Laço diário (migração 005): meta, sequência pela meta, missões, baú, expedição e ouro.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(resetDatabase);

const SIMPLES = 1, MODERADA = 2;
const tarefa = (userId, weight = SIMPLES, prazo = "NOW() + INTERVAL '1 day'") =>
    aged(sql(`SELECT * FROM api.create_task('Tarefa de teste', NULL, ${weight}, (${prazo})::timestamp)`, { userId })[0].task_id);
const concluir = (userId, taskId) => sql(`SELECT * FROM api.complete_task(${taskId})`, { userId })[0];
const hoje = (userId) => sql("SELECT * FROM api.today()", { userId })[0];
const meta = (userId, goal) => sql(`SELECT * FROM api.set_daily_goal('${goal}')`, { userId })[0];
const ouro = (userId) => sql(`SELECT gold FROM user_gold WHERE user_id = ${userId}`)[0]?.gold ?? 0;
// Troca as missões de hoje por missões conhecidas (o sorteio é aleatório).
function missoesFixas(userId, kinds) {
    hoje(userId);
    kinds.forEach(([kind, target, attribute = null], i) =>
        exec(`UPDATE daily_missions SET kind = '${kind}', target = ${target}, attribute = ${attribute ? `'${attribute}'` : "NULL"},
              title = '${kind}', gold = 10 WHERE user_id = ${userId} AND mission_date = CURRENT_DATE AND slot = ${i + 1}`));
}

test("meta: Leve por padrão, valores 10/25/50 e escolha validada", () => {
    const ana = createUser("l_ana");
    const h = hoje(ana);
    assert.equal(h.goal, "LEVE");
    assert.equal(h.goal_xp, 10);
    assert.equal(h.goal_progress, 0);
    assert.deepEqual(meta(ana, "REGULAR"), { goal: "REGULAR", goal_xp: 25 });
    assert.deepEqual(meta(ana, "INTENSA"), { goal: "INTENSA", goal_xp: 50 });
    assert.throws(() => meta(ana, "MAXIMA"), /Meta inválida/);
});

test("sequência: o dia só conta quando a meta fecha", () => {
    const bia = createUser("l_bia");
    meta(bia, "REGULAR");
    const r1 = concluir(bia, tarefa(bia));
    assert.equal(r1.streak.qualified, false, "10 de 25 XP: ainda não conta");
    assert.equal(r1.streak.current_streak, 0);

    const r2 = concluir(bia, tarefa(bia, MODERADA));
    assert.equal(r2.streak.qualified, true, "35 de 25 XP: conta");
    assert.equal(r2.streak.current_streak, 1);
    const h = hoje(bia);
    assert.equal(h.goal_progress, 35);
    assert.equal(h.goal_met, true);
});

test("na Leve, uma tarefa simples no prazo conta, como antes", () => {
    const cid = createUser("l_cid");
    assert.equal(concluir(cid, tarefa(cid)).streak.current_streak, 1);
});

test("se a tarefa que fecha a meta está atrasada, vale outra concluída no prazo hoje", () => {
    const davi = createUser("l_davi");
    meta(davi, "REGULAR");
    concluir(davi, tarefa(davi));                                            // no prazo, 10 XP
    const r = concluir(davi, tarefa(davi, MODERADA, "NOW() - INTERVAL '1 day'")); // atrasada, fecha a meta
    assert.equal(r.streak.qualified, true);
    assert.equal(r.streak.current_streak, 1);
});

test("missões: 3 por dia, a 1ª no atributo mais fraco, tipos diferentes e sorteio fixo no dia", () => {
    const eva = createUser("l_eva");
    sql(`SELECT * FROM api.create_character('Eva', '{"skin":"clara","hair":"longo","hairColor":"ruivo","tunic":"azul"}', ARRAY['VIGOR'])`, { userId: eva });
    exec(`INSERT INTO character_attributes (user_id, attribute, xp)
          SELECT ${eva}, a, 100 FROM unnest(ARRAY['VIGOR','INTELLECT','SPIRIT','DISCIPLINE']) a
          ON CONFLICT (user_id, attribute) DO UPDATE SET xp = 100`);

    const m = hoje(eva).missions;
    assert.equal(m.length, 3);
    assert.equal(m[0].kind, "ATTRIBUTE_TASK");
    assert.equal(m[0].attribute, "CHARISMA");
    assert.equal(m[0].title, "Conclua 1 tarefa de Carisma");
    assert.equal(new Set(m.map((x) => x.kind)).size, 3);
    assert.ok(!m.some((x) => x.kind === "RECURRENT"), "sem recorrente ativa, não sorteia missão de recorrente");
    assert.deepEqual(hoje(eva).missions.map((x) => x.title), m.map((x) => x.title));
});

test("missão cumprida paga o ouro uma vez só", () => {
    const fabio = createUser("l_fabio");
    missoesFixas(fabio, [["TASKS_COUNT", 1], ["TASKS_COUNT", 2], ["HARD_TASK", 1]]);
    concluir(fabio, tarefa(fabio));
    let m = hoje(fabio).missions;
    assert.deepEqual(m.map((x) => [x.progress, x.completed]), [[1, true], [1, false], [0, false]]);
    assert.equal(ouro(fabio), 10);
    hoje(fabio);
    assert.equal(ouro(fabio), 10, "ler de novo não paga de novo");
    assert.equal(sql(`SELECT COUNT(*)::int AS n FROM gold_history WHERE user_id = ${fabio} AND source = 'MISSION'`)[0].n, 1);
});

test("progresso de cada tipo de missão", () => {
    const gil = createUser("l_gil");
    const t1 = tarefa(gil, MODERADA);
    sql(`SELECT * FROM api.set_task_attribute(${t1}, 'SPIRIT')`, { userId: gil });
    concluir(gil, t1);
    concluir(gil, tarefa(gil, SIMPLES, "NOW() - INTERVAL '1 hour'"));
    const p = (kind, attr = null) => sql(`SELECT game.mission_progress(${gil}, '${kind}', ${attr ? `'${attr}'` : "NULL"}, CURRENT_DATE) AS n`)[0].n;
    assert.equal(p("TASKS_COUNT"), 2);
    assert.equal(p("ATTRIBUTE_TASK", "SPIRIT"), 1);
    assert.equal(p("ATTRIBUTE_TASK", "VIGOR"), 0);
    assert.equal(p("ON_TIME"), 1);
    assert.equal(p("HARD_TASK"), 1);
    assert.equal(p("XP_EARNED"), 35);
    assert.equal(p("RECURRENT"), 0);

    exec(`INSERT INTO xp_history (user_id, transaction_type, description, xp_amount, accumulated_xp, created_at, source_type)
          VALUES (${gil}, 'EARNED', 'teste', 10, 10, CURRENT_DATE - 1 + TIME '09:00', 'TASK')`);
    assert.equal(sql(`SELECT game.mission_progress(${gil}, 'GOAL_BEFORE_NOON', NULL, CURRENT_DATE - 1) AS n`)[0].n, 1);
});

test("baú: só com as 3 missões, uma vez por dia, dá ouro ou escudo", () => {
    const hugo = createUser("l_hugo");
    missoesFixas(hugo, [["TASKS_COUNT", 1], ["XP_EARNED", 10], ["ON_TIME", 1]]);
    assert.equal(hoje(hugo).chest.available, false);
    assert.throws(() => sql("SELECT * FROM api.open_daily_chest()", { userId: hugo }), /Cumpra as 3 missões/);

    concluir(hugo, tarefa(hugo));
    assert.equal(hoje(hugo).chest.available, true);
    const ouroAntes = ouro(hugo);
    const b = sql("SELECT * FROM api.open_daily_chest()", { userId: hugo })[0];
    if (b.reward_type === "GOLD") {
        assert.ok(b.amount >= 30 && b.amount <= 60);
        assert.equal(b.gold, ouroAntes + b.amount);
    } else {
        assert.equal(b.reward_type, "SHIELD");
        assert.equal(b.available_shields, 1);
    }
    assert.throws(() => sql("SELECT * FROM api.open_daily_chest()", { userId: hugo }), /já foi aberto/);
    const h = hoje(hugo);
    assert.equal(h.chest.available, false);
    assert.equal(h.chest.opened.reward_type, b.reward_type);
});

test("expedição: teto de 12 h, consistência e coleta", () => {
    const ines = createUser("l_ines");
    hoje(ines);
    exec(`UPDATE user_gold SET expedition_collected_at = NOW() - INTERVAL '20 hours' WHERE user_id = ${ines}`);

    const e = hoje(ines).expedition;
    assert.equal(Number(e.hours), 12);
    assert.equal(Number(e.multiplier), 0.5);
    assert.equal(e.reason, "Meta de ontem não cumprida");
    assert.equal(e.gold_ready, 30); // 5 × 1,02 × 0,5 × 12 = 30,6

    const c = sql("SELECT * FROM api.collect_expedition()", { userId: ines })[0];
    assert.equal(c.gold_collected, 30);
    assert.equal(c.gold, 30);
    assert.throws(() => sql("SELECT * FROM api.collect_expedition()", { userId: ines }), /ainda não juntou/);

    exec(`INSERT INTO user_streak_days (user_id, activity_date) VALUES (${ines}, CURRENT_DATE - 1)`);
    assert.equal(Number(hoje(ines).expedition.multiplier), 1);
    exec(`INSERT INTO user_streaks (user_id, current_streak, longest_streak) VALUES (${ines}, 30, 30)
          ON CONFLICT (user_id) DO UPDATE SET current_streak = 30, longest_streak = 30`);
    assert.equal(Number(hoje(ines).expedition.multiplier), 1.4);
});

test("sem login, nada responde", () => {
    for (const q of ["api.today()", "api.open_daily_chest()", "api.collect_expedition()", "api.set_daily_goal('LEVE')"]) {
        assert.throws(() => sql(`SELECT * FROM ${q}`), /não autenticado/, q);
    }
});
