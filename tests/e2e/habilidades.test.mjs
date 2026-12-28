// Árvore de habilidades e recuperar a sequência (versão 1.3), com a API simulada.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

const call = (state, name) => state.calls.filter((c) => c.path === `/rpc/${name}`).at(-1);

test("Hoje leva à árvore, que desbloqueia e refaz", async () => {
    const state = newState();
    state.skills.gold = 350;
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator("[data-today-skills]").getByText("3 PH livres").click();
        await page.locator("#page-title").getByText("Habilidades").waitFor();
        assert.equal(await page.locator("[data-branch]").count(), 5);
        assert.equal(await page.locator("[data-node]").count(), 15);
        await page.locator('[data-node="CHARISMA_3"]').click();
        await page.locator("#skills-detail").getByText("Chega com os Times").first().waitFor();
        assert.equal(await page.locator('[data-node="VIGOR_1"]').getAttribute("data-state"), "available");

        await page.locator('[data-node="VIGOR_1"]').click();
        await page.locator('[data-unlock="VIGOR_1"]').click();
        await page.locator("#skills-detail").getByText("✅ Desbloqueada", { exact: true }).waitFor();
        assert.equal(await page.locator('[data-node="VIGOR_1"]').getAttribute("data-state"), "unlocked");

        // Pelo teclado também.
        await page.locator('[data-node="SPIRIT_2"]').focus();
        await page.keyboard.press("Enter");
        await page.locator("#skills-detail").getByText("camada II").waitFor();

        // O painel mostra o ramo inteiro, com a descrição de cada camada.
        await page.locator('[data-node="DISCIPLINE_1"]').click();
        const path = page.locator('[data-branch-path="DISCIPLINE"]');
        await path.getByText("Expedição acumula até 16 h (em vez de 12)").waitFor();
        await path.getByText("Expedição acumula até 24 h").click();
        await page.locator("#skills-detail h2").getByText("Expedição acumula até 24 h").waitFor();
        assert.equal(call(state, "unlock_skill").body.p_node_key, "VIGOR_1");
        await page.locator("#skills-points").getByText("2 PH livres").waitFor();

        await page.getByRole("button", { name: /Refazer a árvore/ }).click();
        await page.locator("#confirm-modal-confirm").click();
        await page.locator("#toast-container").getByText("Seus 3 PH estão livres de novo.").waitFor();
        assert.ok(call(state, "reset_skill_tree"));
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("sequência quebrada ontem: Hoje oferece recuperar", async () => {
    const state = newState();
    state.recovery = { available: true, reason: null, missed_date: "2026-12-27", lost_streak: 5, cost: 300, gold: 320 };
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator("#today-recovery").getByText("Sua sequência de 5 dias quebrou ontem").waitFor();
        await page.getByRole("button", { name: /Recuperar por/ }).click();
        await page.locator("#toast-container").getByText("Sua sequência voltou: 6 dias.").waitFor();
        await page.locator("#today-recovery").waitFor({ state: "detached" });
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("banco sem a migração 006: nada da 1.3 aparece", async () => {
    const state = newState();
    state.missing.add("skill_tree");
    state.missing.add("streak_recovery");
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.getByRole("heading", { name: "Meta do dia" }).waitFor();
        assert.equal(await page.locator("[data-today-skills], #today-recovery").count(), 0);
        await page.goto(`${server.url}/dashboard.html#skills`);
        await page.getByText("chega quando o banco receber a atualização 1.3").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
