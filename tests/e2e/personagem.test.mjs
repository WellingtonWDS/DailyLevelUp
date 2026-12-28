// Personagem (versão 1.1) no navegador, com a API simulada.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

const call = (state, name) => state.calls.filter((c) => c.path === `/rpc/${name}`).at(-1);

test("primeiro acesso: cria o personagem antes do guia e o busto aparece no cabeçalho", async () => {
    const state = newState();
    state.character = null;
    state.onboarding = { status: "NOT_STARTED", current_step: 0, total_steps: 10, tutorial_version: 2 };
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#dashboard`);
        const modal = page.locator("#character-creation-modal");
        await modal.waitFor();
        assert.equal(state.calls.some((c) => c.path === "/rpc/update_onboarding_progress"), false, "o guia espera o personagem");

        // validação: nome curto e nenhuma área
        await page.fill("#character-name", "A");
        await page.click("#character-creation-submit");
        await modal.getByRole("alert").getByText("de 2 a 20 caracteres").waitFor();
        await page.fill("#character-name", "Lia");
        await page.click("#character-creation-submit");
        await modal.getByRole("alert").getByText("1 ou 2 áreas de foco").waitFor();

        // no máximo 2 áreas
        for (const key of ["VIGOR", "SPIRIT", "CHARISMA"]) await page.locator(`input[name="character-focus"][value="${key}"]`).check({ force: true }).catch(() => {}); // a 3ª falha de propósito
        assert.equal(await page.locator('input[name="character-focus"]:checked').count(), 2);

        await page.locator('input[name="character-hair"][value="longo"]').check({ force: true });
        await page.locator('input[name="character-tunic"][value="vinho"]').check({ force: true });
        await page.click("#character-creation-submit");
        await modal.waitFor({ state: "detached" });

        const body = call(state, "create_character").body;
        assert.equal(body.p_name, "Lia");
        assert.deepEqual(body.p_focus, ["VIGOR", "SPIRIT"]);
        assert.deepEqual(body.p_appearance, { skin: "media", hair: "longo", hairColor: "castanho", tunic: "vinho" });

        await page.locator("#character-bust").getByText("Lia").waitFor();
        const order = state.calls.map((c) => c.path);
        assert.ok(order.indexOf("/rpc/create_character") < order.lastIndexOf("/rpc/onboarding_status"), "o guia é consultado depois da criação");
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("tarefa com área: grava o atributo e o aviso mostra o XP dele", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#tasks`);
        await page.getByRole("heading", { name: "Ler 10 páginas" }).waitFor();

        await page.click("#new-task-btn");
        await page.fill("#new-task-title", "Correr 5 km");
        await page.locator('input[name="new-task-attribute"][value="VIGOR"]').check({ force: true });
        await page.click("#new-task-submit-btn");
        const card = page.locator("article", { has: page.getByRole("heading", { name: "Correr 5 km" }) });
        await card.locator('[data-attribute="VIGOR"]').waitFor();
        const taskId = call(state, "create_task") && state.tasks.at(-1).task_id;
        assert.deepEqual(call(state, "set_task_attribute").body, { p_task_id: taskId, p_attribute: "VIGOR" });

        await page.locator(`[data-action='complete-task'][data-task-id='${taskId}']`).click();
        const confirm = page.locator("#confirm-modal-confirm");
        if (await confirm.isVisible().catch(() => false)) await confirm.click();
        await page.locator("#toast-container").getByText("+11 XP em 💪 Vigor (foco +10%)", { exact: false }).waitFor();
        await page.locator("#toast-container").getByText("Vigor chegou ao nível 2").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("perfil mostra o personagem, o radar e edita sem perder o dia 1", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#profile`);
        const card = page.locator("#profile-character-card");
        await card.getByRole("heading", { name: "Thor" }).waitFor();
        await card.getByText("Próxima patente: Aprendiz no nível 5.").waitFor();
        assert.equal(await card.locator('[data-radar="dia1"]').count(), 1);
        assert.equal(await card.locator('[data-radar="hoje"]').count(), 1);
        assert.equal(await card.locator('li[data-attribute="VIGOR"]').getByText("Nível 3").count(), 1);

        await card.getByRole("button", { name: "Editar personagem" }).click();
        await page.fill("#character-name", "Thor Filho");
        await page.click("#character-creation-submit");
        await card.getByRole("heading", { name: "Thor Filho" }).waitFor();
        assert.equal(call(state, "update_character").body.p_name, "Thor Filho");
        await page.locator("#character-bust").getByText("Thor Filho").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("banco sem a migração 003: o app segue sem personagem e sem área", async () => {
    const state = newState();
    for (const name of ["character", "task_attributes", "recurrent_task_attributes", "set_task_attribute"]) state.missing.add(name);
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#tasks`);
        await page.getByRole("heading", { name: "Ler 10 páginas" }).waitFor();
        assert.equal(await page.locator("#character-creation-modal, #character-bust").count(), 0);
        assert.equal(await page.locator("[data-attribute]").count(), 0);

        await page.click("#new-task-btn");
        await page.fill("#new-task-title", "Correr 5 km");
        await page.click("#new-task-submit-btn");
        await page.getByRole("heading", { name: "Correr 5 km" }).waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
