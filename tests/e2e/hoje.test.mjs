// Tela Hoje (versão 1.2) no navegador, com a API simulada.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

const call = (state, name) => state.calls.filter((c) => c.path === `/rpc/${name}`).at(-1);

test("Hoje é a página inicial: meta, missões, expedição e tarefas do dia", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html`);
        await page.getByRole("heading", { name: "Meta do dia" }).waitFor();
        await page.locator("#page-title").getByText("Hoje").waitFor();
        await page.locator("#today-goal").getByText("0 / 10 XP").waitFor();
        assert.equal(await page.locator("#today-missions [data-mission]").count(), 3);
        await page.locator("#today-missions").getByText("Cumpra as 3 missões para abrir o baú do dia.").waitFor();
        await page.locator("#today-tasks").getByText("Ler 10 páginas").waitFor();
        await page.locator("#today-hero").getByText("Thor").waitFor();
        await page.locator("[data-today-gold]").getByText("40 de ouro").waitFor();
        await page.locator("[data-today-points]").getByText(`${state.points} pontos`).waitFor();
        assert.equal(await page.locator('[data-page="today"][aria-current="page"], [data-page="today"].nav-active-bg').count() > 0, true);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("mudar a meta, coletar a expedição e abrir o baú", async () => {
    const state = newState();
    state.day.chest.available = true;
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator('[data-goal="REGULAR"]').click();
        await page.locator("#today-goal").getByText("0 / 25 XP").waitFor();
        assert.equal(call(state, "set_daily_goal").body.p_goal, "REGULAR");

        await page.getByRole("button", { name: "Coletar 25 de ouro" }).click();
        await page.locator("#toast-container").getByText("voltou com 25 de ouro").waitFor();
        await page.locator("[data-today-gold]").getByText("65 de ouro").waitFor();
        assert.equal(await page.getByRole("button", { name: "Ainda juntando ouro" }).isDisabled(), true);

        await page.getByRole("button", { name: /Abrir o baú/ }).click();
        await page.locator("#toast-container").getByText("Você ganhou 45 de ouro.").waitFor();
        await page.locator("#today-missions").getByText("Baú aberto").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("concluir pela tela Hoje mostra os avisos e tira a tarefa da lista", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        // HUD de jogo: nível, barra de XP e moedas.
        await page.locator("[data-hud-level]").getByText("3").waitFor();
        await page.locator("[data-hud-xp-text]").getByText("20 / 200 XP").waitFor();
        await page.locator("[data-hud-gold]").getByText("40").waitFor();
        await page.locator('[data-complete="1"]').click();
        await page.locator("#confirm-modal-confirm").click();
        await page.locator("#toast-container").getByText(/10 XP/).first().waitFor();
        await page.locator(".juice-float").getByText("+10 XP").waitFor({ state: "attached" });
        await page.locator("#today-tasks").getByText("Nada vence hoje").waitFor();
        assert.equal(state.tasks[0].status, "COMPLETED");
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("criação do personagem já escolhe a meta", async () => {
    const state = newState();
    state.character = null;
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#tasks`);
        await page.locator("#character-creation-modal").waitFor();
        await page.fill("#character-name", "Lia");
        await page.locator('input[name="character-focus"][value="VIGOR"]').check();
        await page.locator('input[name="character-goal"][value="INTENSA"]').check({ force: true });
        await page.click("#character-creation-submit");
        await page.locator("#character-creation-modal").waitFor({ state: "detached" });
        assert.equal(call(state, "set_daily_goal").body.p_goal, "INTENSA");
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("banco sem a migração 005: a página inicial mostra as estatísticas", async () => {
    const state = newState();
    state.missing.add("today");
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html`);
        await page.getByText("Bem-vindo de volta, ana").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("Recompensas com catálogo vazio ainda mostra o saldo de pontos", async () => {
    const state = newState();
    state.rewards = [];
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#rewards`);
        await page.locator("#rewards-user-points").getByText(String(state.points)).waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("celular: título longo sem espaços não cria rolagem lateral na tela Hoje", async () => {
    const state = newState();
    state.tasks[0].title = "Revisar_https://exemplo.com/um-endereco-bem-comprido-sem-nenhum-espaco-no-meio";
    const app = await openApp(server, state, { viewport: { width: 360, height: 800 } });
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator("#today-tasks").getByText("Revisar_", { exact: false }).waitFor();
        const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        assert.equal(scroll, width);
    } finally { await app.close(); }
});

test("trocar missão e item que sai do baú (migração 016)", async () => {
    const state = newState();
    state.day.chest = { available: true, opened: null, swaps_left: 1 };
    state.day.missions.forEach((m) => { m.swappable = m.slot > 1; });
    state.chestItem = "Capuz verde";
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        assert.equal(await page.locator('[data-swap="1"]').count(), 0, "a 1ª não troca");
        await page.locator("#today-missions").getByText("🔄 1 troca").waitFor();
        await page.locator('[data-swap="3"]').click();
        await page.locator("#toast-container").getByText("Nova missão: Conclua 1 tarefa recorrente.").waitFor();
        await page.locator("#today-missions").getByText("Conclua 1 tarefa recorrente").waitFor();
        assert.equal(await page.locator("[data-swap]").count(), 0, "acabaram as trocas");

        await page.getByRole("button", { name: /Abrir o baú/ }).click();
        await page.locator("#toast-container").getByText("Saiu do baú: Capuz verde. Veja no Arsenal.").waitFor();
        await page.locator("#today-missions").getByText("e ⚔️ Capuz verde").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
