// Migração 015: todas as conquistas liberam, secretas, títulos, itens e recompensas por atributo.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(() => resetDatabase());

const LOOK = `'{"skin":"clara","hair":"curto","hairColor":"preto","tunic":"azul"}'`;
const heroi = (nome) => {
    const id = createUser(nome);
    sql(`SELECT * FROM api.create_character('${nome}', ${LOOK}, ARRAY['VIGOR'])`, { userId: id });
    return id;
};
const conquistas = (userId) => sql("SELECT * FROM api.achievements()", { userId });
const pega = (lista, id) => lista.find((a) => a.achievement_id === id);

test("toda conquista ativa tem um tipo que o banco sabe contar", () => {
    const u = heroi("c_conta");
    const semConta = sql(`SELECT a.achievement_id, a.requirement_type FROM achievements a
        WHERE a.is_active AND game.achievement_progress(${u}, a.requirement_type) IS NULL`);
    assert.deepEqual(semConta, []);
});

test("retroativo: abrir a tela libera o que já foi cumprido, inclusive as que antes eram CUSTOM", () => {
    const u = heroi("c_retro");
    // Três tarefas concluídas no mesmo dia, uma delas depois das 22h, e uma recorrente criada.
    for (let i = 0; i < 3; i++) {
        const id = sql("SELECT * FROM api.create_task('Tarefa', NULL, 3, (NOW() + INTERVAL '1 day')::timestamp)", { userId: u })[0].task_id;
        aged(id);
        sql(`SELECT * FROM api.complete_task(${id})`, { userId: u });
    }
    exec(`UPDATE active_tasks SET completed_at = date_trunc('day', completed_at) + INTERVAL '22 hours 30 minutes' WHERE user_id = ${u}`);
    exec(`INSERT INTO recurrent_tasks (user_id, title, weight_id, frequency) VALUES (${u}, 'Rotina', 1, 'DAILY')`);

    const lista = conquistas(u);
    for (const id of [2, 4, 46, 48]) assert.equal(pega(lista, id).is_unlocked, true, `conquista ${id}`);
    assert.equal(pega(lista, 43).progress_current, 3, "10 num dia: 3 de 10");
    assert.equal(pega(lista, 43).progress_target, 10);
    assert.equal(lista.some((a) => a.achievement_id === 70), false, "a do 1 minuto saiu");
});

test("secreta aparece como ??? com dica; título e item vêm junto", () => {
    const u = heroi("c_secreta");
    let coruja = pega(conquistas(u), 130);
    assert.equal(coruja.title, "???");
    assert.equal(coruja.description, null);
    assert.equal(coruja.hint, "Algo acontece de madrugada...");
    assert.equal(coruja.title_reward, null, "nem o prêmio aparece antes");

    const id = sql("SELECT * FROM api.create_task('Madrugada', NULL, 1, (NOW() + INTERVAL '1 day')::timestamp)", { userId: u })[0].task_id;
    aged(id);
    sql(`SELECT * FROM api.complete_task(${id})`, { userId: u });
    exec(`UPDATE active_tasks SET completed_at = date_trunc('day', completed_at) + INTERVAL '2 hours' WHERE task_id = ${id}`);
    coruja = pega(conquistas(u), 130);
    assert.equal(coruja.title, "Coruja");
    assert.equal(coruja.title_reward, "Coruja");

    assert.throws(() => sql("SELECT * FROM api.set_title('Imortal')", { userId: u }), /ainda não é seu/);
    sql("SELECT * FROM api.set_title('Coruja')", { userId: u });
    sql(`SELECT * FROM api.update_character('c_secreta', '{"skin":"escura","hair":"longo","hairColor":"ruivo","tunic":"verde"}', ARRAY['VIGOR'])`, { userId: u });
    assert.equal(sql(`SELECT appearance->>'title' AS t FROM characters WHERE user_id = ${u}`)[0].t, "Coruja", "editar a aparência mantém o título");

    // Fênix: recuperar a sequência dá a conquista, o título e a aura exclusiva.
    exec(`INSERT INTO user_gold (user_id, gold) VALUES (${u}, 50) ON CONFLICT (user_id) DO UPDATE SET gold = 50`);
    exec(`SELECT game.add_gold(${u}, -10, 'STREAK_RECOVERY', 'teste')`);
    const fenix = pega(conquistas(u), 35);
    assert.equal(fenix.is_unlocked, true);
    assert.equal(fenix.item_name, "Chama da fênix");
    assert.equal(sql(`SELECT COUNT(*)::int AS n FROM user_items WHERE user_id = ${u} AND item_key = 'aura_fenix'`)[0].n, 1);
});

test("recompensa com nível de atributo: trava o resgate até chegar lá", () => {
    const u = heroi("c_recompensa");
    const outro = heroi("c_outro");
    const r = sql("SELECT * FROM api.create_reward('Massagem', 'Uma hora', 1)", { userId: u })[0].reward_id;
    assert.throws(() => sql(`SELECT * FROM api.set_reward_attribute(${r}, 'VIGOR', 15)`, { userId: outro }), /que você criou/);
    sql(`SELECT * FROM api.set_reward_attribute(${r}, 'VIGOR', 15)`, { userId: u });
    assert.deepEqual(sql("SELECT * FROM api.reward_locks()", { userId: u }).map((x) => [x.reward_id, x.required_attribute_level, x.current_level]), [[r, 15, 1]]);

    exec(`UPDATE users SET total_points = 100 WHERE user_id = ${u}`);
    assert.throws(() => sql(`SELECT * FROM api.redeem_reward(${r})`, { userId: u }), /libera com Vigor 15/);
    exec(`INSERT INTO character_attributes (user_id, attribute, xp) VALUES (${u}, 'VIGOR', game.attribute_xp_for_level(15))
          ON CONFLICT (user_id, attribute) DO UPDATE SET xp = EXCLUDED.xp`);
    sql(`SELECT * FROM api.redeem_reward(${r})`, { userId: u });
});
