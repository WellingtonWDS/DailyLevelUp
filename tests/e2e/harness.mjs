// Sobe o app num servidor estático e simula a API (n8n + PostgREST) com estado em memória.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const ROOT = new URL("../../", import.meta.url).pathname;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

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
        character: CHARACTER(),
        taskAttributes: {},
        connectorKeys: [],
        day: DAY(),
        skills: SKILLS(),
        journey: JOURNEY(),
        team: null,
        friends: FRIENDS(),
        challenges: CHALLENGES(),
        armory: ARMORY(),
        rankingCalls: [],
        league: { joined: false, standings: [] },
        push: { public_key: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U", enabled: true, reminder_hour: 19, night_warning: true, devices: 0 },
        recovery: { available: false, reason: "Não há sequência quebrada ontem para recuperar.", missed_date: null, lost_streak: 0, cost: 300, gold: 40 },
        nextId: 100,
        calls: [],
        fail: new Set(),   // nomes de RPC que devem responder erro 500
        missing: new Set(), // nomes de RPC que respondem 404 (banco sem a migração)
        delay: 0           // atraso em ms de cada resposta
    };
}

const ATTRS = ["VIGOR", "INTELLECT", "SPIRIT", "CHARISMA", "DISCIPLINE"];
const attributes = (levels = {}) => ATTRS.map((attribute) => ({ attribute, xp: 0, level: levels[attribute] ?? 1, level_xp: 0, next_level_xp: 20 }));

export const DAY = () => ({
    today: new Date().toISOString().slice(0, 10), goal: "LEVE", goal_xp: 10, goal_progress: 0, goal_met: false,
    missions: [
        { slot: 1, title: "Conclua 1 tarefa de Carisma", kind: "ATTRIBUTE_TASK", attribute: "CHARISMA", target: 1, gold: 20, progress: 0, completed: false },
        { slot: 2, title: "Conclua 2 tarefas", kind: "TASKS_COUNT", target: 2, gold: 15, progress: 1, completed: false },
        { slot: 3, title: "Ganhe 40 XP em tarefas", kind: "XP_EARNED", target: 40, gold: 15, progress: 10, completed: false }
    ],
    chest: { available: false, opened: null },
    expedition: { gold_ready: 25, hours: 5.5, cap_hours: 12, gold_per_hour: 5.3, multiplier: 1, reason: "Meta cumprida ontem" },
    gold: 40, current_streak: 4
});

// Os mesmos 60 nós da migração 007, lidos do próprio arquivo.
const NODE_ROW = /\('([A-Z]+_\w+)', '([A-Z]+)', (\d), '((?:[^']|'')+)', (\d+), (NULL|'[^']+'), (NULL|'[^']+'), '([TAB])', (TRUE|FALSE)/g;
const NODE_DEFS = [...readFileSync(new URL("../../database/migrations/007_arvore_ampliada.sql", import.meta.url), "utf8").matchAll(NODE_ROW)]
    .map(([, key, attribute, tier, title, level, soon, parent, path, notable]) => ({
        key, attribute, tier: Number(tier), title: title.replace(/''/g, "'"), min_attribute_level: Number(level),
        coming_soon: soon === "NULL" ? null : soon.slice(1, -1), parent: parent === "NULL" ? null : parent.slice(1, -1),
        path, notable: notable === "TRUE"
    }));

/** Recalcula quais nós dá para desbloquear, como api.skill_tree. */
export function refreshCanUnlock(skills) {
    const done = new Set(skills.nodes.filter((n) => n.unlocked).map((n) => n.key));
    skills.nodes.forEach((n) => {
        n.can_unlock = !n.unlocked && !n.coming_soon && n.attribute_level >= n.min_attribute_level
            && skills.points.available > 0 && (!n.parent || done.has(n.parent));
    });
    return skills;
}

export const SKILLS = () => refreshCanUnlock({
    points: { from_level: 3, from_attributes: 0, from_milestones: 0, earned: 3, spent: 0, available: 3 },
    nodes: NODE_DEFS.map((n) => ({ ...n, attribute_level: 1, unlocked: false, can_unlock: false })),
    milestones: [7, 30, 100, 365].map((days) => ({ days, reached: days <= 9 })),
    reset_cost: 300, gold: 40, bonuses: null
});

export const CHARACTER = () => ({
    name: "Thor", appearance: { skin: "media", hair: "curto", hairColor: "preto", tunic: "verde" }, focus: ["VIGOR"],
    created_at: new Date().toISOString(), focus_bonus_until: new Date(Date.now() + 28 * 864e5).toISOString(),
    day_one: { attributes: attributes() }, attributes: attributes({ VIGOR: 3, INTELLECT: 2 }),
    current_level: 3, current_xp: 120, rank: "NOVATO"
});

const PERSON = (user_id, username, name, extra = {}) => ({
    user_id, username, name, appearance: CHARACTER().appearance, level: 4, rank: "NOVATO", current_streak: 3, achievements: 2,
    cheered_today: false, ...extra
});

export const TEAM = () => ({
    team_id: 1, team_name: "Guilda do Café", invite_code: "K7QM2X", is_leader: true, max_members: 10,
    members: [
        PERSON(1, "thor", "Thor", { role: "LEADER", is_me: true, damage: 120, tasks: 6 }),
        PERSON(2, "ana", "Ana", { role: "MEMBER", is_me: false, damage: 80, tasks: 4 })
    ],
    week: { week_start: "2026-12-28", ends: "2027-01-03", boss_name: "Kraken do Celular", boss_hp: 300, damage: 200, defeated: false,
            mission_target: 10, tasks: 10, mission_done: true }
});

const ITEM = (key, slot, name, extra) => ({ key, slot, name, rarity: "COMUM", source: "SHOP", price: null, req_rank: null, req_attribute: null,
    req_level: null, boss_name: null, effect: null, effect_value: 0, owned: false, new: false, ...extra });
export const ARMORY = () => ({
    gold: 100, gear: {},
    items: [
        ITEM("capuz_marrom", "elmo", "Capuz de viajante", { price: 40, owned: true }),
        ITEM("elmo_ferro", "elmo", "Elmo de ferro", { rarity: "RARO", price: 150, effect: "ATTR_XP_VIGOR", effect_value: 3 }),
        ITEM("elmo_alado", "elmo", "Elmo alado", { rarity: "EPICO", source: "RANK", req_rank: "AVENTUREIRO", effect: "ATTR_XP_DISCIPLINE", effect_value: 4 }),
        ITEM("capa_vermelha", "capa", "Capa vermelha", { price: 80, effect: "ATTR_XP_VIGOR", effect_value: 2 }),
        ITEM("capa_dourada", "capa", "Capa dourada", { rarity: "EPICO", source: "CHEST", effect: "CHEST_GOLD", effect_value: 5, owned: true, new: true }),
        ITEM("aura_spirit", "aura", "Aura do espírito", { rarity: "EPICO", source: "ATTRIBUTE", req_attribute: "SPIRIT", req_level: 10, effect: "ATTR_XP_SPIRIT", effect_value: 5 })
    ]
});

export const CHALLENGES = () => [
    { challenge_id: 7, opponent_id: 3, opponent_name: "Bia", mine: false, stake: 20, status: "PENDING", ends_at: null, my_tasks: 0, their_tasks: 0, won: null },
    { challenge_id: 5, opponent_id: 2, opponent_name: "Ana", mine: true, stake: 0, status: "DONE", ends_at: "2026-12-20T10:00:00", my_tasks: 9, their_tasks: 6, won: true }
];

export const LEAGUE = () => ({
    joined: true, tier: "PRATA", week_start: "2026-12-28", ends: "2027-01-03", promote: 2, demote: 1,
    standings: [
        { position: 1, name: "Kai", rank: "AVENTUREIRO", xp: 420, is_me: false },
        { position: 2, name: "Thor", rank: "NOVATO", xp: 310, is_me: true },
        { position: 3, name: "Mira", rank: "APRENDIZ", xp: 180, is_me: false },
        { position: 4, name: "Aventureiro", rank: "NOVATO", xp: 90, is_me: false },
        { position: 5, name: "Zé", rank: "NOVATO", xp: 0, is_me: false }
    ],
    last_result: { week_start: "2026-12-21", tier: "BRONZE", position: 1, result: "UP" }
});

export const FRIENDS = () => ({
    friends: [PERSON(3, "bia", "Bia")],
    incoming: [{ user_id: 4, username: "lia" }],
    outgoing: [],
    cheers: [{ from: "Bia", at: new Date().toISOString() }]
});

export const JOURNEY = () => ({
    day_one: { appearance: CHARACTER().appearance, level: 1, rank: "NOVATO", attributes: attributes() },
    now: { appearance: CHARACTER().appearance, name: "Thor", level: 6, rank: "APRENDIZ", attributes: attributes({ VIGOR: 4, INTELLECT: 3 }) },
    stats: { tasks_completed: 42, active_days: 18, longest_streak: 9, current_streak: 4, achievements: 5, days_since_start: 30 },
    journal: [
        { kind: "RANK", title: "Virou Aprendiz", at: new Date().toISOString() },
        { kind: "STREAK", title: "Sequência de 7 dias", at: new Date(Date.now() - 3 * 864e5).toISOString() },
        { kind: "CHARACTER", title: "Thor começou a jornada", at: new Date(Date.now() - 30 * 864e5).toISOString() }
    ],
    snapshots: [
        { month: "2026-11-01", appearance: CHARACTER().appearance, level: 2, rank: "NOVATO", attributes: attributes(), stats: { tasks_completed: 8, current_streak: 2 } },
        { month: "2026-12-01", appearance: CHARACTER().appearance, level: 6, rank: "APRENDIZ", attributes: attributes({ VIGOR: 4 }), stats: { tasks_completed: 40, current_streak: 4 } }
    ],
    year: { year: 2026, tasks_completed: 42, xp: 900, active_days: 18, levels_gained: 5, achievements: 5, top_attribute: "VIGOR", best_month: 12 }
});

function rpcHandlers(state) {
    const today = new Date().toISOString().slice(0, 10);
    return {
        dashboard: () => [{ user_id: 1, username: "ana", current_level: 3, current_xp: 120, current_level_xp: 100, next_level_xp: 300, xp_percent: 10, streak_count: 4, total_points: state.points, pending_tasks: state.tasks.filter((t) => t.status === "PENDING").length }],
        streak_summary: () => [{ current_streak: 4, longest_streak: 9, recent_days: [], available_shields: 1, max_shields: 3 }],
        consistency_calendar: () => [{ start_date: "2026-11-01", end_date: today, days: [] }],
        tasks: () => state.tasks,
        recurrent_tasks: () => [],
        achievements: () => state.achievements ?? [],
        set_title: (p) => {
            const look = { ...state.character.appearance };
            if (p.p_title) look.title = p.p_title; else delete look.title;
            state.character = { ...state.character, appearance: look };
            return [{ title: p.p_title }];
        },
        reward_locks: () => state.rewardLocks ?? [],
        set_reward_attribute: (p) => {
            state.rewardLocks = (state.rewardLocks ?? []).filter((l) => l.reward_id !== p.p_reward_id);
            if (p.p_attribute) state.rewardLocks.push({ reward_id: p.p_reward_id, required_attribute: p.p_attribute, required_attribute_level: p.p_level, current_level: 1 });
            return [{ reward_id: p.p_reward_id, required_attribute: p.p_attribute, required_attribute_level: p.p_level }];
        },
        rewards: () => state.rewards.map((r) => ({ ...r, user_points: state.points, has_enough_points: state.points >= r.points_cost, can_redeem: state.points >= r.points_cost })),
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
            const attribute = state.taskAttributes[task.task_id] ?? "DISCIPLINE";
            const focus = state.character?.focus?.includes(attribute) ?? false;
            return [{
                task_id: task.task_id, xp_awarded: 10, base_xp_reward: 10, points_awarded: 5, leveled_up: false, current_level: 3, achievements_unlocked: [], completed_at: new Date().toISOString(),
                attribute, attribute_xp_awarded: focus ? 11 : 10, focus_bonus: focus, attribute_xp: 30, attribute_level: 2, attribute_leveled_up: true,
                quick_task: state.quickTask ?? false, attribute_capped: false
            }];
        },
        redeem_reward: (p) => {
            const reward = state.rewards.find((r) => r.reward_id === p.p_reward_id);
            state.points -= reward.points_cost;
            reward.redemption_count++;
            return [{ reward_id: reward.reward_id, title: reward.title, points_spent: reward.points_cost, remaining_points: state.points, redemption_count: reward.redemption_count, purchased_at: new Date().toISOString(), achievements_unlocked: [] }];
        },
        character: () => (state.character ? [state.character] : []),
        create_character: (p) => {
            state.character = { ...CHARACTER(), name: p.p_name, appearance: p.p_appearance, focus: p.p_focus, attributes: attributes() };
            state.character.day_one = { attributes: attributes() };
            return [state.character];
        },
        update_character: (p) => {
            state.character = { ...state.character, name: p.p_name, appearance: p.p_appearance, focus: p.p_focus };
            return [state.character];
        },
        task_attributes: () => Object.entries(state.taskAttributes).map(([task_id, attribute]) => ({ task_id: Number(task_id), attribute })),
        recurrent_task_attributes: () => [],
        set_task_attribute: (p) => {
            state.taskAttributes[p.p_task_id] = p.p_attribute;
            return [{ task_id: p.p_task_id, attribute: p.p_attribute }];
        },
        today: () => [state.day],
        journey: () => [state.journey],
        team: () => (state.team ? [state.team] : []),
        challenges: () => state.challenges,
        armory: () => [state.armory],
        buy_item: (p) => {
            const it = state.armory.items.find((i) => i.key === p.p_item_key);
            state.armory.gold -= it.price;
            it.owned = true;
            return [{ item_key: it.key, gold: state.armory.gold }];
        },
        equip: (p) => {
            const gear = { ...state.armory.gear };
            if (p.p_item_key) gear[p.p_slot] = p.p_item_key; else delete gear[p.p_slot];
            state.armory.gear = gear;
            if (state.character) state.character.appearance = { ...state.character.appearance, gear };
            return [{ gear }];
        },
        rankings: (p) => {
            state.rankingCalls.push(`${p.p_board}:${p.p_scope}`);
            if (p.p_scope === "GLOBAL") return [
                { place: 1, name: "Kai", rank: "AVENTUREIRO", value: 900, is_me: false, total: 40 },
                { place: 2, name: "Mira", rank: "APRENDIZ", value: 850, is_me: false, total: 40 },
                { place: 12, name: "Thor", rank: "NOVATO", value: 120, is_me: true, total: 40 }
            ];
            return [
                { place: 1, name: "Thor", rank: "NOVATO", value: 310, is_me: true, total: 2 },
                { place: 2, name: "Bia", rank: "NOVATO", value: 150, is_me: false, total: 2 }
            ];
        },
        league: () => [state.league],
        join_league: () => { state.league = LEAGUE(); return [{ joined: true }]; },
        leave_league: () => { state.league = { joined: false, standings: [] }; return [{ joined: false }]; },
        challenge_friend: (p) => {
            state.challenges.unshift({ challenge_id: 50, opponent_id: p.p_user_id, opponent_name: "Bia", mine: true, stake: p.p_stake,
                                       status: "PENDING", ends_at: null, my_tasks: 0, their_tasks: 0, won: null });
            return [{ challenge_id: 50, status: "PENDING" }];
        },
        respond_challenge: (p) => {
            const c = state.challenges.find((x) => x.challenge_id === p.p_challenge_id);
            Object.assign(c, p.p_accept ? { status: "ACTIVE", ends_at: "2027-01-05T10:00:00" } : { status: "DECLINED" });
            state.challenges = state.challenges.filter((x) => x.status !== "DECLINED");
            return [{ challenge_id: c.challenge_id, status: c.status }];
        },
        friends: () => [state.friends],
        create_team: (p) => {
            state.team = { ...TEAM(), team_name: p.p_name, members: [TEAM().members[0]] };
            return [{ team_id: 1, team_name: p.p_name, invite_code: state.team.invite_code }];
        },
        join_team: (p) => (p.p_code.toUpperCase() === "K7QM2X" ? (state.team = TEAM(), [{ team_id: 1, team_name: "Guilda do Café" }]) : []),
        leave_team: () => { state.team = null; return [{ left_team: true }]; },
        cheer: (p) => {
            for (const list of [state.friends.friends, state.team?.members ?? []]) {
                const person = list.find((x) => x.user_id === p.p_user_id);
                if (person) person.cheered_today = true;
            }
            return [{ user_id: p.p_user_id, sent: true }];
        },
        request_friend: (p) => {
            state.friends.outgoing.push({ user_id: 99, username: p.p_username });
            return [{ user_id: 99, status: "PENDING" }];
        },
        respond_friend: (p) => {
            const req = state.friends.incoming.find((x) => x.user_id === p.p_user_id);
            state.friends.incoming = state.friends.incoming.filter((x) => x !== req);
            if (p.p_accept) state.friends.friends.push(PERSON(req.user_id, req.username, "Lia"));
            return [{ user_id: p.p_user_id, status: p.p_accept ? "ACCEPTED" : "DECLINED" }];
        },
        push_config: () => [state.push],
        set_reminders: (p) => {
            Object.assign(state.push, { enabled: p.p_enabled, reminder_hour: p.p_reminder_hour, night_warning: p.p_night_warning });
            return [{ enabled: p.p_enabled, reminder_hour: p.p_reminder_hour, night_warning: p.p_night_warning }];
        },
        set_daily_goal: (p) => {
            const xp = { LEVE: 10, REGULAR: 25, INTENSA: 50 }[p.p_goal];
            Object.assign(state.day, { goal: p.p_goal, goal_xp: xp, goal_met: state.day.goal_progress >= xp });
            return [{ goal: p.p_goal, goal_xp: xp }];
        },
        collect_expedition: () => {
            const got = state.day.expedition.gold_ready;
            state.day.gold += got;
            state.day.expedition = { ...state.day.expedition, gold_ready: 0, hours: 0 };
            return [{ gold_collected: got, gold: state.day.gold, hours: 5.5, multiplier: 1, reason: "Meta cumprida ontem" }];
        },
        swap_mission: (p) => {
            const m = state.day.missions.find((x) => x.slot === p.p_slot);
            Object.assign(m, { title: "Conclua 1 tarefa recorrente", kind: "RECURRENT", target: 1, progress: 0 });
            state.day.chest.swaps_left = 0;
            state.day.missions.forEach((x) => { x.swappable = false; });
            return [{ slot: p.p_slot, title: m.title, swaps_left: 0 }];
        },
        open_daily_chest: () => {
            state.day.gold += 45;
            state.day.chest = { available: false, opened: { chest_date: state.day.today, reward_type: "GOLD", amount: 45 } };
            state.day.chest.opened.item_name = state.chestItem ?? null;
            return [{ reward_type: "GOLD", amount: 45, gold: state.day.gold, available_shields: 1, item_name: state.chestItem ?? null }];
        },
        skill_tree: () => [state.skills],
        unlock_skill: (p) => {
            const node = state.skills.nodes.find((n) => n.key === p.p_node_key);
            node.unlocked = true;
            state.skills.points.spent += 1; state.skills.points.available -= 1;
            refreshCanUnlock(state.skills);
            return [{ node_key: node.key, available_points: state.skills.points.available }];
        },
        reset_skill_tree: () => {
            const fresh = SKILLS();
            fresh.gold = state.skills.gold - 300;
            state.skills = fresh;
            return [{ available_points: 3, gold: fresh.gold }];
        },
        streak_recovery: () => [state.recovery],
        recover_streak: () => {
            state.recovery = { ...state.recovery, available: false, gold: state.recovery.gold - state.recovery.cost };
            return [{ current_streak: 6, gold: state.recovery.gold }];
        },
        connector_keys: () => state.connectorKeys,
        create_connector_key: (p) => {
            const api_key = "dlu_" + "f".repeat(60) + String(state.nextId).padStart(4, "0");
            const key = { key_id: state.nextId++, label: p.p_label, key_hint: api_key.slice(-4), created_at: new Date().toISOString(), last_used_at: null, revoked_at: null };
            state.connectorKeys.unshift(key);
            return [{ ...key, api_key }];
        },
        revoke_connector_key: (p) => {
            const key = state.connectorKeys.find((k) => k.key_id === p.p_key_id);
            key.revoked_at = new Date().toISOString();
            return [{ key_id: key.key_id, revoked_at: key.revoked_at }];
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
export async function openApp(server, state, { viewport = { width: 1280, height: 860 }, token = VALID_TOKEN, login, serviceWorkers = "block" } = {}) {
    const browser = await chromium.launch();
    // O service worker fica bloqueado por padrão para não interferir na API simulada; o teste do PWA o liga.
    const page = await browser.newPage({ viewport, serviceWorkers });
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
        if (state.missing.has(name)) return json(404, { message: `RPC não simulada: ${name}` });
        const handler = handlers[name];
        return handler ? json(200, handler(body)) : json(404, { message: `RPC não simulada: ${name}` });
    });

    await page.goto(`${server.url}/index.html`);
    if (token) await page.evaluate((t) => localStorage.setItem("dlu_token", t), token);

    return { browser, page, errors, close: () => browser.close() };
}
