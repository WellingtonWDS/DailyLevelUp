// App instalável: manifesto, ícones e service worker.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

test("o app tem manifesto, ícones e service worker ativo", async () => {
    const app = await openApp(server, newState(), { serviceWorkers: "allow" });
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#today`);
        await page.getByRole("heading", { name: "Meta do dia" }).waitFor();

        const href = await page.locator('link[rel="manifest"]').getAttribute("href");
        const manifest = await (await page.request.get(new URL(href, `${server.url}/`).href)).json();
        assert.equal(manifest.display, "standalone");
        assert.ok(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"));
        for (const icon of manifest.icons) assert.equal((await page.request.get(`${server.url}/${icon.src}`)).status(), 200, icon.src);

        const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
        assert.equal(scope, `${server.url}/`);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("Perfil › Conta: notificações com horário e aviso noturno", async () => {
    const state = newState();
    const app = await openApp(server, state, { serviceWorkers: "allow" });
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#profile`);
        await page.locator("#profile-tab-account").click();
        const section = page.locator("#notifications-section");
        await section.getByRole("heading", { name: "Notificações no celular" }).waitFor();
        await section.getByRole("button", { name: /Ativar neste aparelho/ }).waitFor();
        await section.getByText("0 aparelhos inscritos").waitFor();

        await section.getByLabel("Horário").selectOption("8");
        await section.getByLabel("Aviso das 21 h").uncheck();
        await section.getByRole("button", { name: "Salvar preferências" }).click();
        await page.locator("#toast-container").getByText("Preferências salvas.").waitFor();
        const call = state.calls.filter((c) => c.path === "/rpc/set_reminders").at(-1);
        assert.deepEqual(call.body, { p_enabled: true, p_reminder_hour: 8, p_night_warning: false });
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});
