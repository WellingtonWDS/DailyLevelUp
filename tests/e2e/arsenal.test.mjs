import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server?.close());

test("arsenal: prévia antes de comprar, comprar com ouro, equipar e aparecer no personagem", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#armory`);
        await page.locator('[data-item="elmo_ferro"]').waitFor();
        assert.match(await page.locator('[role="tab"][data-slot="capa"]').innerText(), /•/, "aba com item novo");
        assert.match(await page.locator('[data-item="elmo_alado"]').innerText(), /Libera na patente Aventureiro/);

        const hero = page.locator("canvas[data-hero]");
        const pixels = () => hero.evaluate((c) => c.toDataURL());
        const before = await pixels();
        await page.locator('[data-item="elmo_ferro"]').click();
        assert.notEqual(await pixels(), before, "a prévia veste o item");
        assert.match(await page.locator("[data-effect]").innerText(), /\+3% XP de Vigor/);
        assert.equal(await page.getByRole("button", { name: "Comprar por 🪙 150" }).isDisabled(), true, "falta ouro");

        await page.locator('[role="tab"][data-slot="capa"]').click();
        await page.locator('[data-item="capa_vermelha"]').click();
        await page.getByRole("button", { name: "Comprar por 🪙 80" }).click();
        await page.locator("[data-gold]").getByText("🪙 20").waitFor();
        await page.getByRole("button", { name: "Equipar" }).click();
        await page.locator('[data-item="capa_vermelha"]').getByText("✅ Equipado").waitFor();
        assert.deepEqual(state.character.appearance.gear, { capa: "capa_vermelha" });

        await page.getByRole("button", { name: "Tirar" }).click();
        await page.locator('[data-item="capa_vermelha"]').getByText("Na mochila").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("arsenal: sem a migração 014 avisa em vez de quebrar", async () => {
    const state = newState();
    state.missing.add("armory");
    const app = await openApp(server, state);
    try {
        await app.page.goto(`${server.url}/dashboard.html#armory`);
        await app.page.getByText("O arsenal chega com a próxima atualização do servidor.").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
