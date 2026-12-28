// Conector MCP: chave, JWT da pessoa e ferramentas, com a API do DLU simulada.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createDlu, signJwt } from "../dlu.mjs";
import { createApp } from "../server.mjs";
import { todayInBrasilia } from "../tools.mjs";

const SECRET = "segredo-de-teste-com-mais-de-32-caracteres";
const KEY = "dlu_" + "a".repeat(64);
const today = todayInBrasilia();

function verify(token) {
    const [h, p, sig] = token.split(".");
    assert.equal(createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url"), sig, "assinatura do JWT");
    return JSON.parse(Buffer.from(p, "base64url").toString());
}

// API simulada: guarda cada chamada com as claims do JWT.
const calls = [];
const tasks = [
    { task_id: 1, title: "Ler 10 páginas", status: "PENDING", due_date: `${today}T20:00:00`, is_overdue: false, weight_name: "Simples", xp_reward: 10, points_reward: 5 },
    { task_id: 2, title: "Pagar conta", status: "PENDING", due_date: "2020-01-01T10:00:00", is_overdue: true, weight_name: "Simples", xp_reward: 10, points_reward: 5 },
    { task_id: 3, title: "Correr", status: "COMPLETED", due_date: "2020-01-01T10:00:00", is_overdue: false, weight_name: "Moderada", xp_reward: 25, points_reward: 15 }
];
const handlers = {
    connector_resolve: ({ p_key }, claims) => (claims.purpose === "connector" && p_key === KEY ? [{ user_id: 7 }] : []),
    dashboard: () => [{ current_level: 13, current_xp: 900, xp_remaining: 300, total_points: 80, title_name: "Aventureiro" }],
    today: () => [{ goal: "REGULAR", goal_xp: 25, goal_progress: 10, goal_met: false, gold: 40,
        missions: [{ title: "Conclua 2 tarefas", progress: 1, target: 2, gold: 15, completed: false }],
        chest: { available: false }, expedition: { gold_ready: 25, hours: 5.5, cap_hours: 12 } }],
    streak_summary: () => [{ current_streak: 4, longest_streak: 9, available_shields: 1 }],
    tasks: () => tasks,
    task_attributes: () => [{ task_id: 1, attribute: "INTELLECT" }],
    create_task: (p) => [{ task_id: 50, title: p.p_title, status: "PENDING", due_date: p.p_due_date, weight_name: "Complexa", xp_reward: 50, points_reward: 30 }],
    set_task_attribute: (p) => [{ task_id: p.p_task_id, attribute: p.p_attribute }],
    complete_task: (p) => (p.p_task_id === 3
        ? { error: [409, "Essa tarefa já foi concluída."] }
        : [{ xp_awarded: 50, base_xp_reward: 50, points_awarded: 30, leveled_up: false, current_level: 13, attribute: "VIGOR", attribute_xp_awarded: 55, focus_bonus: true, attribute_level: 2, attribute_leveled_up: true, streak: { current_streak: 5 }, achievements_unlocked: [] }]),
    recurrent_tasks: () => [{ recurrent_task_id: 9, title: "Meditar", frequency: "DAILY", frequency_label: "Diária", is_active: true, weight_name: "Simples", next_due_date: today }],
    character: () => [{ name: "Thor", rank: "AVENTUREIRO", current_level: 13, focus: ["VIGOR"], attributes: [{ attribute: "VIGOR", level: 2, xp: 55 }] }]
};

async function fakeFetch(url, init) {
    const name = new URL(url).pathname.replace("/rpc/", "");
    const claims = verify(init.headers.Authorization.replace("Bearer ", ""));
    const body = JSON.parse(init.body);
    calls.push({ name, claims, body });
    const out = handlers[name](body, claims);
    const [status, message] = out.error ?? [200];
    return new Response(JSON.stringify(out.error ? { message } : out), { status });
}

let server, url;
before(async () => {
    server = createApp(createDlu({ apiUrl: "https://api.exemplo", jwtSecret: SECRET, fetchImpl: fakeFetch }));
    await new Promise((r) => server.listen(0, r));
    url = new URL(`http://localhost:${server.address().port}/mcp`);
});
after(() => server.close());

async function connect(key = KEY) {
    const client = new Client({ name: "teste", version: "1.0.0" });
    await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers: { Authorization: `Bearer ${key}` } } }));
    return client;
}
const call = async (client, name, args = {}) => {
    const r = await client.callTool({ name, arguments: args });
    return { ...r, data: r.isError ? null : JSON.parse(r.content[0].text) };
};

test("JWT HS256 no formato do login", () => {
    const claims = verify(signJwt({ sub: "1" }, SECRET, 60));
    assert.equal(claims.sub, "1");
    assert.equal(claims.exp - claims.iat, 60);
});

test("sem chave, chave em formato errado ou desconhecida: 401", async () => {
    for (const auth of [undefined, "Bearer abc", `Bearer dlu_${"b".repeat(64)}`]) {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(auth && { Authorization: auth }) }, body: "{}" });
        assert.equal(r.status, 401, auth);
    }
});

test("lista as 6 ferramentas", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ["concluir_tarefa", "criar_tarefa", "listar_recorrentes", "listar_tarefas", "resumo_do_dia", "ver_personagem"]);
    await client.close();
});

test("chamadas vão como a dona da chave, com JWT curto, nunca como administrador", async () => {
    calls.length = 0;
    const client = await connect();
    await call(client, "listar_tarefas");
    const user = calls.filter((c) => c.name !== "connector_resolve");
    assert.ok(user.length > 0);
    for (const c of user) {
        assert.equal(c.claims.sub, "7");
        assert.equal(c.claims.role, "dlu_authenticated");
        assert.equal(c.claims.purpose, undefined, "o JWT da pessoa não serve para resolver chaves");
        assert.ok(c.claims.exp - c.claims.iat <= 300);
    }
    await client.close();
});

test("resumo do dia separa o que vence hoje e o atrasado", async () => {
    const client = await connect();
    const { data } = await call(client, "resumo_do_dia");
    assert.equal(data.nivel, 13);
    assert.equal(data.pontos, 80);
    assert.equal(data.xp_para_o_proximo_nivel, 300);
    assert.equal(data.sequencia_dias, 4);
    assert.deepEqual(data.vencem_hoje.map((t) => [t.tarefa_id, t.area]), [[1, "intelecto"]]);
    assert.deepEqual(data.atrasadas.map((t) => t.tarefa_id), [2]);
    assert.equal(data.pendentes_total, 2);
    assert.deepEqual(data.meta, { nivel: "regular", xp_meta: 25, xp_hoje: 10, cumprida: false });
    assert.deepEqual(data.missoes, [{ titulo: "Conclua 2 tarefas", progresso: "1/2", ouro: 15, cumprida: false }]);
    assert.equal(data.expedicao.ouro_para_coletar, 25);
    await client.close();
});

test("listar tarefas por status", async () => {
    const client = await connect();
    assert.equal((await call(client, "listar_tarefas", { status: "concluidas" })).data.tarefas[0].titulo, "Correr");
    assert.equal((await call(client, "listar_tarefas", { status: "todas" })).data.total, 3);
    await client.close();
});

test("criar tarefa grava a área; entrada inválida é recusada antes da API", async () => {
    calls.length = 0;
    const client = await connect();
    const { data } = await call(client, "criar_tarefa", { titulo: "Treino de força", prazo: `${today}T19:00`, dificuldade: "complexa", area: "vigor" });
    assert.equal(data.criada.area, "vigor");
    assert.deepEqual(calls.find((c) => c.name === "create_task").body, { p_title: "Treino de força", p_description: null, p_weight_id: 3, p_due_date: `${today}T19:00` });
    assert.deepEqual(calls.find((c) => c.name === "set_task_attribute").body, { p_task_id: 50, p_attribute: "VIGOR" });

    const bad = await client.callTool({ name: "criar_tarefa", arguments: { titulo: "x", prazo: "amanhã" } });
    assert.equal(bad.isError, true);
    assert.equal(calls.filter((c) => c.name === "create_task").length, 1);
    await client.close();
});

test("concluir tarefa devolve XP e atributo; erro da API vira mensagem", async () => {
    const client = await connect();
    const { data } = await call(client, "concluir_tarefa", { tarefa_id: 1 });
    assert.equal(data.xp_no_atributo, 55);
    assert.equal(data.atributo, "vigor");
    assert.equal(data.sequencia_dias, 5);

    const again = await call(client, "concluir_tarefa", { tarefa_id: 3 });
    assert.equal(again.isError, true);
    assert.match(again.content[0].text, /já foi concluída/);
    await client.close();
});

test("recorrentes e personagem", async () => {
    const client = await connect();
    assert.equal((await call(client, "listar_recorrentes")).data.recorrentes[0].frequencia, "Diária");
    const p = (await call(client, "ver_personagem")).data;
    assert.equal(p.patente, "AVENTUREIRO");
    assert.deepEqual(p.atributos.vigor, { nivel: 2, xp: 55 });
    await client.close();
});
