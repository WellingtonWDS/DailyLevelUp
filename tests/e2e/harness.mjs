// Sobe o app num servidor estático e simula a API (n8n + PostgREST) com estado em memória.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const ROOT = new URL("../../", import.meta.url).pathname;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };

export const VALID_TOKEN = `x.${Buffer.from(JSON.stringify({ exp: 4102444800 })).toString("base64url")}.y`; // vence em 2100
export const EXPIRED_TOKEN = `x.${Buffer.from(JSON.stringify({ exp: 1000 })).toString("base64url")}.y`;

export async function startServer() {
    const server = createServer(async (req, res) => {
        const path = normalize(decodeURIComponent(req.url.split("?")[0]));
        try {
            const body = await readFile(join(ROOT, path));
            res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
            res.end(body);
        } catch {
            res.writeHead(404); res.end();
        }
    });
    await new Promise((resolve) => server.listen(0, resolve));
    return { url: `http://localhost:${server.address().port}`, close: () => server.close() };
}

/** Estado inicial da conta simulada. Cada teste ganha uma cópia. */
export function newState() {
    const today = new Date().toISOString();
    return {
        points: 50,
        onboarding: { status: "COMPLETED", current_step: 10, total_steps: 10, tutorial_version: 2 },
        tasks: [
            { task_id: 1, title: "Ler 10 páginas", description: null, status: "PENDING", due_date: today, weight_id: 1, weight_name: "Leve", xp_reward: 10, points_reward: 5, is_recurrent: false, is_overdue: false }
        ],
        rewards: [
            { reward_id: 1, title: "Café especial", description: null, points_cost: 20, minimum_level: 1, meets_level_requirement: true, has_enough_points: true, can_redeem: true, is_custom: true, can_edit: true, can_delete: true, can_hide: false, redemption_count: 0, is_active: true, category: null, reward_type: null }
        ],
        nextId: 100,
        calls: [],
        fail: new Set(),   // nomes de RPC que devem responder erro 500
        delay: 0           // atraso em ms de cada resposta
    };
}

function rpcHandlers(state) {
    const today = new Date().toISOString().slice(0, 10);
    return {
        dashboard: () => [{ user_id: 1, username: "ana", current_level: 3, current_xp: 120, xp_to_next_level: 300, available_points: state.points, pending_tasks: state.tasks.filter((t) => t.status === "PENDING").length }],
        streak_summary: () => [{ current_streak: 4, longest_streak: 9, recent_days: [], available_shields: 1, max_shields: 3 }],
        consistency_calendar: () => [{ start_date: "2026-11-01", end_date: today, days: [] }],
        tasks: () => state.tasks,
        recurrent_tasks: () => [],
        achievements: () => [],
        rewards: () => state.rewards.map((r) => ({ ...r, has_enough_points: state.points >= r.points_cost, can_redeem: state.points >= r.points_cost })),
        hidden_rewards: () => [],
        create_task: (p) => {
            const task = { task_id: state.nextId++, title: p.p_title, description: p.p_description, status: "PENDING", due_date: p.p_due_date, weight_id: p.p_weight_id, weight_name: "Leve", xp_reward: 10, points_reward: 5, is_recurrent: false, is_overdue: false };
            state.tasks.push(task);
            return [task];
        },
        complete_task: (p) => {
            const task = state.tasks.find((t) => t.task_id === p.p_task_id);
            task.status = "COMPLETED";
            state.points += 5;
            return [{ task_id: task.task_id, xp_awarded: 10, base_xp_reward: 10, points_awarded: 5, leveled_up: false, current_level: 3, achievements_unlocked: [], completed_at: new Date().toISOString() }];
        },
        redeem_reward: (p) => {
            const reward = state.rewards.find((r) => r.reward_id === p.p_reward_id);
            state.points -= reward.points_cost;
            reward.redemption_count++;
            return [{ reward_id: reward.reward_id, title: reward.title, points_spent: reward.points_cost, remaining_points: state.points, redemption_count: reward.redemption_count, purchased_at: new Date().toISOString(), achievements_unlocked: [] }];
        },
        onboarding_status: () => [state.onboarding],
        update_onboarding_progress: (p) => {
            const status = { START: "IN_PROGRESS", STEP: "IN_PROGRESS", COMPLETE: "COMPLETED", SKIP: "SKIPPED" }[p.p_action];
            state.onboarding = { ...state.onboarding, status, current_step: p.p_current_step ?? state.onboarding.current_step, total_steps: p.p_total_steps };
            return [state.onboarding];
        },
        restart_onboarding: (p) => {
            state.onboarding = { status: "IN_PROGRESS", current_step: 1, total_steps: p.p_total_steps, tutorial_version: 2 };
            return [state.onboarding];
        }
    };
}

/** Abre o navegador com a API simulada. `login` decide a resposta do /auth/login. */
export async function openApp(server, state, { viewport = { width: 1280, height: 860 }, token = VALID_TOKEN, login } = {}) {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const handlers = rpcHandlers(state);

    await page.route("https://api.fintria.com.br/**", async (route) => {
        const req = route.request();
        const path = new URL(req.url()).pathname;
        const body = req.postData() ? JSON.parse(req.postData()) : {};
        state.calls.push({ path, body });
        if (state.delay) await new Promise((r) => setTimeout(r, state.delay));

        const json = (status, data) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });

        if (path === "/auth/login") return login ? json(...login(body)) : json(401, { success: false, message: "E-mail ou senha incorretos." });
        if (path === "/auth/forgot-password") return json(200, { success: true, message: "Se o e-mail estiver cadastrado, você vai receber um código em alguns minutos." });
        if (path === "/auth/reset-password") {
            return body.code === "123456"
                ? json(200, { success: true, message: "Senha alterada. Entre com a nova senha." })
                : json(400, { success: false, message: "Código inválido ou vencido. Peça um novo código." });
        }

        const name = path.replace("/rpc/", "");
        if (req.headers().authorization !== `Bearer ${VALID_TOKEN}`) return json(401, { message: "JWT expired" });
        if (state.fail.has(name)) return json(500, { message: "Erro interno simulado." });
        const handler = handlers[name];
        return handler ? json(200, handler(body)) : json(404, { message: `RPC não simulada: ${name}` });
    });

    await page.goto(`${server.url}/index.html`);
    if (token) await page.evaluate((t) => localStorage.setItem("dlu_token", t), token);

    return { browser, page, errors, close: () => browser.close() };
}
