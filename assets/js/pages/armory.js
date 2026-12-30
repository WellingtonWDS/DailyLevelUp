/**
 * ============================================================
 * Daily Level Up
 * Tela Arsenal: escolher um item mostra o personagem com ele antes de comprar ou equipar
 * ============================================================
 */

import { getArmory, buyItem, equipItem } from "../services/armory.service.js";
import { getCurrentCharacter, refreshCharacter } from "../character/character.controller.js";
import { renderCharacter } from "../character/character.ui.js";
import { RANKS } from "../character/parts.js";
import { getAttribute } from "../character/attributes.js";
import { PROGRESS_EVENT } from "../ui/hud.ui.js";
import { showErrorToast, showSuccessToast } from "../ui/toast.ui.js";
import { escapeHtml, formatNumber } from "../shared/format.js";

const CARD = "rounded-2xl border border-game-edge bg-game-panel p-5";
const BUTTON = "rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";

export const SLOT_LABELS = { elmo: "Elmo", peitoral: "Peitoral", capa: "Capa", arma: "Arma", escudo: "Escudo", aura: "Aura" };
const RARITY = {
    COMUM: { label: "Comum", color: "text-gray-300", edge: "border-game-edge2" },
    RARO: { label: "Raro", color: "text-sky-300", edge: "border-sky-500/50" },
    EPICO: { label: "Épico", color: "text-purple-300", edge: "border-purple-500/60" },
    LENDARIO: { label: "Lendário", color: "text-yellow-300", edge: "border-yellow-400/70" }
};
const GOLD_EFFECT = { CHEST_GOLD: "ouro do baú", MISSION_GOLD: "ouro das missões", EXPEDITION_GOLD: "ouro da expedição" };

export function effectText(item) {
    if (!item.effect || !item.effect_value) return "Só visual";
    const what = item.effect.startsWith("ATTR_XP_") ? `XP de ${getAttribute(item.effect.slice(8)).label}` : GOLD_EFFECT[item.effect] ?? item.effect;
    return `+${item.effect_value}% ${what}`;
}

function howToGet(item) {
    if (item.source === "SHOP") return `🪙 ${formatNumber(item.price)} na loja`;
    if (item.source === "RANK") return `Libera na patente ${RANKS[item.req_rank]?.label ?? item.req_rank}`;
    if (item.source === "ATTRIBUTE") return `Libera com ${getAttribute(item.req_attribute).label} ${item.req_level}`;
    if (item.source === "CHEST") return "Chance no baú do dia";
    if (item.source === "ACHIEVEMENT") return "Prêmio de conquista";
    return `Derrote o ${item.boss_name} com o time`;
}

let root = null;
let events = null;
let state = null;     // resposta de api.armory
let slot = "elmo";    // aba aberta
let preview = null;   // item escolhido para ver no personagem

const lookWith = (gear) => ({ ...(getCurrentCharacter()?.appearance ?? {}), gear });

function itemCard(item) {
    const r = RARITY[item.rarity];
    const equipped = state.gear[item.slot] === item.key;
    return `
        <button type="button" data-item="${item.key}" aria-pressed="${preview === item.key}"
                class="relative flex flex-col items-center rounded-xl border-2 ${preview === item.key ? "border-purple-400 bg-purple-500/15" : `${r.edge} bg-game-raise`} p-2 text-center ${item.owned ? "" : "opacity-80"}">
            ${item.new ? `<span class="absolute right-1 top-1 rounded bg-yellow-400 px-1 text-[10px] font-bold text-black">Novo!</span>` : ""}
            <canvas data-look-item="${item.key}" width="80" height="80" class="h-20 w-20 [image-rendering:pixelated]" aria-hidden="true"></canvas>
            <span class="mt-1 text-xs font-semibold">${escapeHtml(item.name)}</span>
            <span class="text-[11px] ${r.color}">${r.label}</span>
            <span class="text-[11px] text-gray-400">${equipped ? "✅ Equipado" : item.owned ? "Na mochila" : howToGet(item)}</span>
        </button>`;
}

function actionFor(item) {
    if (!item) return `<p class="text-sm text-gray-400">Escolha um item para ver no personagem.</p>`;
    const equipped = state.gear[item.slot] === item.key;
    const button = equipped ? `<button type="button" data-unequip="${item.slot}" class="${BUTTON} bg-game-raise">Tirar</button>`
        : item.owned ? `<button type="button" data-equip="${item.key}" class="${BUTTON}">Equipar</button>`
        : item.source === "SHOP" ? `<button type="button" data-buy="${item.key}" class="${BUTTON}" ${state.gold < item.price ? "disabled" : ""}>Comprar por 🪙 ${formatNumber(item.price)}</button>`
        : `<p class="text-sm text-gray-300">🔒 ${howToGet(item)}</p>`;
    return `
        <p class="font-semibold">${escapeHtml(item.name)} <span class="text-xs ${RARITY[item.rarity].color}">${RARITY[item.rarity].label}</span></p>
        <p class="text-sm text-purple-200" data-effect>${effectText(item)}</p>
        <div class="mt-3">${button}</div>
        ${!item.owned && item.source === "SHOP" && state.gold < item.price ? `<p class="mt-1 text-xs text-gray-500">Faltam 🪙 ${formatNumber(item.price - state.gold)}.</p>` : ""}`;
}

function draw() {
    const items = state.items.filter((i) => i.slot === slot);
    const chosen = state.items.find((i) => i.key === preview);
    const gear = chosen ? { ...state.gear, [chosen.slot]: chosen.key } : state.gear;

    root.innerHTML = `
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-[320px_1fr]">
            <article class="${CARD} lg:sticky lg:top-4 lg:self-start">
                <div class="flex items-center justify-between">
                    <h2 class="font-semibold">⚔️ Seu herói</h2>
                    <span class="text-sm text-yellow-300" data-gold>🪙 ${formatNumber(state.gold)}</span>
                </div>
                <div class="mt-3 flex justify-center">
                    <canvas data-hero width="240" height="240" class="w-40 sm:w-60 [image-rendering:pixelated]" role="img" aria-label="Prévia do personagem"></canvas>
                </div>
                <div class="mt-3 rounded-xl bg-game-raise p-3" data-action>${actionFor(chosen)}</div>
                <ul class="mt-4 space-y-1 text-xs text-gray-400">
                    ${Object.entries(SLOT_LABELS).map(([s, label]) => {
                        const it = state.items.find((i) => i.key === state.gear[s]);
                        return `<li class="flex justify-between gap-2"><span>${label}</span><span class="text-gray-200">${it ? escapeHtml(it.name) : "—"}</span></li>`;
                    }).join("")}
                </ul>
                <p class="mt-3 text-[11px] text-gray-500">Bônus de itens iguais somam até +10% por efeito.</p>
            </article>
            <article class="${CARD}">
                <div class="flex flex-wrap gap-1" role="tablist">
                    ${Object.entries(SLOT_LABELS).map(([s, label]) => {
                        const fresh = state.items.some((i) => i.slot === s && i.new);
                        return `<button type="button" role="tab" data-slot="${s}" aria-selected="${s === slot}"
                            class="rounded-lg px-3 py-1.5 text-sm ${s === slot ? "bg-purple-600 text-white" : "border border-game-edge2 text-gray-300"}">${label}${fresh ? " •" : ""}</button>`;
                    }).join("")}
                </div>
                <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">${items.map(itemCard).join("")}</div>
            </article>
        </div>`;

    renderCharacter(root.querySelector("[data-hero]"), { appearance: lookWith(gear), rank: getCurrentCharacter()?.rank, scale: 3 });
    root.querySelectorAll("canvas[data-look-item]").forEach((c) => {
        const it = state.items.find((i) => i.key === c.dataset.lookItem);
        renderCharacter(c, { appearance: lookWith({ [it.slot]: it.key }), framing: "full", scale: 1, animate: false });
    });
}

async function load() {
    const r = await getArmory();
    if (!root?.isConnected) return;
    if (r.success && !r.available) {
        root.innerHTML = `<article class="${CARD}"><p class="text-sm text-gray-300">O arsenal chega com a próxima atualização do servidor.</p></article>`;
        return;
    }
    if (!r.success || !r.data) {
        root.innerHTML = `<article class="${CARD}"><p class="text-sm text-red-300">Não foi possível carregar o arsenal.</p>
            <button type="button" data-retry class="mt-3 ${BUTTON}">Tentar de novo</button></article>`;
        return;
    }
    state = r.data;
    draw();
}

async function act(button, action, success) {
    button.disabled = true;
    const r = await action();
    if (!r.success) {
        showErrorToast(r.data?.message || "Não foi possível concluir.");
        button.disabled = false;
        return;
    }
    showSuccessToast(success);
    await refreshCharacter();
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
    await load();
}

export async function initArmoryPage(container) {
    root = container;
    preview = null;
    if (!getCurrentCharacter()) await refreshCharacter();
    events?.abort();
    events = new AbortController();

    root.addEventListener("click", (event) => {
        const el = event.target.closest("button");
        if (!el) return;
        const d = el.dataset;
        if ("retry" in d) return load();
        if (d.slot) { slot = d.slot; preview = null; return draw(); }
        if (d.item) {
            preview = preview === d.item ? null : d.item;
            draw();
            // No celular a prévia fica acima da lista: leva a pessoa até ela.
            if (preview && !globalThis.matchMedia?.("(min-width: 1024px)").matches) root.querySelector("[data-hero]")?.scrollIntoView({ block: "center" });
            return;
        }
        const item = state.items.find((i) => i.key === (d.buy ?? d.equip));
        if (d.buy) return act(el, () => buyItem(d.buy), `${item.name} é seu. Toque em Equipar para usar.`);
        if (d.equip) return act(el, () => equipItem(item.slot, item.key), `${item.name} equipado.`);
        if (d.unequip) return act(el, () => equipItem(d.unequip, null), "Item guardado na mochila.");
    }, { signal: events.signal });

    root.innerHTML = `<article class="${CARD}"><p class="text-sm text-gray-400">Abrindo o arsenal…</p></article>`;
    await load();
}
