// Árvore de habilidades (migração 006): PH, nós, efeitos, refazer, marcos e recuperar a sequência.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(resetDatabase);

const tree = (userId) => sql("SELECT * FROM api.skill_tree()", { userId })[0];
const unlock = (userId, key) => sql(`SELECT * FROM api.unlock_skill('${key}')`, { userId })[0];
const node = (t, key) => t.nodes.find((n) => n.key === key);
// Desbloqueia o nó e todos os que vêm antes dele no ramo.
const unlockTo = (userId, key) => sql(`WITH RECURSIVE c AS (
        SELECT node_key, parent_key, tier FROM skill_nodes WHERE node_key = '${key}'
        UNION ALL SELECT n.node_key, n.parent_key, n.tier FROM skill_nodes n JOIN c ON n.node_key = c.parent_key)
    SELECT node_key FROM c WHERE node_key NOT IN (SELECT node_key FROM user_skills WHERE user_id = ${userId})
    ORDER BY tier`).forEach((r) => unlock(userId, r.node_key));
const setXp = (userId, attribute, xp) => exec(`INSERT INTO character_attributes (user_id, attribute, xp) VALUES (${userId}, '${attribute}', ${xp})
    ON CONFLICT (user_id, attribute) DO UPDATE SET xp = ${xp}`);
const attrXpForLevel = (level) => sql(`SELECT game.attribute_xp_for_level(${level}) AS xp`)[0].xp;
const hoje = (userId) => sql("SELECT * FROM api.today()", { userId })[0];
const setGold = (userId, gold) => exec(`INSERT INTO user_gold (user_id, gold) VALUES (${userId}, ${gold}) ON CONFLICT (user_id) DO UPDATE SET gold = ${gold}`);
const tarefa = (userId, attribute) => {
    const id = sql(`SELECT * FROM api.create_task('Treino', NULL, 1, (NOW() + INTERVAL '1 day')::timestamp)`, { userId })[0].task_id;
    aged(id);
    sql(`SELECT * FROM api.set_task_attribute(${id}, '${attribute}')`, { userId });
    return id;
};

test("PH: 1 por nível geral, 1 a cada 5 níveis de atributo, 1 por marco de sequência", () => {
    const ana = createUser("a_ana");
    exec(`UPDATE users SET current_level = 13 WHERE user_id = ${ana}`);
    setXp(ana, "VIGOR", attrXpForLevel(10));
    exec(`INSERT INTO user_streaks (user_id, current_streak, longest_streak) VALUES (${ana}, 0, 30)`);
    const p = tree(ana).points;
    assert.deepEqual(p, { from_level: 13, from_attributes: 2, from_milestones: 2, from_achievements: 0, earned: 17, spent: 0, available: 17 });
    assert.deepEqual(tree(ana).milestones.map((m) => m.reached), [true, true, false, false]);
});

test("desbloquear: nó ligado antes, nível do atributo, nós que ainda não existem e PH livres", () => {
    const bia = createUser("a_bia"); // nível 1: 1 PH
    assert.throws(() => unlock(bia, "VIGOR_S1"), /nó ligado a este/);
    assert.equal(unlock(bia, "VIGOR_1").available_points, 0);
    assert.throws(() => unlock(bia, "SPIRIT_1"), /pontos de habilidade livres/);
    assert.throws(() => unlock(bia, "VIGOR_1"), /já tem/);

    exec(`UPDATE users SET current_level = 5 WHERE user_id = ${bia}`);
    assert.throws(() => unlock(bia, "VIGOR_S1"), /Vigor no nível 2/);
    assert.throws(() => unlock(bia, "NADA"), /Habilidade inválida/);

    const t = tree(bia);
    assert.equal(t.nodes.length, 60);
    assert.equal(node(t, "VIGOR_1").unlocked, true);
    assert.equal(node(t, "VIGOR_S1").can_unlock, false);
    assert.equal(node(t, "SPIRIT_1").can_unlock, true);
    assert.equal(node(t, "INTELLECT_3").coming_soon, null, "016: o nó do baú vale");
    assert.equal(t.nodes.filter((n) => n.coming_soon).length, 0, "nenhum nó travado à espera de mecânica");
    assert.equal(node(t, "CHARISMA_3").coming_soon, null, "011: o nó de time vale");
    assert.deepEqual(node(t, "VIGOR_A1"), { ...node(t, "VIGOR_A1"), parent: "VIGOR_S1", path: "A", notable: false });
    assert.deepEqual(t.bonuses, [{ effect: "ATTR_XP_VIGOR", value: 5, cap: 25 }]);
    for (const a of ["VIGOR", "INTELLECT", "SPIRIT", "CHARISMA", "DISCIPLINE"]) {
        assert.equal(t.nodes.filter((n) => n.attribute === a).length, 12, a);
        assert.equal(t.nodes.filter((n) => n.attribute === a && n.notable).length, 5, a);
    }
});

test("bônus no XP do atributo: camada 1 +5% e Espírito 3 dobra a 1ª tarefa do dia", () => {
    const cid = createUser("a_cid");
    exec(`UPDATE users SET current_level = 10 WHERE user_id = ${cid}`);
    setXp(cid, "SPIRIT", attrXpForLevel(15));
    unlockTo(cid, "SPIRIT_3");
    unlock(cid, "VIGOR_1");

    const done = (attr) => sql(`SELECT * FROM api.complete_task(${tarefa(cid, attr)})`, { userId: cid })[0];
    const first = done("VIGOR");   // 1ª do dia: 10 × (1 + 0,05 + 1) = 20,5 → 21
    assert.equal(first.attribute_xp_awarded, 21);
    const second = done("VIGOR");  // 10 × 1,05 = 10,5 → 11
    assert.equal(second.attribute_xp_awarded, 11);
    assert.equal(second.xp_awarded, 10, "o XP geral não muda");
});

test("Vigor 2 permite 4 escudos; Vigor 3 dá 1 escudo ao chegar a 30 dias", () => {
    const davi = createUser("a_davi");
    exec(`UPDATE users SET current_level = 10 WHERE user_id = ${davi}`);
    setXp(davi, "VIGOR", attrXpForLevel(15));
    const grant = (n) => sql(`SELECT * FROM game.grant_streak_shields(${davi}, ${n}, 'ADMIN')`)[0];
    assert.equal(grant(5).available_shields, 3);
    unlockTo(davi, "VIGOR_2");
    assert.equal(grant(5).available_shields, 4);

    unlockTo(davi, "VIGOR_3");
    exec(`UPDATE user_streak_shields SET available_shields = 0 WHERE user_id = ${davi}`);
    // 29 dias seguidos até ontem; a tarefa de hoje fecha 30.
    exec(`INSERT INTO user_streak_days (user_id, activity_date) SELECT ${davi}, CURRENT_DATE - d FROM generate_series(1, 29) d`);
    const r = sql(`SELECT * FROM api.complete_task(${tarefa(davi, "VIGOR")})`, { userId: davi })[0];
    assert.equal(r.streak.current_streak, 30);
    assert.equal(sql(`SELECT available_shields FROM user_streak_shields WHERE user_id = ${davi}`)[0].available_shields, 1);
    sql(`SELECT * FROM api.complete_task(${tarefa(davi, "VIGOR")})`, { userId: davi });
    assert.equal(sql(`SELECT available_shields FROM user_streak_shields WHERE user_id = ${davi}`)[0].available_shields, 1, "uma vez só no dia");
});

test("expedição: ouro e teto somam os nós do caminho, com teto de 24 h", () => {
    const eva = createUser("a_eva");
    exec(`UPDATE users SET current_level = 10 WHERE user_id = ${eva}`);
    setXp(eva, "CHARISMA", attrXpForLevel(5));
    setXp(eva, "DISCIPLINE", attrXpForLevel(15));
    setGold(eva, 0);
    exec(`UPDATE user_gold SET expedition_collected_at = NOW() - INTERVAL '30 hours' WHERE user_id = ${eva}`);
    const exp = () => sql(`SELECT * FROM game.expedition(${eva})`)[0];
    assert.equal(exp().cap_hours, 12);
    const base = Number(exp().gold_per_hour);
    unlockTo(eva, "CHARISMA_2"); // 2 pequenos de +2% e o marcante de +10%
    assert.equal(Number(exp().gold_per_hour), Math.round(base * 1.14 * 100) / 100);
    unlockTo(eva, "DISCIPLINE_2"); // +1 h, +1 h, +4 h
    assert.equal(exp().cap_hours, 18);
    unlockTo(eva, "DISCIPLINE_3"); // somaria 15 h a mais: o teto é 12
    assert.equal(exp().cap_hours, 24);
    assert.equal(Number(exp().hours), 24);
});

test("missões e baú pagam mais ouro com os nós do Carisma e do Intelecto", () => {
    const gabi = createUser("a_gabi");
    exec(`INSERT INTO user_skills (user_id, node_key) VALUES (${gabi}, 'CHARISMA_4'), (${gabi}, 'SPIRIT_4'), (${gabi}, 'INTELLECT_4')`);
    assert.equal(Number(sql(`SELECT game.skill_bonus(${gabi}, 'MISSION_GOLD') AS b`)[0].b), 20);
    hoje(gabi);
    exec(`UPDATE daily_missions SET kind = 'TASKS_COUNT', target = 1, gold = 10 WHERE user_id = ${gabi} AND mission_date = CURRENT_DATE`);
    sql(`SELECT * FROM api.complete_task(${tarefa(gabi, "VIGOR")})`, { userId: gabi });
    hoje(gabi);
    assert.equal(sql(`SELECT gold FROM user_gold WHERE user_id = ${gabi}`)[0].gold, 36); // 3 missões × 12
    const b = sql("SELECT * FROM api.open_daily_chest()", { userId: gabi })[0];
    if (b.reward_type === "GOLD") assert.ok(b.amount >= 33 && b.amount <= 66, String(b.amount));
});

test("refazer a árvore: custa 300 de ouro, devolve os PH e o 4º escudo", () => {
    const fabio = createUser("a_fabio");
    exec(`UPDATE users SET current_level = 5 WHERE user_id = ${fabio}`);
    setXp(fabio, "VIGOR", attrXpForLevel(5));
    assert.throws(() => sql("SELECT * FROM api.reset_skill_tree()", { userId: fabio }), /já está vazia/);
    unlockTo(fabio, "VIGOR_2");
    sql(`SELECT * FROM game.grant_streak_shields(${fabio}, 4, 'ADMIN')`);
    setGold(fabio, 299);
    assert.throws(() => sql("SELECT * FROM api.reset_skill_tree()", { userId: fabio }), /custa 300 de ouro/);
    setGold(fabio, 350);
    const r = sql("SELECT * FROM api.reset_skill_tree()", { userId: fabio })[0];
    assert.deepEqual(r, { available_points: 6, gold: 50 });
    assert.equal(sql(`SELECT available_shields FROM user_streak_shields WHERE user_id = ${fabio}`)[0].available_shields, 3);
});

test("recuperar a sequência: só no dia seguinte à quebra, 1 vez por mês, 300 de ouro", () => {
    const gil = createUser("a_gil");
    const status = () => sql("SELECT * FROM api.streak_recovery()", { userId: gil })[0];
    assert.equal(status().available, false);

    // Sequência de 5 dias até anteontem; ontem ficou vazio e sem escudo.
    exec(`INSERT INTO user_streak_days (user_id, activity_date) SELECT ${gil}, CURRENT_DATE - d FROM generate_series(2, 6) d`);
    const s = status();
    assert.equal(s.available, true);
    assert.equal(s.lost_streak, 5);
    assert.equal(s.cost, 300);
    assert.equal(sql(`SELECT current_streak FROM user_streaks WHERE user_id = ${gil}`)[0].current_streak, 0);

    setGold(gil, 100);
    assert.throws(() => sql("SELECT * FROM api.recover_streak()", { userId: gil }), /custa 300 de ouro/);
    setGold(gil, 400);
    assert.deepEqual(sql("SELECT * FROM api.recover_streak()", { userId: gil })[0], { current_streak: 6, gold: 100 });
    assert.equal(status().available, false);

    // Outra quebra no mesmo mês: não dá mais.
    exec(`DELETE FROM streak_recoveries WHERE user_id = ${gil}`);
    exec(`INSERT INTO streak_recoveries (user_id, recovered_date, cost) VALUES (${gil}, CURRENT_DATE - 40, 300)`);
    exec(`DELETE FROM user_streak_days WHERE user_id = ${gil} AND activity_date = CURRENT_DATE - 1`);
    exec(`UPDATE streak_recoveries SET created_at = NOW() WHERE user_id = ${gil}`);
    assert.match(status().reason, /já recuperou a sequência este mês/);
});

test("Espírito 2 baixa a recuperação para 210", () => {
    const hugo = createUser("a_hugo");
    exec(`UPDATE users SET current_level = 5 WHERE user_id = ${hugo}`);
    setXp(hugo, "SPIRIT", attrXpForLevel(5));
    unlockTo(hugo, "SPIRIT_2");
    assert.equal(sql("SELECT * FROM api.streak_recovery()", { userId: hugo })[0].cost, 210);
});

test("sem login, nada responde", () => {
    for (const q of ["api.skill_tree()", "api.unlock_skill('VIGOR_1')", "api.reset_skill_tree()", "api.streak_recovery()", "api.recover_streak()"]) {
        assert.throws(() => sql(`SELECT * FROM ${q}`), /não autenticado/, q);
    }
});

test("a árvore responde rápido mesmo com atributos altos", () => {
    const iris = createUser("a_iris");
    for (const a of ["VIGOR", "INTELLECT", "SPIRIT", "CHARISMA", "DISCIPLINE"]) setXp(iris, a, attrXpForLevel(40));
    sql("SELECT * FROM api.skill_tree()", { userId: iris });
    const start = Date.now();
    sql("SELECT * FROM api.skill_tree()", { userId: iris });
    // Antes da migração 008 levava cerca de 7 s; agora fica perto de 0,2 s.
    assert.ok(Date.now() - start < 2000, `${Date.now() - start} ms`);
});
