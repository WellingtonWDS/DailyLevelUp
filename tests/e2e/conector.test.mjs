// Perfil › Conta: chaves do conector do Claude.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

const openAccount = async (page) => {
    await page.goto(`${server.url}/dashboard.html#profile`);
    await page.locator("#profile-tab-account").click();
};

test("gera a chave, mostra uma vez só e revoga com confirmação", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await openAccount(page);
        const section = page.locator("#connector-section");
        await section.getByText("Nenhuma chave ainda.").waitFor();
        await section.getByText("https://api.fintria.com.br/mcp").waitFor();

        await page.fill("#connector-label", "Duet");
        await section.getByRole("button", { name: "Gerar chave" }).click();
        const secret = section.locator("[data-connector-secret]");
        await secret.waitFor();
        assert.match(await secret.textContent(), /^dlu_f+0100$/);
        await section.locator('[data-connector-key="100"]').getByText("Duet").waitFor();

        await section.getByRole("button", { name: "Revogar" }).click();
        await page.locator("#confirm-modal-confirm").click();
        await section.locator('[data-connector-key="100"]').getByText(/revogada em/).waitFor();
        assert.equal(state.connectorKeys[0].revoked_at !== null, true);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("banco sem a migração 004: a seção não aparece", async () => {
    const state = newState();
    state.missing.add("connector_keys");
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await openAccount(page);
        await page.getByRole("button", { name: "Sair da conta" }).waitFor();
        assert.equal(await page.locator("#connector-section").isVisible(), false);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
