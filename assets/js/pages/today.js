/**
 * ============================================================
 * Daily Level Up
 * Tela "Hoje": página inicial do laço diário
 * ============================================================
 *
 * Personagem, meta do dia, expedição, missões com o baú e as tarefas de hoje.
 * Sem a migração 005 no banco, mostra o painel antigo (Estatísticas).
 */

import { getToday, setDailyGoal, openDailyChest, collectExpedition, getPoints, swapMission, GOALS } from "../services/today.service.js";
import { getSkillTree, getStreakRecovery, recoverStreak } from "../services/skills.service.js";
import { getTasks, completeTask } from "../services/tasks.service.js";
import { refreshCharacter } from "../character/character.controller.js";
import { renderCharacter } from "../character/character.ui.js";
import { RANKS } from "../character/parts.js";
import { attributeBadge } from "../ui/attribute.ui.js";
import { confirmAction } from "../ui/confirm.ui.js";
import { showCompletionFeedback } from "../ui/completion.ui.js";
import { celebrateGold, sfx, burst } from "../ui/juice.ui.js";
import { PROGRESS_EVENT } from "../ui/hud.ui.js";
import { showErrorToast, showSuccessToast } from "../ui/toast.ui.js";
import { escapeHtml, formatNumber, formatDateTime } from "../shared/format.js";
import { initDashboardPage } from "./dashboard.js";
import { getTeam } from "../services/social.service.js";
import { bossBlock, paintBosses } from "../ui/boss.ui.js";

const CARD = "rounded-2xl border border-game-edge bg-game-panel p-5";
const BUTTON = "rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold transition hover:bg-purple-500 disabled:opacity-50";

let root = null;
let events = null;

const bar = (value, max, color = "bg-purple-500") => {
    const percent = Math.min(100, Math.round((Number(value) / Math.max(1, Number(max))) * 100));
    return `
        <div class="h-2 overflow-hidden rounded-full bg-game-raise" role="progressbar"
             aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(value, max)}">
            <div class="h-full rounded-full ${color}" style="width:${percent}%"></div>
        </div>
    `;
};

// Efeito do marco de sequência no retrato (7, 30, 100 e 365 dias).
const AURAS = [[365, "ring-yellow-400"], [100, "ring-purple-400"], [30, "ring-sky-400"], [7, "ring-orange-400"]];

function heroCard(character, day, skills, points) {

    const aura = AURAS.find(([days]) => day.current_streak >= days)?.[1];

    const rank = RANKS[character?.rank] ?? RANKS.NOVATO;
    const who = character
        ? `<p class="text-lg font-bold">${escapeHtml(character.name)}</p>
           ${character.appearance?.title ? `<p class="text-xs text-yellow-200" data-hero-title>🏷️ ${escapeHtml(character.appearance.title)}</p>` : ""}
           <p class="text-sm text-purple-300">${rank.label} · nível ${character.current_level}</p>`
        : `<p class="text-lg font-bold">Seu dia</p>`;

    return `
        <article class="${CARD} flex items-center gap-4" id="today-hero">
            ${character ? `<canvas class="h-24 w-24 flex-shrink-0 rounded-xl [image-rendering:pixelated] ${aura ? `ring-2 ${aura}` : ""}" aria-hidden="true"></canvas>` : ""}
            <div class="min-w-0 flex-1">
                ${who}
                <div class="mt-2 flex flex-wrap gap-2 text-xs">
                    <span class="rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-orange-300">🔥 ${day.current_streak} ${day.current_streak === 1 ? "dia" : "dias"}</span>
                    <span class="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2 py-1 text-yellow-300" data-today-gold
                          title="Ouro: moeda do jogo (expedição, missões e baú). Não compra recompensas reais.">🪙 ${formatNumber(day.gold ?? 0)} de ouro</span>
                    ${points === null ? "" : `<a href="#rewards" class="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-sky-300 hover:bg-sky-500/20" data-today-points
                          title="Pontos: vêm só de tarefas concluídas e compram as recompensas da vida real.">⭐ ${formatNumber(points)} pontos</a>`}
                </div>
                <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    ${skills ? `<a href="#skills" class="text-purple-300 hover:underline" data-today-skills>
                        🌳 Árvore de habilidades${skills.points.available > 0 ? ` · ${skills.points.available} PH livres` : ""}</a>` : ""}
                    <a href="#journey" class="text-purple-300 hover:underline" data-today-journey>📜 Sua jornada</a>
                    <a href="#teams" class="text-purple-300 hover:underline" data-today-teams>👥 Time e amigos</a>
                    <a href="#armory" class="text-purple-300 hover:underline" data-today-armory>⚔️ Arsenal</a>
                </div>
            </div>
        </article>
    `;

}

// Volta por cima (migração 010): 3+ dias fora, hoje vale em dobro.
function comebackCard(day) {
    if (!day.comeback) return "";
    return `
        <article class="${CARD} border-orange-500/40 bg-gradient-to-r from-orange-500/15 to-transparent" id="today-comeback">
            <p class="font-bold text-orange-200">💥 Volta por cima!</p>
            <p class="mt-1 text-sm text-gray-300">${day.comeback.days_away} dias fora. Hoje o XP de atributo vale em dobro e as missões pagam o dobro de ouro.</p>
        </article>
    `;
}

function goalCard(day) {

    const options = GOALS.map((g) => `
        <button type="button" data-goal="${g.key}" aria-pressed="${g.key === day.goal}"
                class="rounded-lg border px-3 py-1.5 text-xs transition ${g.key === day.goal
                    ? "border-purple-500 bg-purple-500/10 text-purple-200"
                    : "border-game-edge2 text-gray-400 hover:border-purple-500/50"}"
                title="${g.xp} XP · ${g.hint}">
            ${g.label} · ${g.xp} XP
        </button>
    `).join("");

    return `
        <article class="${CARD}" id="today-goal">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">Meta do dia</h2>
                <span class="text-sm ${day.goal_met ? "text-green-400" : "text-gray-400"}">
                    ${day.goal_met ? "✅ Cumprida" : `${day.goal_progress} / ${day.goal_xp} XP`}
                </span>
            </div>
            <div class="mt-3">${bar(day.goal_progress, day.goal_xp, day.goal_met ? "bg-green-500" : "bg-purple-500")}</div>
            <p class="mt-2 text-xs text-gray-500">
                ${day.goal_met
                    ? "O dia já conta na sequência."
                    : "Cumpra a meta para o dia contar na sequência."}
            </p>
            <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Escolher a meta diária">${options}</div>
        </article>
    `;

}

function expeditionCard(e) {

    const ready = Number(e.gold_ready);
    const hours = Number(e.hours);
    const full = hours >= e.cap_hours;

    return `
        <article class="${CARD}" id="today-expedition">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">🗺️ Expedição</h2>
                <span class="text-xs text-gray-400">${formatNumber(e.gold_per_hour)} de ouro por hora</span>
            </div>
            <p class="mt-2 text-sm text-gray-300">
                ${full
                    ? "O personagem voltou com a bolsa cheia: 12 horas é o máximo."
                    : `Fora há ${hours < 1 ? "menos de 1 hora" : `${Math.floor(hours)} h`} de 12 h.`}
            </p>
            <div class="mt-3">${bar(hours, e.cap_hours, "bg-yellow-500")}</div>
            <p class="mt-2 text-xs text-gray-500">${escapeHtml(e.reason)} (×${String(e.multiplier).replace(".", ",")}).</p>
            <button type="button" data-collect class="${BUTTON} mt-3" ${ready < 1 ? "disabled" : ""}>
                ${ready < 1 ? "Ainda juntando ouro" : `Coletar ${formatNumber(ready)} de ouro`}
            </button>
        </article>
    `;

}

function recoveryCard(r) {

    if (!r?.available) return "";
    const enough = r.gold >= r.cost;

    return `
        <article class="${CARD} border-orange-500/30" id="today-recovery">
            <h2 class="font-semibold">🔥 Sua sequência de ${r.lost_streak} ${r.lost_streak === 1 ? "dia" : "dias"} quebrou ontem</h2>
            <p class="mt-2 text-sm text-gray-300">Dá para recuperar só hoje, uma vez por mês, por ${formatNumber(r.cost)} de ouro.</p>
            <button type="button" data-recover class="${BUTTON} mt-3" ${enough ? "" : "disabled"}>
                ${enough ? `Recuperar por 🪙 ${formatNumber(r.cost)}` : `Faltam ${formatNumber(r.cost - r.gold)} de ouro`}
            </button>
        </article>
    `;

}

function missionsCard(day) {

    const missions = (day.missions ?? []).map((m) => `
        <li data-mission="${m.slot}" class="${m.completed ? "opacity-70" : ""}">
            <div class="flex items-center justify-between gap-3 text-sm">
                <span>${m.completed ? "✅" : "⬜"} ${escapeHtml(m.title)}</span>
                <span class="flex flex-shrink-0 items-center gap-2">
                    ${m.swappable ? `<button type="button" data-swap="${m.slot}" class="rounded-md border border-game-edge2 px-2 py-0.5 text-[11px] text-gray-300 hover:bg-game-raise" aria-label="Trocar a missão ${escapeHtml(m.title)}">🔄 Trocar</button>` : ""}
                    <span class="text-xs text-yellow-300">🪙 ${m.gold}</span>
                </span>
            </div>
            <div class="mt-1.5">${bar(m.progress, m.target, m.completed ? "bg-green-500" : "bg-purple-500")}</div>
            <p class="mt-1 text-[11px] text-gray-500">${m.progress} / ${m.target}</p>
        </li>
    `).join("");

    const opened = day.chest?.opened;
    const chest = opened
        ? `<p class="text-sm text-gray-300">Baú aberto: ${opened.reward_type === "SHIELD" ? "🛡️ 1 escudo" : `🪙 ${opened.amount} de ouro`}${opened.item_name ? ` e ⚔️ ${escapeHtml(opened.item_name)}` : ""}.</p>`
        : day.chest?.available
            ? `<button type="button" data-chest class="${BUTTON} w-full">🎁 Abrir o baú do dia</button>`
            : `<p class="text-xs text-gray-500">🎁 Cumpra as 3 missões para abrir o baú do dia.</p>`;

    return `
        <article class="${CARD}" id="today-missions">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">Missões de hoje</h2>
                <span class="text-xs text-gray-500">pagam ouro · renovam à meia-noite${day.chest?.swaps_left ? ` · 🔄 ${day.chest.swaps_left} ${day.chest.swaps_left === 1 ? "troca" : "trocas"}` : ""}</span>
            </div>
            <ul class="mt-4 space-y-4">${missions}</ul>
            <div class="mt-4 border-t border-game-edge pt-4">${chest}</div>
        </article>
    `;

}

function tasksCard(tasks, today) {

    const list = tasks
        .filter((t) => t.status === "PENDING" && (t.is_overdue || String(t.due_date).slice(0, 10) <= today))
        .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));

    const items = list.map((t) => `
        <li class="flex items-center justify-between gap-3 rounded-xl border border-game-edge px-3 py-2" data-today-task="${t.task_id}">
            <span class="min-w-0">
                <span class="block truncate text-sm text-gray-200">${escapeHtml(t.title)}</span>
                <span class="mt-1 flex flex-wrap items-center gap-2 text-[11px] ${t.is_overdue ? "text-red-300" : "text-gray-500"}">
                    ${t.is_overdue ? "Atrasada · " : ""}${formatDateTime(t.due_date)} · +${t.xp_reward} XP
                    ${attributeBadge(t.attribute)}
                </span>
            </span>
            <button type="button" data-complete="${t.task_id}"
                    class="flex-shrink-0 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-1.5 text-xs text-green-300 transition hover:bg-green-500/20">
                Concluir
            </button>
        </li>
    `).join("");

    return `
        <article class="${CARD}" id="today-tasks">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">Tarefas de hoje</h2>
                <a href="#tasks" class="text-xs text-purple-300 hover:underline">Todas as tarefas</a>
            </div>
            <ul class="mt-4 space-y-2">
                ${items || `<li class="text-sm text-gray-500">Nada vence hoje. <a href="#tasks" class="text-purple-300 hover:underline">Crie uma tarefa</a> para cumprir a meta.</li>`}
            </ul>
        </article>
    `;

}

async function render() {

    if (!root?.isConnected) return;

    const [day, tasks, character, skills, recovery, points, team] = await Promise.all([
        getToday(), getTasks(), refreshCharacter(),
        getSkillTree().catch(() => null), getStreakRecovery().catch(() => null), // sem a 006, somem
        getPoints().catch(() => null), getTeam().catch(() => null)                // sem a 011, some
    ]);

    if (day.success && !day.available) {
        await initDashboardPage(root);
        return;
    }

    if (!day.success || !day.data) {
        root.innerHTML = `
            <div class="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
                ${escapeHtml(day.data?.message || "Não foi possível carregar o seu dia.")}
                <button type="button" data-retry class="ml-2 underline">Tentar de novo</button>
            </div>
        `;
        root.querySelector("[data-retry]").addEventListener("click", render);
        return;
    }

    const d = day.data;

    root.innerHTML = `
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div class="space-y-5">
                ${recoveryCard(recovery?.data)}
                ${comebackCard(d)}
                ${heroCard(character, d, skills?.data, points)}
                ${goalCard(d)}
                ${tasksCard(tasks.success ? tasks.data : [], d.today)}
            </div>
            <div class="space-y-5">
                ${missionsCard(d)}
                ${team?.data ? `<a href="#teams" class="${CARD} block hover:border-purple-500/50" id="today-boss">
                    <p class="mb-3 text-xs uppercase tracking-wide text-gray-400">Chefão do ${escapeHtml(team.data.team_name)}</p>
                    ${bossBlock(team.data.week, { scale: 1 })}
                </a>` : ""}
                ${expeditionCard(d.expedition)}
                <a href="#dashboard" class="block text-center text-sm text-purple-300 hover:underline">Ver estatísticas</a>
            </div>
        </div>
    `;

    paintBosses(root);
    const canvas = root.querySelector("#today-hero canvas");
    if (canvas) renderCharacter(canvas, { appearance: character.appearance, framing: "bust", scale: 2 });

}

async function act(button, action) {
    if (button) button.disabled = true;
    try {
        await action();
    } catch (error) {
        console.error("Erro na tela Hoje:", error);
        showErrorToast("Ocorreu um erro inesperado. Tente de novo.");
    } finally {
        await render();
    }
}

function bindEvents() {

    // A área da página é a mesma em todas as telas: tira o ouvinte da visita anterior.
    events?.abort();
    events = new AbortController();

    root.addEventListener("click", (event) => {

        const goal = event.target.closest("[data-goal]");
        if (goal) {
            act(null, async () => {
                const r = await setDailyGoal(goal.dataset.goal);
                if (!r.success) showErrorToast(r.data?.message || "Não foi possível mudar a meta.");
                else window.dispatchEvent(new Event(PROGRESS_EVENT));
            });
            return;
        }

        const recover = event.target.closest("[data-recover]");
        if (recover) {
            act(recover, async () => {
                const r = await recoverStreak();
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível recuperar a sequência.");
                showSuccessToast(`Sua sequência voltou: ${r.data.current_streak} dias.`, "Sequência recuperada");
                burst(["#fb923c", "#facc15", "#ef4444"], 50);
                sfx("level");
                window.dispatchEvent(new Event(PROGRESS_EVENT));
            });
            return;
        }

        const collect = event.target.closest("[data-collect]");
        if (collect) {
            act(collect, async () => {
                const r = await collectExpedition();
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível coletar.");
                showSuccessToast(`O personagem voltou com ${r.data.gold_collected} de ouro.`, "Expedição");
                celebrateGold(r.data.gold_collected);
                window.dispatchEvent(new Event(PROGRESS_EVENT));
            });
            return;
        }

        const swap = event.target.closest("[data-swap]");
        if (swap) {
            act(swap, async () => {
                const r = await swapMission(Number(swap.dataset.swap));
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível trocar a missão.");
                showSuccessToast(`Nova missão: ${r.data.title}.`, "Missão trocada");
            });
            return;
        }

        const chest = event.target.closest("[data-chest]");
        if (chest) {
            act(chest, async () => {
                const r = await openDailyChest();
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível abrir o baú.");
                showSuccessToast(r.data.reward_type === "SHIELD"
                    ? "Você ganhou 1 escudo de sequência."
                    : `Você ganhou ${r.data.amount} de ouro.`, "Baú do dia");
                if (r.data.reward_type === "SHIELD") { burst(["#38bdf8", "#facc15", "#ffffff"], 60); sfx("chest"); }
                else celebrateGold(r.data.amount, true);
                if (r.data.item_name) showSuccessToast(`Saiu do baú: ${r.data.item_name}. Veja no Arsenal.`, "Item novo");
                window.dispatchEvent(new Event(PROGRESS_EVENT));
            });
            return;
        }

        const complete = event.target.closest("[data-complete]");
        if (complete) {
            const title = complete.closest("li")?.querySelector("span span")?.textContent ?? "";
            act(complete, async () => {
                const confirmed = await confirmAction({
                    title: "Concluir tarefa", message: `Deseja concluir a tarefa "${title}"?`,
                    confirmText: "Concluir", icon: "check", variant: "success"
                });
                if (!confirmed) return;
                const r = await completeTask(Number(complete.dataset.complete));
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível concluir a tarefa.");
                await showCompletionFeedback(r.data);
            });
        }

    }, { signal: events.signal });

}

export async function initTodayPage(container) {

    root = container;
    root.innerHTML = `<div class="flex min-h-48 items-center justify-center text-sm text-gray-500">Carregando o seu dia...</div>`;
    bindEvents();
    await render();

}

