// Migração 013: rankings nas abas "Amigos e time" e "Geral".
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser } from "./db.mjs";

before(() => resetDatabase());

const ranking = (userId, board, scope = "FRIENDS") => sql(`SELECT * FROM api.rankings('${board}', '${scope}')`, { userId });
const amigos = (a, b) => exec(`INSERT INTO friendships (user_a, user_b, requested_by, status) VALUES (${Math.min(a, b)}, ${Math.max(a, b)}, ${a}, 'ACCEPTED')`);
const xp = (userId, n, quando = "NOW()") => exec(`INSERT INTO xp_history (user_id, transaction_type, description, xp_amount, accumulated_xp, created_at, source_type)
    VALUES (${userId}, 'EARNED', 'x', ${n}, 0, ${quando}, 'TASK')`);

test("amigos e time: só você, amigos aceitos e colegas; mostra só nome, patente e número", () => {
    const ana = createUser("r_ana");
    const bia = createUser("r_bia");
    const caio = createUser("r_caio");
    const estranho = createUser("r_estranho");
    amigos(ana, bia);
    exec(`INSERT INTO teams (team_name, invite_code) VALUES ('T', 'RANK01')`);
    exec(`INSERT INTO user_teams (user_id, team_id, role) SELECT u, (SELECT team_id FROM teams WHERE invite_code = 'RANK01'), 'MEMBER' FROM unnest(ARRAY[${ana}, ${caio}]) u`);
    xp(ana, 30); xp(bia, 50); xp(caio, 10); xp(estranho, 999);
    xp(bia, 500, "NOW() - INTERVAL '40 days'"); // fora da semana e do mês

    const r = ranking(ana, "XP_WEEK");
    assert.deepEqual(r.map((x) => [x.place, x.value, x.is_me]), [[1, 50, false], [2, 30, true], [3, 10, false]]);
    assert.deepEqual(Object.keys(r[0]).sort(), ["is_me", "name", "place", "rank", "total", "value"]);
    assert.equal(r[0].name, "Aventureiro", "sem personagem, nome genérico (nada de nome de usuário)");
    assert.throws(() => ranking(ana, "SENHA"), /desconhecido/);
});

test("geral: só quem entrou na liga; nível, sequência e atributo; top 3 vira marco", () => {
    const quem = Array.from({ length: 4 }, (_, i) => createUser(`r_g${i}`));
    quem.slice(0, 3).forEach((u, i) => {
        exec(`INSERT INTO league_players (user_id) VALUES (${u})`);
        exec(`UPDATE users SET current_level = ${5 + i} WHERE user_id = ${u}`);
        exec(`INSERT INTO user_streaks (user_id, current_streak, longest_streak) VALUES (${u}, ${i}, ${10 - i})
              ON CONFLICT (user_id) DO UPDATE SET current_streak = EXCLUDED.current_streak, longest_streak = EXCLUDED.longest_streak`);
        exec(`INSERT INTO character_attributes (user_id, attribute, xp) VALUES (${u}, 'SPIRIT', ${100 * (i + 1)})
              ON CONFLICT (user_id, attribute) DO UPDATE SET xp = EXCLUDED.xp`);
    });

    const geral = ranking(quem[3], "LEVEL", "GLOBAL");
    assert.equal(geral.length, 3);
    assert.ok(!geral.some((x) => x.is_me), "quem não está na liga não aparece no geral");
    assert.deepEqual(geral.map((x) => x.value), [7, 6, 5]);
    assert.deepEqual(ranking(quem[0], "STREAK_BEST", "GLOBAL").map((x) => x.value), [10, 9, 8]);
    assert.equal(ranking(quem[2], "ATTR_SPIRIT", "GLOBAL")[0].is_me, true);

    assert.equal(sql(`SELECT title FROM hero_journal WHERE user_id = ${quem[2]} AND kind = 'RANKING'`)[0].title, "Top 3 em Espírito (geral)");
    ranking(quem[2], "ATTR_SPIRIT", "GLOBAL");
    assert.equal(sql(`SELECT COUNT(*)::int AS n FROM hero_journal WHERE user_id = ${quem[2]} AND kind = 'RANKING'`)[0].n, 1, "uma vez só");
});
