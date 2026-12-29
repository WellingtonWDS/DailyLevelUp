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
        await page.getByRole("button", { name: "Entrar", exact: true }).click();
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

test("chefão aparece desenhado (128×128 em 2×) e cinza quando derrotado", async () => {
    const state = newState();
    state.team = TEAM();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#teams`);
        const art = page.locator("#team-card canvas[data-boss-art]");
        await art.waitFor();
        const info = await art.evaluate((c) => {
            const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
            let painted = 0;
            for (let i = 3; i < d.length; i += 4) if (d[i]) painted++;
            return { w: c.width, h: c.height, painted, label: c.getAttribute("aria-label") };
        });
        assert.deepEqual([info.w, info.h], [256, 256]);
        assert.ok(info.painted > 256 * 256 * 0.2, "o desenho ocupa boa parte do quadro");
        assert.equal(info.label, "Kraken do Celular");

        state.team.week.defeated = true;
        await page.reload();
        await page.locator("#team-card canvas[data-boss-art][data-defeated=true]").waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("desafios: aceitar o convite e lançar um novo; liga: entrar, ver a tabela e sair", async () => {
    const app = await openApp(server, newState());
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#teams`);
        await page.getByRole("heading", { name: "⚔️ Desafios" }).waitFor();
        assert.match(await page.locator("#challenges-card").innerText(), /Venceu contra Ana \(9 × 6\)/);

        await page.locator('[data-accept-challenge="7"]').click();
        await page.locator('[data-challenge="7"] [data-score]').waitFor();

        await page.getByLabel("Aposta em ouro").fill("30");
        await page.getByRole("button", { name: "Desafiar" }).click();
        await page.getByText("Esperando Bia aceitar · 🪙 30 cada").waitFor();

        await page.getByRole("button", { name: "Entrar na liga" }).click();
        await page.locator("#league-card [data-tier]").getByText("Prata").waitFor();
        assert.equal(await page.locator("#league-card li").count(), 5);
        assert.match(await page.locator("#league-card [data-me]").innerText(), /Thor[\s\S]*310 XP/);
        assert.match(await page.locator("[data-last-result]").innerText(), /1º lugar, subiu/);

        await page.getByRole("button", { name: "Sair da liga" }).click();
        await page.locator("#confirm-modal-confirm").click();
        await page.getByRole("button", { name: "Entrar na liga" }).waitFor();
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("rankings: troca de ranking e de aba sem recarregar a página; some sem a migração", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#teams`);
        await page.locator("#rankings-card [data-me]").getByText("Thor").waitFor();
        assert.match(await page.locator("[data-my-place]").innerText(), /1º de 2/);

        await page.getByLabel("Qual ranking").selectOption("ATTR_SPIRIT");
        await page.getByRole("button", { name: "Geral" }).click();
        await page.locator("[data-my-place]").getByText("12º de 40").waitFor();
        assert.equal(await page.locator("#rankings-card li[aria-hidden]").count(), 1, "reticências antes da sua posição");
        assert.deepEqual(state.rankingCalls.slice(-2), ["ATTR_SPIRIT:FRIENDS", "ATTR_SPIRIT:GLOBAL"]);
        assert.equal(await page.getByRole("button", { name: "Geral" }).getAttribute("aria-pressed"), "true");

        state.missing.add("rankings");
        await page.reload();
        await page.getByRole("heading", { name: "Amigos" }).waitFor();
        await page.waitForTimeout(300);
        assert.equal(await page.locator("#rankings-card").count(), 0);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
