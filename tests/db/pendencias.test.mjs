// Migração 016: trocar missão, item do baú com o nó de Intelecto e PH por conquistas.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(resetDatabase);

const hoje = (userId) => sql("SELECT * FROM api.today()", { userId })[0];
const troca = (userId, slot) => sql(`SELECT * FROM api.swap_mission(${slot})`, { userId })[0];

test("trocar missão: 1 por dia, +1 com o nó, só a 2ª e a 3ª, sem trazer missão já cumprida", () => {
    const ana = createUser("p_ana");
    let dia = hoje(ana);
    assert.equal(dia.chest.swaps_left, 1);
    assert.equal(dia.missions[0].swappable, false, "a 1ª é do atributo mais fraco");
    assert.throws(() => troca(ana, 1), /Só a 2ª e a 3ª/);

    const antes = dia.missions.map((m) => m.kind);
    const r = troca(ana, 2);
    assert.equal(r.swaps_left, 0);
    dia = hoje(ana);
    assert.notDeepEqual(dia.missions.map((m) => m.kind), antes);
    assert.equal(new Set(dia.missions.map((m) => m.kind)).size, 3, "tipos continuam diferentes");
    assert.equal(dia.missions[2].swappable, false, "acabaram as trocas");
    assert.throws(() => troca(ana, 3), /acabaram/);

    // O nó de Intelecto dá mais uma, no mesmo dia.
    exec(`INSERT INTO user_skills (user_id, node_key) VALUES (${ana}, 'INTELLECT_2')`);
    assert.equal(hoje(ana).chest.swaps_left, 1);

    // Missão que já estaria cumprida não entra na troca (daria ouro na hora).
    const bia = createUser("p_bia");
    hoje(bia);
    for (let i = 0; i < 3; i++) {
        const id = sql("SELECT * FROM api.create_task('Tarefa', NULL, 3, (NOW() + INTERVAL '1 day')::timestamp)", { userId: bia })[0].task_id;
        aged(id);
        sql(`SELECT * FROM api.complete_task(${id})`, { userId: bia });
    }
    exec(`UPDATE daily_missions SET kind = 'GOAL_BEFORE_NOON', mission_key = 'GOAL_BEFORE_NOON', target = 1, completed_at = NULL
          WHERE user_id = ${bia} AND mission_date = CURRENT_DATE AND slot = 2`);
    exec(`UPDATE daily_missions SET kind = 'RECURRENT', mission_key = 'RECURRENT_1', target = 1, completed_at = NULL
          WHERE user_id = ${bia} AND mission_date = CURRENT_DATE AND slot = 3`);
    try {
        const nova = troca(bia, 3);
        // TASKS_COUNT, XP_EARNED, ON_TIME e HARD_TASK já estão cumpridas com 3 tarefas complexas; não podem vir.
        assert.fail(`não devia ter missão para trocar, veio ${nova.title}`);
    } catch (error) {
        assert.match(String(error.message), /Não há outra missão/);
    }
});

test("baú: o item fica registrado e o nó de Intelecto aumenta a chance", () => {
    const caio = createUser("p_caio");
    exec(`INSERT INTO user_skills (user_id, node_key) VALUES (${caio}, 'INTELLECT_3')`);
    assert.equal(Number(sql(`SELECT game.skill_bonus(${caio}, 'CHEST_ITEM') AS b`)[0].b), 10);
    hoje(caio);
    exec(`UPDATE daily_missions SET completed_at = NOW() WHERE user_id = ${caio} AND mission_date = CURRENT_DATE`);
    // Chance base 0,9 + 0,10 do nó = sempre sai item.
    exec("ALTER DATABASE dlu_test SET dlu.chest_item_chance = '0.9'");
    let b;
    try {
        b = sql("SELECT * FROM api.open_daily_chest()", { userId: caio })[0];
    } finally {
        exec("ALTER DATABASE dlu_test RESET dlu.chest_item_chance");
    }
    assert.ok(b.item_name, "item na resposta");
    assert.equal(hoje(caio).chest.opened.item_name, b.item_name, "e no baú do dia");
    assert.equal(sql(`SELECT COUNT(*)::int AS n FROM user_items WHERE user_id = ${caio}`)[0].n, 1);
});

test("PH: 1 por conquista épica ou lendária", () => {
    const duda = createUser("p_duda");
    const pontos = () => sql("SELECT * FROM api.skill_tree()", { userId: duda })[0].points;
    const antes = pontos();
    assert.equal(antes.from_achievements, 0);
    exec(`INSERT INTO user_achievements (user_id, achievement_id) VALUES (${duda}, 12), (${duda}, 15), (${duda}, 1)`);
    const depois = pontos();
    assert.equal(depois.from_achievements, 2, "a comum não conta");
    assert.equal(depois.available, antes.available + 2);
});
