// Personagem (migração 003): criação, retrato do dia 1, área das tarefas e XP por atributo.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resetDatabase, sql, exec, createUser, aged } from "./db.mjs";

before(resetDatabase);

const APARENCIA = `'{"skin":"media","hair":"curto","hairColor":"preto","tunic":"verde"}'`;
const criar = (userId, foco = "ARRAY['VIGOR']", nome = "Thor", aparencia = APARENCIA) =>
    sql(`SELECT * FROM api.create_character('${nome}', ${aparencia}, ${foco})`, { userId })[0];
const tarefa = (userId, peso = 1) =>
    aged(sql(`SELECT * FROM api.create_task('Correr 5 km', NULL, ${peso}, (NOW() + INTERVAL '1 day')::timestamp)`, { userId })[0].task_id);
const concluir = (userId, taskId) => sql(`SELECT * FROM api.complete_task(${taskId})`, { userId })[0];
const area = (userId, taskId, attr) => sql(`SELECT * FROM api.set_task_attribute(${taskId}, '${attr}')`, { userId });
const atributo = (userId, key) => sql("SELECT * FROM api.character()", { userId })[0].attributes.find((a) => a.attribute === key);

test("curva do atributo segue o docs/personagem.md", () => {
    const r = sql(`SELECT game.attribute_xp_for_level(5) AS n5, game.attribute_xp_for_level(10) AS n10,
                          game.attribute_xp_for_level(15) AS n15, game.attribute_xp_for_level(25) AS n25,
                          game.attribute_xp_for_level(50) AS n50`)[0];
    assert.deepEqual(r, { n5: 246, n10: 1284, n15: 3260, n25: 10343, n50: 48608 });
    assert.deepEqual(sql("SELECT * FROM game.attribute_level(0)")[0], { level: 1, level_xp: 0, next_level_xp: 20 });
    assert.deepEqual(sql("SELECT * FROM game.attribute_level(250)")[0], { level: 5, level_xp: 4, next_level_xp: 138 });
});

test("patente pelo nível geral", () => {
    const r = sql("SELECT array_agg(game.rank_for_level(n) ORDER BY n) AS p FROM unnest(ARRAY[1,4,5,10,19,20,35,50,100]) n")[0].p;
    assert.deepEqual(r, ["NOVATO", "NOVATO", "APRENDIZ", "AVENTUREIRO", "AVENTUREIRO", "VETERANO", "MESTRE", "LENDA", "LENDA"]);
});

test("sem personagem, api.character() volta vazio; criar guarda o retrato do dia 1", () => {
    const ana = createUser("p_ana");
    assert.deepEqual(sql("SELECT * FROM api.character()", { userId: ana }), []);

    const c = criar(ana, "ARRAY['VIGOR','SPIRIT']", "  Ana  ");
    assert.equal(c.name, "Ana");
    assert.deepEqual(c.focus, ["VIGOR", "SPIRIT"]);
    assert.equal(c.rank, "NOVATO");
    assert.equal(c.day_one.level, 1);
    assert.deepEqual(c.day_one.appearance, c.appearance);
    assert.deepEqual(c.attributes.map((a) => a.attribute), ["VIGOR", "INTELLECT", "SPIRIT", "CHARISMA", "DISCIPLINE"]);

    assert.throws(() => criar(ana), /já criou/);
});

test("criação recusa nome, foco e aparência inválidos", () => {
    const bia = createUser("p_bia");
    assert.throws(() => criar(bia, "ARRAY['VIGOR']", "A"), /2 a 20 caracteres/);
    assert.throws(() => criar(bia, "ARRAY[]::text[]"), /1 ou 2 áreas/);
    assert.throws(() => criar(bia, "ARRAY['VIGOR','SPIRIT','CHARISMA']"), /1 ou 2 áreas/);
    assert.throws(() => criar(bia, "ARRAY['VIGOR','VIGOR']"), /diferentes/);
    assert.throws(() => criar(bia, "ARRAY['FORCA']"), /1 ou 2 áreas/);
    assert.throws(() => criar(bia, "ARRAY['VIGOR']", "Bia", `'{"skin":"azul","hair":"curto","hairColor":"preto","tunic":"verde"}'`), /Aparência inválida/);
    assert.throws(() => criar(bia, "ARRAY['VIGOR']", "Bia", `'{"skin":"clara"}'`), /Aparência inválida/);
    assert.throws(() => sql("SELECT * FROM api.create_character('Bia', '{}', ARRAY['VIGOR'])"), /não autenticado/);
});

test("alterar o personagem não muda o retrato do dia 1", () => {
    const cid = createUser("p_cid");
    const antes = criar(cid);
    const depois = sql(`SELECT * FROM api.update_character('Cid', '{"skin":"escura","hair":"longo","hairColor":"ruivo","tunic":"azul"}', ARRAY['INTELLECT'])`, { userId: cid })[0];
    assert.equal(depois.name, "Cid");
    assert.equal(depois.appearance.hair, "longo");
    assert.deepEqual(depois.focus, ["INTELLECT"]);
    assert.deepEqual(depois.day_one, antes.day_one);

    const sem = createUser("p_sem");
    assert.throws(() => sql(`SELECT * FROM api.update_character('Sem', ${APARENCIA}, ARRAY['VIGOR'])`, { userId: sem }), /Crie o seu personagem/);
});

test("tarefa sem área vai para Disciplina; com área, para o atributo dela", () => {
    const davi = createUser("p_davi");
    criar(davi, "ARRAY['CHARISMA']");

    const r1 = concluir(davi, tarefa(davi));
    assert.equal(r1.attribute, "DISCIPLINE");
    assert.equal(r1.attribute_xp_awarded, 10);

    const t2 = tarefa(davi);
    area(davi, t2, "INTELLECT");
    assert.deepEqual(sql("SELECT * FROM api.task_attributes()", { userId: davi }).find((t) => t.task_id === t2).attribute, "INTELLECT");
    const r2 = concluir(davi, t2);
    assert.equal(r2.attribute, "INTELLECT");
    assert.equal(r2.attribute_xp_awarded, 10);
    assert.equal(r2.focus_bonus, false);

    assert.equal(atributo(davi, "DISCIPLINE").xp, 10);
    assert.equal(atributo(davi, "INTELLECT").xp, 10);
    // O resto da conclusão continua igual (XP geral, pontos).
    assert.equal(r2.xp_awarded, 10);
    assert.equal(r2.points_awarded, 5);
});

test("foco dá +10% só na área escolhida e só nas 4 primeiras semanas", () => {
    const eva = createUser("p_eva");
    criar(eva, "ARRAY['VIGOR']");

    const t1 = tarefa(eva, 3);
    area(eva, t1, "VIGOR");
    const r1 = concluir(eva, t1);
    assert.equal(r1.focus_bonus, true);
    assert.equal(r1.attribute_xp_awarded, 55);
    assert.equal(r1.xp_awarded, 50, "o XP geral não ganha o bônus");

    exec(`UPDATE characters SET created_at = NOW() - INTERVAL '29 days' WHERE user_id = ${eva}`);
    const t2 = tarefa(eva, 3);
    area(eva, t2, "VIGOR");
    assert.equal(concluir(eva, t2).attribute_xp_awarded, 50);
});

test("sobe o nível do atributo e avisa", () => {
    const fabio = createUser("p_fabio");
    const t = tarefa(fabio, 2); // 25 XP: passa dos 20 do nível 1
    area(fabio, t, "SPIRIT");
    const r = concluir(fabio, t);
    assert.equal(r.attribute_level, 2);
    assert.equal(r.attribute_leveled_up, true);
});

test("área de tarefa alheia ou já concluída é recusada", () => {
    const gil = createUser("p_gil"), hugo = createUser("p_hugo");
    const t = tarefa(gil);
    assert.throws(() => area(hugo, t, "VIGOR"), /não é sua/);
    assert.throws(() => area(gil, t, "FORCA"), /Área inválida/);
    concluir(gil, t);
    assert.throws(() => area(gil, t, "VIGOR"), /já foi concluída/);
});

test("tarefa gerada pela recorrente herda a área dela", () => {
    const ines = createUser("p_ines");
    const rec = sql(`SELECT * FROM api.create_recurrent_task('Meditar 10 minutos', NULL, 'DAILY', 1)`, { userId: ines })[0].recurrent_task_id;
    sql(`SELECT * FROM api.set_recurrent_task_attribute(${rec}, 'SPIRIT')`, { userId: ines });
    assert.equal(sql("SELECT * FROM api.recurrent_task_attributes()", { userId: ines })[0].attribute, "SPIRIT");

    sql("SELECT * FROM game.generate_recurrent_tasks(CURRENT_DATE)");
    const gerada = sql(`SELECT task_id FROM active_tasks WHERE recurrent_task_id = ${rec}`)[0].task_id;
    assert.equal(concluir(ines, gerada).attribute, "SPIRIT");
});

test("a migração 003 pode rodar de novo sem quebrar", () => {
    const file = new URL("../../database/migrations/003_personagem.sql", import.meta.url);
    assert.doesNotThrow(() => exec(readFileSync(file, "utf8").replace(/^BEGIN;$|^COMMIT;$/gm, "")));
    const joao = createUser("p_joao");
    assert.equal(concluir(joao, tarefa(joao)).attribute, "DISCIPLINE");
});
