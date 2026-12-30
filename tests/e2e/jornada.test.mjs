// Versão 1.5: tela Jornada, atalho e volta por cima em Hoje, menu do celular.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

test("Jornada: antes × hoje, números, retrato do mês navegável, ano e diário", async () => {
    const app = await openApp(server, newState());
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#journey`);
        await page.getByRole("heading", { name: "Antes × hoje" }).waitFor();

        assert.equal(await page.locator("[data-portrait]").count(), 3);
        assert.equal(await page.locator('[data-radar="dia1"]').count(), 1);
        assert.match(await page.locator("[data-journey-stats]").innerText(), /42[\s\S]*18[\s\S]*9/);
        assert.match(await page.locator("#journey-year").innerText(), /Seu 2026[\s\S]*Vigor[\s\S]*dezembro/);

        assert.equal(await page.locator("[data-month-label]").innerText(), "dezembro de 2026");
        await page.getByRole("button", { name: "Mês anterior" }).click();
        assert.equal(await page.locator("[data-month-label]").innerText(), "novembro de 2026");
        assert.ok(await page.getByRole("button", { name: "Mês anterior" }).isDisabled());

        assert.equal(await page.locator("[data-journal-kind]").count(), 3);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("Jornada sem a migração 010 avisa em vez de quebrar", async () => {
    const state = newState();
    state.missing.add("journey");
    const app = await openApp(server, state);
    try {
        await app.page.goto(`${server.url}/dashboard.html#journey`);
        await app.page.getByText("A Jornada chega com a próxima atualização").waitFor();
    } finally { await app.close(); }
});

test("Hoje: volta por cima e atalho; no celular Jornada fica no lugar de Times", async () => {
    const state = newState();
    state.day.comeback = { days_away: 4 };
    const app = await openApp(server, state, { viewport: { width: 390, height: 800 } });
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator("#today-comeback").waitFor();
        assert.match(await page.locator("#today-comeback").innerText(), /4 dias fora/);

        // No celular a Jornada fica no menu "Mais" (a barra tem Hoje, Tarefas, Recompensas, Perfil e Mais)
        assert.equal(await page.locator('nav a[data-page="journey"]:visible').count(), 0);
        assert.equal(await page.locator("[data-more-menu]:visible").count(), 1);

        await page.locator("[data-today-journey]").click();
        await page.getByRole("heading", { name: "Antes × hoje" }).waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("Celular: o menu Mais leva às telas fora da barra, destaca-se nelas e mostra os PH livres", async () => {
    const state = newState();
    const app = await openApp(server, state, { viewport: { width: 390, height: 800 } });
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator("[data-more-menu]").waitFor();
        await page.locator("[data-more-badge]:not(.hidden)").waitFor();

        for (const [label, title] of [["Times", "Times"], ["Ajuda", "Ajuda"], ["Habilidades", "Habilidades"]]) {
            await page.locator("[data-more-menu]").click();
            await page.locator("#action-sheet-content").getByRole("button", { name: new RegExp(`^${label}`) }).click();
            await page.locator("#page-title", { hasText: title }).waitFor();
            assert.match(await page.locator("[data-more-menu]").getAttribute("class"), /nav-active/);
        }

        await page.locator('nav a[data-page="tasks"]:visible').click();
        await page.locator("#page-title", { hasText: "Tarefas" }).waitFor();
        assert.doesNotMatch(await page.locator("[data-more-menu]").getAttribute("class"), /nav-active/);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
