// Versão 1.6: conquistas secretas, título sob o nome, item de prêmio e recompensa travada por atributo.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { newState, openApp, startServer } from "./harness.mjs";

let server;
before(async () => { server = await startServer(); });
after(() => server?.close());

const base = { xp_reward: 100, points_reward: 10, reward_streak_shields: 0, claimed: true, claimable: false, notification_seen: true, rarity: "EPIC", category: "SECRET" };
const ACHIEVEMENTS = () => [
    { ...base, achievement_id: 130, title: "Coruja", description: "Conclua uma tarefa de madrugada.", is_unlocked: true, achieved_at: "2026-12-01T03:00:00",
      progress_current: 1, progress_target: 1, progress_percent: 100, secret: true, title_reward: "Coruja" },
    { ...base, achievement_id: 131, title: "???", description: null, is_unlocked: false, progress_current: null, progress_target: null, progress_percent: null,
      secret: true, hint: "Comece o ano com o pé direito.", claimed: false },
    { ...base, achievement_id: 35, title: "Fênix", description: "Recupere uma sequência.", is_unlocked: false, progress_current: 0, progress_target: 1, progress_percent: 0,
      secret: false, title_reward: "Fênix", item_name: "Chama da fênix", claimed: false }
];

test("conquistas: secreta mostra a dica, prêmio de título e item, e usar o título mostra sob o nome", async () => {
    const state = newState();
    state.achievements = ACHIEVEMENTS();
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#profile`);
        await page.locator('[data-profile-tab="achievements"]').click();
        const secreta = page.locator('[data-achievement-card="131"]');
        assert.match(await secreta.innerText(), /\?\?\?[\s\S]*Dica: Comece o ano com o pé direito\./);
        assert.match(await page.locator('[data-achievement-card="35"]').innerText(), /Título “Fênix”[\s\S]*Chama da fênix/);
        assert.equal(await page.locator('[data-achievement-card="35"] [data-action="use-title"]').count(), 0, "travada não deixa usar");

        await page.locator('[data-achievement-card="130"]').getByRole("button", { name: "Usar o título" }).click();
        await page.getByText("Agora você é “Coruja”.").waitFor();
        assert.equal(state.character.appearance.title, "Coruja");
        await page.locator('[data-achievement-card="130"]').getByRole("button", { name: /Título em uso/ }).waitFor();

        await page.goto(`${server.url}/dashboard.html#today`);
        assert.match(await page.locator("[data-hero-title]").first().innerText(), /Coruja/);
    } finally {
        await app.close();
    }
});

test("recompensas: travada por atributo mostra o nível que falta e não deixa resgatar", async () => {
    const state = newState();
    state.rewardLocks = [{ reward_id: 1, required_attribute: "VIGOR", required_attribute_level: 15, current_level: 3 }];
    const app = await openApp(server, state);
    try {
        const { page } = app;
        await page.goto(`${server.url}/dashboard.html#rewards`);
        await page.getByText("Libera com Vigor 15 (você: 3)").waitFor();
        assert.equal(await page.locator("[data-action=\"redeem-reward\"]").count(), 0, "sem botão de resgate");
    } finally {
        await app.close();
    }
});
