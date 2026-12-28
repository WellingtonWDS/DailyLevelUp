// Fluxos principais no navegador, com a API simulada (tests/e2e/harness.mjs).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { EXPIRED_TOKEN, VALID_TOKEN, newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server.close());

const ROUTES = ["dashboard", "tasks", "rewards", "profile", "help"];

test("login: erro fica na tela; acerto abre o painel", async () => {
    const state = newState();
    let attempt = 0;
    const app = await openApp(server, state, {
        token: null,
        login: () => (++attempt === 1
            ? [401, { success: false, message: "E-mail ou senha incorretos." }]
            : [200, { success: true, token: VALID_TOKEN, user: { user_id: 1, username: "ana" } }])
    });
    try {
        const { page } = app;
        await page.fill("#login-email", "ana@email.com");
        await page.fill("#login-password", "12345678");
        await page.click("#login-btn");
        await page.getByText("E-mail ou senha incorretos.").waitFor();
        assert.match(page.url(), /index\.html$/);

        await page.click("#login-btn");
        await page.waitForURL(/dashboard\.html/);
        await page.getByRole("heading", { name: "Meta do dia" }).waitFor(); // a página inicial é a tela Hoje
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("esqueci minha senha: pede o código, erra, acerta e volta ao login", async () => {
    const state = newState();
    const app = await openApp(server, state, { token: null });
    try {
        const { page } = app;
        await page.fill("#login-email", "Ana@Email.com");
        await page.click("#show-forgot");
        assert.equal(await page.inputValue("#forgot-email"), "Ana@Email.com");
        await page.click("#forgot-btn");
        await page.getByText("você vai receber um código").waitFor();

        await page.fill("#reset-code", "12");
        await page.click("#reset-btn");
        await page.getByText("O código tem 6 números.").waitFor();

        await page.fill("#reset-code", "999999");
        await page.fill("#reset-password", "novasenha1");
        await page.fill("#reset-password-confirm", "novasenha1");
        await page.click("#reset-btn");
        await page.getByText("Código inválido ou vencido").waitFor();

        await page.fill("#reset-code", "123456");
        await page.click("#reset-btn");
        await page.getByText("Senha alterada").waitFor();
        assert.ok(await page.isVisible("#login-form"));
        assert.equal(await page.inputValue("#login-email"), "ana@email.com");

        const reset = state.calls.filter((c) => c.path === "/auth/reset-password").at(-1);
        assert.deepEqual(reset.body, { email: "ana@email.com", code: "123456", password: "novasenha1" });
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("sessão vencida abre o login", async () => {
    const app = await openApp(server, newState(), { token: EXPIRED_TOKEN });
    try {
        await app.page.goto(`${server.url}/dashboard.html#tasks`);
        await app.page.waitForURL(/index\.html/);
        assert.equal(await app.page.evaluate(() => localStorage.getItem("dlu_token")), null);
    } finally { await app.close(); }
});

test("logout pede confirmação", async () => {
    const app = await openApp(server, newState());
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#dashboard`);
        const logout = page.locator("[data-action='logout']:visible").first();
        await logout.click();
        await page.locator("#confirm-modal-cancel").click();
        assert.match(page.url(), /dashboard\.html/);
        assert.ok(await page.evaluate(() => localStorage.getItem("dlu_token")));

        await logout.click();
        await page.locator("#confirm-modal-confirm").click();
        await page.waitForURL(/index\.html/);
        assert.equal(await page.evaluate(() => localStorage.getItem("dlu_token")), null);
    } finally { await app.close(); }
});

test("criar e concluir tarefa", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#tasks`);
        await page.getByRole("heading", { name: "Ler 10 páginas" }).waitFor();

        await page.click("#new-task-btn");
        await page.fill("#new-task-title", "Treinar 30 minutos");
        await page.locator('input[name="new-task-weight"]').first().check({ force: true });
        await page.click("#new-task-submit-btn");
        await page.getByRole("heading", { name: "Treinar 30 minutos" }).waitFor();
        assert.equal(state.calls.find((c) => c.path === "/rpc/create_task").body.p_title, "Treinar 30 minutos");

        await page.locator("[data-action='complete-task'][data-task-id='1']").click();
        const confirm = page.locator("#confirm-modal-confirm");
        if (await confirm.isVisible().catch(() => false)) await confirm.click();
        await page.locator("#toast-container").getByText(/10 XP/).waitFor();
        assert.equal(state.tasks[0].status, "COMPLETED");
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("resgatar recompensa desconta os pontos", async () => {
    const state = newState();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#rewards`);
        await page.locator("[data-action='redeem-reward'][data-reward-id='1']").click();
        await page.locator("#confirm-modal-confirm").click();
        await page.locator("#toast-container").waitFor();
        assert.equal(state.points, 30);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

test("guia inicial passa pelas 10 etapas em todas as telas", async () => {
    const state = newState();
    state.onboarding = { status: "NOT_STARTED", current_step: 0, total_steps: 10, tutorial_version: 2 };
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#dashboard`);
        const seen = [];
        for (let i = 1; i <= 10; i++) {
            await page.locator("#onboarding-tour-title").waitFor({ state: "visible" });
            await page.waitForFunction((n) => document.querySelector("#onboarding-tour-progress")?.textContent.includes(String(n)), i);
            seen.push([await page.locator("#onboarding-tour-title").textContent(), page.url().split("#")[1]]);
            // Clique durante a troca de etapa é ignorado de propósito: repete até o servidor registrar.
            const before = JSON.stringify(state.onboarding);
            for (let tries = 0; JSON.stringify(state.onboarding) === before; tries++) {
                assert.ok(tries < 20, `etapa ${i} não avançou`);
                await page.click("#onboarding-tour-next", { timeout: 2000 }).catch(() => {});
                await page.waitForTimeout(100);
            }
        }
        await page.locator("#onboarding-tour-panel").waitFor({ state: "hidden" });
        assert.equal(state.onboarding.status, "COMPLETED");
        assert.deepEqual(seen.map(([, r]) => r), ["dashboard", "dashboard", "dashboard", "dashboard", "dashboard", "tasks", "tasks", "rewards", "profile", "dashboard"]);
        assert.deepEqual(app.errors, []);
    } finally { await app.close(); }
});

for (const [label, viewport] of [["celular", { width: 375, height: 740 }], ["desktop", { width: 1280, height: 860 }]]) {
    test(`telas abrem sem erro e sem rolagem lateral (${label})`, async () => {
        const app = await openApp(server, newState(), { viewport });
        try {
            for (const route of ROUTES) {
                await app.page.goto(`${server.url}/dashboard.html#${route}`);
                await app.page.waitForTimeout(400);
                const overflow = await app.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
                assert.ok(overflow <= 0, `${route}: rolagem lateral de ${overflow}px`);
            }
            assert.deepEqual(app.errors, []);
        } finally { await app.close(); }
    });
}

test("API fora do ar: cada tela mostra uma mensagem, nunca fica em branco ou carregando", async () => {
    const state = newState();
    for (const rpc of ["dashboard", "tasks", "recurrent_tasks", "rewards", "achievements", "streak_summary", "consistency_calendar"]) state.fail.add(rpc);
    const app = await openApp(server, state);
    try {
        for (const route of ["dashboard", "tasks", "rewards", "profile"]) {
            await app.page.goto(`${server.url}/dashboard.html#${route}`);
            await app.page.waitForTimeout(600);
            const text = await app.page.locator("main").innerText();
            assert.match(text, /não foi possível|erro|tente novamente/i, `${route} sem mensagem de erro:\n${text.slice(0, 300)}`);
        }
    } finally { await app.close(); }
});

test("listas vazias mostram orientação", async () => {
    const state = newState();
    state.tasks = []; state.rewards = [];
    const app = await openApp(server, state);
    try {
        for (const route of ["tasks", "rewards"]) {
            await app.page.goto(`${server.url}/dashboard.html#${route}`);
            await app.page.waitForTimeout(500);
            const text = await app.page.locator("main").innerText();
            assert.match(text, /nenhum|nenhuma|ainda não|crie|cadastre/i, `${route} vazia sem orientação:\n${text.slice(0, 300)}`);
        }
    } finally { await app.close(); }
});

test("API lenta: as telas mostram que estão carregando", async () => {
    const state = newState();
    state.delay = 3000;
    const app = await openApp(server, state, { viewport: { width: 375, height: 740 } });
    try {
        for (const route of ["dashboard", "tasks", "rewards"]) {
            await app.page.goto(`${server.url}/dashboard.html#${route}`);
            await app.page.waitForTimeout(500);
            const text = await app.page.locator("main").innerText();
            assert.match(text, /carregando/i, `${route} sem aviso de carregamento`);
        }
    } finally { await app.close(); }
});
