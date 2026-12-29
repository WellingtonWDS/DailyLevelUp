/**
 * ============================================================
 * Daily Level Up
 * Tela Jornada (versão 1.5): a história da evolução
 * ============================================================
 */

import { getJourney } from "../services/journey.service.js";
import { renderCharacter } from "../character/character.ui.js";
import { radarSvg, levelsOf } from "../character/character-card.ui.js";
import { RANKS } from "../character/parts.js";
import { ATTRIBUTES } from "../character/attributes.js";
import { escapeHtml, formatNumber } from "../shared/format.js";

const CARD = "rounded-2xl border border-game-edge bg-game-panel p-5";
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const KIND_ICON = { ACCOUNT: "🌱", CHARACTER: "🧙", LEVEL: "⬆️", RANK: "🎖️", ATTRIBUTE: "✨", STREAK: "🔥",
                    ACHIEVEMENT: "🏆", SKILL: "🌳", REWARD: "🎁", RECOVERY: "🩹", COMEBACK: "💥" };

let root = null;
let events = null;
let journey = null;
let monthIndex = 0;

const rankLabel = (rank) => (RANKS[rank] ?? RANKS.NOVATO).label;
const monthLabel = (iso) => { const [y, m] = iso.slice(0, 7).split("-"); return `${MONTHS[Number(m) - 1]} de ${y}`; };
const dateLabel = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const stat = (value, label) => `
    <div class="rounded-xl bg-game-raise px-3 py-2 text-center">
        <p class="text-xl font-extrabold text-white">${formatNumber(value ?? 0)}</p>
        <p class="text-[11px] text-gray-400">${label}</p>
    </div>`;

function portrait(label, who, attr) {
    return `
        <figure class="flex flex-col items-center gap-1 text-center">
            <canvas ${attr} class="h-32 w-32 [image-rendering:pixelated]" aria-hidden="true"></canvas>
            <figcaption class="text-xs text-gray-400">${label}</figcaption>
            <p class="text-sm font-semibold text-purple-200">${escapeHtml(rankLabel(who.rank))} · nível ${who.level ?? 1}</p>
        </figure>`;
}

function beforeAfterCard(j) {
    const s = j.stats;
    return `
        <article class="${CARD}" id="journey-before-after">
            <h2 class="font-semibold">Antes × hoje</h2>
            <p class="text-xs text-gray-400">${s.days_since_start ?? 0} dias de jornada</p>
            <div class="mt-4 flex flex-wrap items-center justify-center gap-4">
                ${portrait("Dia 1", j.day_one, 'data-portrait="dia1"')}
                <div class="order-last flex w-full justify-center sm:order-none sm:w-auto sm:flex-1">
                    ${radarSvg(levelsOf(j.now.attributes), levelsOf(j.day_one.attributes))}
                </div>
                ${portrait("Hoje", j.now, 'data-portrait="hoje"')}
            </div>
            <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" data-journey-stats>
                ${stat(s.tasks_completed, "tarefas concluídas")}
                ${stat(s.active_days, "dias com atividade")}
                ${stat(s.longest_streak, "maior sequência")}
                ${stat(s.achievements, "conquistas")}
            </div>
        </article>`;
}

function yearCard(y) {
    const top = ATTRIBUTES.find((a) => a.key === y.top_attribute);
    const lines = [
        [y.tasks_completed, "tarefas concluídas"], [y.xp, "XP ganho"], [y.active_days, "dias com atividade"],
        [y.levels_gained, "níveis subidos"], [y.achievements, "conquistas"]
    ];
    return `
        <article class="${CARD} border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 to-transparent" id="journey-year">
            <h2 class="font-semibold">✨ Seu ${y.year}</h2>
            ${y.tasks_completed ? `
                <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">${lines.map(([v, l]) => stat(v, l)).join("")}</div>
                <p class="mt-3 text-sm text-gray-300">
                    ${top ? `Atributo que mais cresceu: <b>${top.emoji} ${top.label}</b>.` : ""}
                    ${y.best_month ? ` Melhor mês: <b>${MONTHS[y.best_month - 1]}</b>.` : ""}
                </p>` : `<p class="mt-2 text-sm text-gray-400">Nenhuma tarefa concluída em ${y.year} ainda.</p>`}
        </article>`;
}

function monthCard(snapshots) {
    if (!snapshots.length) return "";
    const s = snapshots[monthIndex];
    return `
        <article class="${CARD}" id="journey-month">
            <div class="flex items-center justify-between gap-2">
                <button type="button" data-month="-1" ${monthIndex === 0 ? "disabled" : ""} aria-label="Mês anterior"
                        class="rounded-lg px-3 py-1 text-lg text-purple-300 hover:bg-game-raise disabled:opacity-30">‹</button>
                <h2 class="font-semibold">Retrato de <span data-month-label>${monthLabel(s.month)}</span></h2>
                <button type="button" data-month="1" ${monthIndex === snapshots.length - 1 ? "disabled" : ""} aria-label="Próximo mês"
                        class="rounded-lg px-3 py-1 text-lg text-purple-300 hover:bg-game-raise disabled:opacity-30">›</button>
            </div>
            <div class="mt-3 flex items-center gap-4">
                <canvas data-portrait="mes" class="h-24 w-24 flex-shrink-0 [image-rendering:pixelated]" aria-hidden="true"></canvas>
                <div class="text-sm">
                    <p class="font-semibold text-purple-200">${escapeHtml(rankLabel(s.rank))} · nível ${s.level}</p>
                    <p class="text-gray-400">${formatNumber(s.stats?.tasks_completed ?? 0)} tarefas até então · 🔥 ${s.stats?.current_streak ?? 0}</p>
                    <p class="mt-1 text-xs text-gray-500">${ATTRIBUTES.map((a, i) => `${a.emoji} ${levelsOf(s.attributes)[i]}`).join(" · ")}</p>
                </div>
            </div>
            <p class="mt-3 text-xs text-gray-500">Um retrato é guardado no primeiro acesso de cada mês.</p>
        </article>`;
}

function journalCard(journal) {
    return `
        <article class="${CARD}" id="journey-journal">
            <h2 class="font-semibold">📜 Diário do herói</h2>
            ${journal.length ? `
                <ol class="mt-3 space-y-3 border-l border-game-edge2 pl-4">
                    ${journal.map((e) => `
                        <li class="relative" data-journal-kind="${e.kind}">
                            <span class="absolute -left-[26px] flex h-5 w-5 items-center justify-center rounded-full bg-game-raise text-[11px]">${KIND_ICON[e.kind] ?? "•"}</span>
                            <p class="text-sm text-gray-100">${escapeHtml(e.title)}</p>
                            <p class="text-[11px] text-gray-500">${dateLabel(e.at)}</p>
                        </li>`).join("")}
                </ol>` : `<p class="mt-2 text-sm text-gray-400">Os marcos aparecem aqui conforme você evolui.</p>`}
        </article>`;
}

function paint() {
    const j = journey;
    const draw = (sel, appearance, rank) => {
        const canvas = root.querySelector(sel);
        if (canvas && appearance) renderCharacter(canvas, { appearance, rank, framing: "full", scale: 2, animate: false });
    };
    draw("[data-portrait=dia1]", j.day_one.appearance, j.day_one.rank);
    draw("[data-portrait=hoje]", j.now.appearance, j.now.rank);
    if (j.snapshots.length) draw("[data-portrait=mes]", j.snapshots[monthIndex].appearance, j.snapshots[monthIndex].rank);
}

function show() {
    const j = journey;
    root.innerHTML = `
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div class="space-y-5">
                ${j.day_one ? beforeAfterCard(j) : `<article class="${CARD}"><p class="text-sm text-gray-300">Crie seu personagem no Perfil para comparar o dia 1 com hoje.</p></article>`}
                ${yearCard(j.year)}
                ${monthCard(j.snapshots)}
            </div>
            <div>${journalCard(j.journal)}</div>
        </div>`;
    if (j.day_one) paint();
}

async function render() {
    root.innerHTML = `<p class="text-sm text-gray-400">Carregando sua jornada…</p>`;
    const r = await getJourney();
    if (r.success && !r.available) {
        root.innerHTML = `<article class="${CARD}"><p class="text-sm text-gray-300">A Jornada chega com a próxima atualização do servidor.</p></article>`;
        return;
    }
    if (!r.success || !r.data) {
        root.innerHTML = `<article class="${CARD}"><p class="text-sm text-red-300">Não foi possível carregar a jornada.</p>
            <button type="button" data-retry class="mt-3 rounded-lg bg-purple-600 px-4 py-2 text-sm">Tentar de novo</button></article>`;
        root.querySelector("[data-retry]").addEventListener("click", render);
        return;
    }
    journey = r.data;
    journey.snapshots ??= [];
    journey.journal ??= [];
    monthIndex = Math.max(0, journey.snapshots.length - 1);
    show();
}

export async function initJourneyPage(container) {
    root = container;
    events?.abort();
    events = new AbortController();
    root.addEventListener("click", (event) => {
        const step = event.target.closest("[data-month]");
        if (!step || !journey) return;
        monthIndex = Math.min(journey.snapshots.length - 1, Math.max(0, monthIndex + Number(step.dataset.month)));
        show();
    }, { signal: events.signal });
    await render();
}
