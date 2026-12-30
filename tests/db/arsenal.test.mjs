// Migração 014: loja, equipamentos, itens de patente, atributo, baú e chefão, e o bônus.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser } from "./db.mjs";

before(() => resetDatabase());

const LOOK = `'{"skin":"clara","hair":"curto","hairColor":"preto","tunic":"azul"}'`;
const heroi = (nome) => {
    const id = createUser(nome);
    sql(`SELECT * FROM api.create_character('${nome}', ${LOOK}, ARRAY['VIGOR'])`, { userId: id });
    return id;
};
const como = (userId, q) => sql(q, { userId });
const arsenal = (userId) => como(userId, "SELECT * FROM api.armory()")[0];
const item = (a, key) => a.items.find((i) => i.key === key);
const darOuro = (userId, g) => exec(`INSERT INTO user_gold (user_id, gold) VALUES (${userId}, ${g}) ON CONFLICT (user_id) DO UPDATE SET gold = ${g}`);

test("loja: compra com ouro, equipa no espaço certo e a edição da aparência mantém o equipamento", () => {
    const ana = heroi("a_ana");
    assert.equal(arsenal(ana).items.filter((i) => i.source !== "ACHIEVEMENT").length, 34);

    darOuro(ana, 100);
    assert.throws(() => como(ana, "SELECT * FROM api.buy_item('elmo_ferro')"), /insuficiente/);
    assert.throws(() => como(ana, "SELECT * FROM api.buy_item('capa_dourada')"), /não está à venda/);
    assert.equal(como(ana, "SELECT * FROM api.buy_item('capa_vermelha')")[0].gold, 20);
    assert.throws(() => como(ana, "SELECT * FROM api.buy_item('capa_vermelha')"), /já tem/);

    assert.throws(() => como(ana, "SELECT * FROM api.equip('elmo', 'capa_vermelha')"), /não tem esse item/);
    assert.throws(() => como(ana, "SELECT * FROM api.equip('capa', 'capa_azul')"), /não tem esse item/);
    assert.deepEqual(como(ana, "SELECT * FROM api.equip('capa', 'capa_vermelha')")[0].gear, { capa: "capa_vermelha" });

    como(ana, `SELECT * FROM api.update_character('a_ana', '{"skin":"escura","hair":"longo","hairColor":"ruivo","tunic":"verde"}', ARRAY['VIGOR'])`);
    const look = sql(`SELECT appearance FROM characters WHERE user_id = ${ana}`)[0].appearance;
    assert.equal(look.skin, "escura");
    assert.deepEqual(look.gear, { capa: "capa_vermelha" });

    assert.deepEqual(como(ana, "SELECT * FROM api.equip('capa')")[0].gear, {});
});

test("bônus: item equipado soma ao efeito da árvore, até 10 por efeito", () => {
    const bia = heroi("a_bia");
    const bonus = () => sql(`SELECT game.skill_bonus(${bia}, 'ATTR_XP_VIGOR') AS b`)[0].b;
    assert.equal(Number(bonus()), 0);
    for (const k of ["elmo_ferro", "gibao_couro", "capa_vermelha", "espada_ferro", "aura_vigor"]) {
        exec(`INSERT INTO user_items (user_id, item_key) VALUES (${bia}, '${k}')`);
    }
    como(bia, "SELECT * FROM api.equip('elmo', 'elmo_ferro')");
    assert.equal(Number(bonus()), 3);
    for (const [slot, k] of [["peitoral", "gibao_couro"], ["capa", "capa_vermelha"], ["arma", "espada_ferro"], ["aura", "aura_vigor"]]) {
        como(bia, `SELECT * FROM api.equip('${slot}', '${k}')`);
    }
    assert.equal(Number(bonus()), 10, "3+2+2+3+5 = 15, teto 10");
});

test("patente e atributo liberam ao abrir; baú e chefão dão item e entram no diário", () => {
    const caio = heroi("a_caio");
    exec(`UPDATE users SET current_level = 12 WHERE user_id = ${caio}`);
    exec(`INSERT INTO character_attributes (user_id, attribute, xp) VALUES (${caio}, 'SPIRIT', game.attribute_xp_for_level(10))
          ON CONFLICT (user_id, attribute) DO UPDATE SET xp = EXCLUDED.xp`);
    const a = arsenal(caio);
    assert.deepEqual(["capa_roxa", "elmo_alado", "aura_spirit"].map((k) => item(a, k).owned), [true, true, true]);
    assert.equal(item(a, "armadura_ouro").owned, false, "Veterano é nível 20");
    assert.equal(item(a, "aura_spirit").new, true);
    assert.equal(item(arsenal(caio), "aura_spirit").new, false, "abrir marca como visto");

    exec(`SET dlu.chest_item_chance = '1'; INSERT INTO daily_chests (user_id, chest_date, reward_type, amount) VALUES (${caio}, CURRENT_DATE, 'GOLD', 30)`);
    assert.equal(arsenal(caio).items.filter((i) => i.source === "CHEST" && i.owned).length, 1);

    const team = sql(`INSERT INTO teams (team_name, invite_code) VALUES ('Boss', 'ITEM01') RETURNING team_id`)[0].team_id;
    exec(`INSERT INTO team_weeks (team_id, week_start, boss_name, boss_hp, mission_target) VALUES (${team}, CURRENT_DATE, 'Kraken do Celular', 100, 5)`);
    exec(`INSERT INTO team_contributions (team_id, week_start, user_id, damage) VALUES (${team}, CURRENT_DATE, ${caio}, 100)`);
    exec(`UPDATE team_weeks SET defeated_at = NOW() WHERE team_id = ${team}`);
    assert.equal(item(arsenal(caio), "tridente_kraken").owned, true);
    assert.ok(sql(`SELECT title FROM hero_journal WHERE user_id = ${caio} AND kind = 'ITEM'`).some((j) => j.title === "Ganhou Tridente do kraken"));
});
