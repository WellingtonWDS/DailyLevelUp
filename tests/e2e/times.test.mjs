// Versão 2.0: tela Times (time, chefão, amigos), chefão em Hoje e aviso de tarefa relâmpago.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer, TEAM } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

test("sem time: entrar pelo código mostra o chefão e os membros; parabéns só uma vez", async () => {
    const app = await openApp(server, newState());
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#teams`);
        await page.getByRole("heading", { name: "Seu time" }).waitFor();

        await page.getByLabel("Código de convite").fill("k7qm2x");
        await page.getByRole("button", { name: "Entrar" }).click();
        await page.getByRole("heading", { name: "Guilda do Café" }).waitFor();

        assert.match(await page.locator("#team-card [data-boss-hp]").innerText(), /100 \/ 300/);
        assert.match(await page.locator("#team-card [data-mission]").innerText(), /10 \/ 10/);
        assert.equal(await page.locator("#team-card [data-person]").count(), 2);
        assert.equal(await page.locator('#team-card [data-person="1"]').getByText("você").count(), 1);

        const cheer = page.locator('#team-card [data-cheer="2"]');
        await cheer.click();
        await page.locator('#team-card [data-cheer="2"][disabled]').waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("amigos: aceitar pedido, pedir amizade e ver parabéns recebidos", async () => {
    const app = await openApp(server, newState());
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#teams`);
        await page.getByRole("heading", { name: "Amigos" }).waitFor();
        assert.match(await page.locator("[data-cheers]").innerText(), /Bia mandou parabéns/);

        await page.locator('[data-accept="4"]').click();
        await page.locator('#friends-card [data-person="4"]').waitFor();

        await page.getByLabel("Nome de usuário do amigo").fill("caio");
        await page.getByRole("button", { name: "Adicionar" }).click();
        await page.getByText("Aguardando: @caio").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("Hoje mostra o chefão do time e Times sem a migração 011 avisa", async () => {
    const state = newState();
    state.team = TEAM();
    let app = await openApp(server, state);
    try {
        await app.page.goto(`${server.url}/dashboard.html#today`);
        await app.page.locator("#today-boss").waitFor();
        assert.match(await app.page.locator("#today-boss").innerText(), /Kraken do Celular/);
    } finally { await app.close(); }

    const old = newState();
    old.missing.add("team");
    old.missing.add("friends");
    app = await openApp(server, old);
    try {
        await app.page.goto(`${server.url}/dashboard.html#today`);
        await app.page.getByRole("heading", { name: "Meta do dia" }).waitFor();
        assert.equal(await app.page.locator("#today-boss").count(), 0);
        await app.page.goto(`${server.url}/dashboard.html#teams`);
        await app.page.getByText("Times e amigos chegam com a próxima atualização").waitFor();
    } finally { await app.close(); }
});

test("tarefa relâmpago avisa que vale metade e não conta para o time", async () => {
    const state = newState();
    state.quickTask = true;
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.locator('[data-complete="1"]').click();
        await page.locator("#confirm-modal-confirm").click();
        await page.locator("#toast-container").getByText(/menos de 5 minutos/).waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
