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
        await page.locator("[data-tree]").waitFor(); // o título muda antes de a árvore chegar da API
        assert.equal(await page.locator("[data-branch]").count(), 5);
        assert.equal(await page.locator("[data-node]").count(), 60);

        // Descrição no balão ao passar o mouse.
        await page.locator('[data-node="DISCIPLINE_2"]').hover();
        const tip = page.locator("[data-tooltip]");
        await tip.getByText("+4 h no teto da expedição").waitFor();
        await tip.getByText("Exige Disciplina no nível 5").waitFor();
        await page.locator('[data-node="CHARISMA_3"]').hover();
        await tip.getByText("Chega com os Times").waitFor();
        assert.equal(await page.locator('[data-node="VIGOR_1"]').getAttribute("data-state"), "available");

        // Clicar escolhe o nó; o painel de apoio tem o botão.
        await page.locator('[data-node="VIGOR_1"]').click();
        await page.locator('[data-unlock="VIGOR_1"]').click();
        await page.locator("#toast-container").getByText("Habilidade desbloqueada.").waitFor();
        await page.locator('[data-node="VIGOR_1"][data-state="unlocked"]').waitFor();
        // A ligação acesa do Vigor é vertical (largura ~0): desenha o SVG numa imagem e confere
        // que o pixel no meio da linha está pintado de vermelho.
        const rgb = await page.evaluate(async () => {
            const svg = document.querySelector("[data-tree]");
            const line = svg.querySelector('line[stroke="#ef4444"][filter]');
            const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((k) => Number(line.getAttribute(k)));
            const [vx, vy, vw, vh] = svg.getAttribute("viewBox").split(" ").map(Number);
            const size = 800;
            const img = new Image();
            img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
            await img.decode();
            const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, size, size);
            const [px, py] = [((x1 + x2) / 2 - vx) / vw * size, ((y1 + y2) / 2 - vy) / vh * size];
            return [...ctx.getImageData(Math.round(px), Math.round(py), 1, 1).data];
        });
        assert.ok(rgb[0] > 150 && rgb[1] < 120, `a linha do Vigor aparece (pixel ${rgb})`);
        assert.equal(await page.locator('[data-node="VIGOR_S1"]').getAttribute("data-state"), "locked", "atributo ainda no nível 1");
        await page.locator("#skills-points").getByText("2 PH livres").waitFor();

        // Pelo teclado também.
        await page.locator('[data-node="SPIRIT_1"]').focus();
        await page.keyboard.press("Enter");
        await page.locator("[data-selected-title]").getByText("+5% de XP de Espírito nas tarefas de Espírito").waitFor();

        // Zoom pelos botões mexe no viewBox e o botão ⤢ volta ao todo.
        const box = () => page.locator("[data-tree]").getAttribute("viewBox");
        const inicial = await box();
        await page.getByRole("button", { name: "Aproximar" }).click();
        assert.notEqual(await box(), inicial);
        await page.getByRole("button", { name: "Ver a árvore inteira" }).click();
        assert.equal(await box(), inicial);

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
