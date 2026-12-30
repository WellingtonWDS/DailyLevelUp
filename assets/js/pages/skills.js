/**
 * ============================================================
 * Daily Level Up
 * Tela "Habilidades": árvore desenhada (versão 1.3)
 * ============================================================
 *
 * O personagem no centro e os 5 ramos saindo em estrela, 12 nós cada. Cada ramo começa num nó
 * marcante, passa por um pequeno e se divide em 2 caminhos. As ligações acendem na cor do
 * atributo. Passar o mouse num nó mostra a descrição; clicar escolhe o nó no painel, que tem o
 * botão de desbloquear. Dá para dar zoom (roda do mouse, pinça ou botões) e arrastar.
 */

import { getSkillTree, unlockSkill, resetSkillTree } from "../services/skills.service.js";
import { ATTRIBUTES } from "../character/attributes.js";
import { refreshCharacter } from "../character/character.controller.js";
import { renderCharacter } from "../character/character.ui.js";
import { confirmAction } from "../ui/confirm.ui.js";
import { showErrorToast, showSuccessToast } from "../ui/toast.ui.js";
import { escapeHtml, formatNumber } from "../shared/format.js";
import { burst, sfx } from "../ui/juice.ui.js";

const CARD = "rounded-2xl border border-game-edge bg-game-panel p-5";
const ROMAN = ["", "I", "II", "III", "IV", "V"];
const BASE_VIEW = { x: -720, y: -700, w: 1440, h: 1400 };
const MIN_W = BASE_VIEW.w / 4;  // zoom máximo: 4×

const EFFECT_LABEL = {
    ALL_ATTR_XP: "XP em todos os atributos", FIRST_TASK_XP: "XP de atributo na 1ª tarefa do dia",
    EXPEDITION_GOLD: "ouro da expedição", EXPEDITION_HOURS: "horas a mais no teto da expedição",
    RECOVERY_DISCOUNT: "desconto para recuperar a sequência", MISSION_GOLD: "ouro das missões",
    CHEST_GOLD: "ouro do baú", BOSS_DAMAGE: "dano no chefão do time"
};

let root = null;
let events = null;
let tree = null;
let selected = null;
let portrait = null; // retrato do personagem já desenhado, como imagem, para o centro da árvore
let view = { ...BASE_VIEW };

// Posição: a profundidade afasta do centro; os caminhos A e B abrem para os lados do ramo.
const SPREAD = [0, 0, 0, 9, 12, 13, 13, 13];
function pos(i, n) {
    const radius = 95 + n.tier * 70;
    const side = n.path === "A" ? -1 : n.path === "B" ? 1 : 0;
    const angle = (-90 + i * 72 + side * SPREAD[n.tier]) * Math.PI / 180;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

// Estrelas de fundo sempre no mesmo lugar (sem Math.random, para não piscar a cada render).
const STARS = Array.from({ length: 110 }, (_, k) => [((k * 137) % 1400) - 700, ((k * 251) % 1400) - 700, (k % 3) * 0.6 + 0.7]);

function stateOf(n) {
    if (n.unlocked) return "unlocked";
    if (n.coming_soon) return "soon";
    return n.can_unlock ? "available" : "locked";
}

const notableNumber = (n) => Number(n.key.split("_").pop());

function treeSvg(nodes) {

    const links = [];
    const dots = [];
    const labels = [];

    ATTRIBUTES.forEach((a, i) => {
        const branch = nodes.filter((n) => n.attribute === a.key);
        const at = Object.fromEntries(branch.map((n) => [n.key, pos(i, n)]));

        branch.forEach((n) => {
            const [x1, y1] = n.parent ? at[n.parent] : [0, 0];
            const [x2, y2] = at[n.key];
            const lit = n.unlocked;
            links.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${lit ? a.color : "#3A3A3A"}"
                stroke-width="${lit ? 6 : 3}" ${lit ? `filter="url(#glow)"` : `stroke-dasharray="${n.coming_soon ? "2 8" : "10 8"}"`}
                stroke-linecap="round" />`);

            const state = stateOf(n);
            const r = n.notable ? 26 : 13;
            const dim = state === "locked" || state === "soon";
            dots.push(`
                <g data-node="${n.key}" data-state="${state}" role="button" tabindex="0" class="cursor-pointer outline-none"
                   aria-label="${escapeHtml(`${a.label}: ${n.title}`)}" aria-pressed="${selected === n.key}"
                   transform="translate(${x2} ${y2})">
                    ${state === "available" ? `<circle r="${r + 8}" fill="none" stroke="${a.color}" stroke-width="2" class="motion-safe:animate-pulse" />` : ""}
                    ${selected === n.key ? `<circle r="${r + 5}" fill="none" stroke="#fff" stroke-width="2" />` : ""}
                    <circle r="${r}" fill="${state === "unlocked" ? a.color : "#1A1A1A"}"
                            stroke="${dim ? "#444" : a.color}" stroke-width="${n.notable ? 3 : 2}"
                            ${state === "unlocked" ? `filter="url(#glow)"` : ""} ${state === "soon" ? `stroke-dasharray="4 5"` : ""} />
                    ${n.notable
                        ? `<text text-anchor="middle" dy="7" font-size="20" opacity="${dim ? 0.35 : 1}">${state === "soon" ? "🔒" : a.emoji}</text>
                           <text text-anchor="middle" y="${r + 17}" font-size="13" font-weight="700" fill="${state === "unlocked" ? a.color : "#888"}">${ROMAN[notableNumber(n)]}</text>`
                        : ""}
                </g>
            `);
        });

        const angle = (-90 + i * 72) * Math.PI / 180;
        const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
        const anchor = cx > 0.3 ? "start" : cx < -0.3 ? "end" : "middle";
        labels.push(`<text data-branch="${a.key}" x="${cx * 600}" y="${cy * 600 + (cy < -0.9 ? -10 : cy > 0.3 ? 30 : 6)}" text-anchor="${anchor}"
            font-size="22" font-weight="700" fill="${a.color}">${a.emoji} ${a.label}</text>`);
    });

    return `
        <svg viewBox="${view.x} ${view.y} ${view.w} ${view.h}" class="block w-full touch-none select-none" role="group"
             aria-label="Árvore de habilidades" data-tree>
            <defs>
                <!-- Área fixa: em % do tamanho, uma linha reta vertical (largura 0) sumia, como a do Vigor. -->
                <filter id="glow" filterUnits="userSpaceOnUse" x="-800" y="-800" width="1600" height="1600">
                    <feGaussianBlur stdDeviation="6" result="b" />
                    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <radialGradient id="core"><stop offset="0" stop-color="#7c3aed" stop-opacity=".45" /><stop offset="1" stop-color="#7c3aed" stop-opacity="0" /></radialGradient>
            </defs>
            ${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".22" />`).join("")}
            ${[165, 305, 445, 585].map((r) => `<circle r="${r}" fill="none" stroke="#262626" stroke-width="1" />`).join("")}
            <circle r="120" fill="url(#core)" />
            ${links.join("")}
            <circle r="58" fill="#161616" stroke="#7c3aed" stroke-width="3" />
            ${portrait ? `<image href="${portrait}" x="-44" y="-44" width="88" height="88" style="image-rendering:pixelated" aria-hidden="true" data-tree-character />` : ""}
            ${dots.join("")}
            ${labels.join("")}
        </svg>
    `;

}

function requirement(n, nodes) {
    const a = ATTRIBUTES.find((x) => x.key === n.attribute);
    if (n.unlocked) return "✅ Desbloqueado";
    if (n.coming_soon) return `🔒 ${n.coming_soon}`;
    if (n.can_unlock) return "Pronto para desbloquear · 1 PH";
    if (n.attribute_level < n.min_attribute_level) return `🔒 Precisa de ${a.label} no nível ${n.min_attribute_level} (está no ${n.attribute_level})`;
    if (n.parent && !nodes.find((x) => x.key === n.parent)?.unlocked) return "🔒 Desbloqueie antes o nó ligado a este";
    return "🔒 Sem PH livres";
}

function tooltip(n, nodes) {
    const a = ATTRIBUTES.find((x) => x.key === n.attribute);
    return `
        <p class="text-[11px] font-semibold uppercase tracking-wide" style="color:${a.color}">
            ${a.emoji} ${a.label} · ${n.notable ? `marcante ${ROMAN[notableNumber(n)]}` : "nó pequeno"}
        </p>
        <p class="mt-1 text-sm font-semibold text-gray-100">${escapeHtml(n.title)}</p>
        <p class="mt-1 text-xs text-gray-400">Exige ${a.label} no nível ${n.min_attribute_level}</p>
        <p class="mt-1 text-xs text-gray-300">${escapeHtml(requirement(n, nodes))}</p>
    `;
}

function sidePanel() {

    const { nodes, bonuses } = tree;
    const n = nodes.find((x) => x.key === selected);
    const a = n && ATTRIBUTES.find((x) => x.key === n.attribute);

    const chosen = !n
        ? `<p class="text-sm text-gray-400">Clique num nó para escolhê-lo.</p>`
        : `
            <p class="text-xs font-semibold uppercase tracking-wide" style="color:${a.color}">${a.emoji} ${a.label}</p>
            <p class="mt-1 text-sm text-gray-200" data-selected-title>${escapeHtml(n.title)}</p>
            <div class="mt-3">
                ${stateOf(n) === "available"
                    ? `<button type="button" data-unlock="${n.key}" class="w-full rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold transition hover:bg-purple-500">Desbloquear · 1 PH</button>`
                    : `<p class="text-xs text-gray-400">${escapeHtml(requirement(n, nodes))}</p>`}
            </div>
        `;

    const sums = (bonuses ?? []).map((b) => {
        const attr = b.effect.startsWith("ATTR_XP_") && ATTRIBUTES.find((x) => `ATTR_XP_${x.key}` === b.effect);
        const label = attr ? `XP de ${attr.label}` : EFFECT_LABEL[b.effect] ?? b.effect;
        const unit = b.effect === "EXPEDITION_HOURS" ? " h" : "%";
        return `<li class="flex justify-between gap-2"><span>${label}</span><span class="whitespace-nowrap text-gray-200">+${Number(b.value)}${unit}
            <span class="text-gray-600">/ ${Number(b.cap)}${unit}</span></span></li>`;
    }).join("");

    return `
        <h2 class="text-xs font-semibold uppercase tracking-wide text-gray-500">Nó escolhido</h2>
        <div class="mt-2">${chosen}</div>
        <h2 class="mt-5 text-xs font-semibold uppercase tracking-wide text-gray-500">Seus bônus</h2>
        <ul class="mt-2 space-y-1 text-xs text-gray-400" data-bonuses>
            ${sums || `<li>Nenhum ainda.</li>`}
        </ul>
        <p class="mt-5 text-[11px] text-gray-500">
            Brilhando: desbloqueado · pulsando: dá para desbloquear agora · tracejado: ainda não alcançado.
            Cada tipo de bônus tem um teto.
        </p>
    `;

}

async function render() {

    if (!root?.isConnected) return;

    const [response, character] = await Promise.all([getSkillTree(), refreshCharacter().catch(() => null)]);
    if (character && !portrait) {
        const canvas = document.createElement("canvas");
        renderCharacter(canvas, { appearance: character.appearance, framing: "bust", scale: 4, animate: false });
        portrait = canvas.toDataURL();
    }

    if (response.success && !response.available) {
        root.innerHTML = `<p class="text-sm text-gray-400">A árvore de habilidades chega quando o banco receber a atualização 1.3.</p>`;
        return;
    }

    if (!response.success || !response.data) {
        root.innerHTML = `
            <div class="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
                ${escapeHtml(response.data?.message || "Não foi possível carregar a árvore.")}
                <button type="button" data-retry class="ml-2 underline">Tentar de novo</button>
            </div>
        `;
        return;
    }

    tree = response.data;
    selected ??= tree.nodes.find((n) => n.can_unlock)?.key ?? null;
    paint();

}

function paint() {

    const { points, nodes, milestones, reset_cost: resetCost, gold } = tree;

    root.innerHTML = `
        <div class="space-y-5">
            <article class="${CARD}" id="skills-points">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p class="text-2xl font-bold">${points.available} <span class="text-base font-normal text-gray-400">PH livres</span></p>
                        <p class="text-xs text-gray-500">
                            ${points.earned} ganhos: ${points.from_level} pelo nível geral, ${points.from_attributes} pelos atributos,
                            ${points.from_milestones} pelos marcos de sequência
                            e ${points.from_achievements ?? 0} pelas conquistas épicas e lendárias · ${points.spent} de ${nodes.length} nós
                        </p>
                    </div>
                    <button type="button" data-reset class="rounded-lg border border-game-edge2 px-3 py-1.5 text-xs text-gray-300 transition hover:border-purple-500/50 disabled:opacity-50"
                            ${points.spent === 0 ? "disabled" : ""}>
                        Refazer a árvore · 🪙 ${formatNumber(resetCost)}
                    </button>
                </div>
                <div class="mt-4 flex flex-wrap gap-2 text-xs" aria-label="Marcos de sequência">
                    ${milestones.map((m) => `
                        <span class="rounded-full border px-2 py-1 ${m.reached
                            ? "border-orange-500/30 bg-orange-500/10 text-orange-300"
                            : "border-game-edge2 text-gray-500"}">🔥 ${m.days} dias ${m.reached ? "· +1 PH" : ""}</span>
                    `).join("")}
                </div>
                <p class="mt-3 text-xs text-gray-500">Você tem 🪙 ${formatNumber(gold ?? 0)} de ouro. Os bônus valem para o XP dos atributos; o nível geral continua só pelas tarefas.</p>
            </article>

            <div class="grid gap-5 lg:grid-cols-[1fr_280px]">
                <article class="${CARD} relative overflow-hidden bg-[radial-gradient(circle_at_center,#1f1630_0%,#141414_70%)] p-0" id="skills-tree">
                    ${treeSvg(nodes)}
                    <div class="absolute right-3 top-3 flex flex-col gap-1" aria-label="Zoom da árvore">
                        <button type="button" data-zoom="in" aria-label="Aproximar" class="h-8 w-8 rounded-lg border border-game-edge2 bg-game-panel/90 text-lg leading-none hover:border-purple-500/50">+</button>
                        <button type="button" data-zoom="out" aria-label="Afastar" class="h-8 w-8 rounded-lg border border-game-edge2 bg-game-panel/90 text-lg leading-none hover:border-purple-500/50">−</button>
                        <button type="button" data-zoom="reset" aria-label="Ver a árvore inteira" class="h-8 w-8 rounded-lg border border-game-edge2 bg-game-panel/90 text-xs hover:border-purple-500/50">⤢</button>
                    </div>
                    <div data-tooltip role="tooltip" class="pointer-events-none absolute z-10 hidden w-64 rounded-xl border border-game-edge2 bg-game-deep/95 p-3 shadow-xl"></div>
                    <p class="pointer-events-none absolute bottom-2 left-0 right-0 text-center text-[11px] text-gray-500">
                        Roda do mouse ou pinça para zoom · arraste para mover
                    </p>
                </article>
                <aside class="${CARD} self-start lg:sticky lg:top-4" id="skills-detail" aria-live="polite">
                    ${sidePanel()}
                </aside>
            </div>
        </div>
    `;

}

/* ------------------------------------------------------------
 * Zoom e arrastar (mexe só no viewBox do SVG)
 * ------------------------------------------------------------ */

function applyView() {
    root.querySelector("[data-tree]")?.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
}

function toSvgPoint(svg, clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    return [view.x + (clientX - rect.left) / rect.width * view.w, view.y + (clientY - rect.top) / rect.height * view.h];
}

function zoomAt(factor, cx = view.x + view.w / 2, cy = view.y + view.h / 2) {
    const w = Math.min(BASE_VIEW.w, Math.max(MIN_W, view.w * factor));
    const k = w / view.w;
    view = { x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k, w, h: view.h * k };
    applyView();
}

function bindPanZoom(signal) {

    const pointers = new Map();
    let moved = 0;
    let pinch = null;

    root.addEventListener("wheel", (event) => {
        const svg = event.target.closest?.("[data-tree]");
        if (!svg) return;
        event.preventDefault();
        zoomAt(event.deltaY > 0 ? 1.15 : 1 / 1.15, ...toSvgPoint(svg, event.clientX, event.clientY));
    }, { signal, passive: false });

    root.addEventListener("pointerdown", (event) => {
        if (!event.target.closest?.("[data-tree]")) return;
        pointers.set(event.pointerId, [event.clientX, event.clientY]);
        moved = 0;
        pinch = null;
    }, { signal });

    root.addEventListener("pointermove", (event) => {
        const last = pointers.get(event.pointerId);
        const svg = root.querySelector("[data-tree]");
        if (!last || !svg) return;
        const rect = svg.getBoundingClientRect();

        if (pointers.size === 1) {
            const [dx, dy] = [event.clientX - last[0], event.clientY - last[1]];
            moved += Math.abs(dx) + Math.abs(dy);
            if (moved > 4) {
                hideTooltip();
                view.x -= dx / rect.width * view.w;
                view.y -= dy / rect.height * view.h;
                applyView();
            }
        }
        pointers.set(event.pointerId, [event.clientX, event.clientY]);

        if (pointers.size === 2) {
            const [[ax, ay], [bx, by]] = [...pointers.values()];
            const distance = Math.hypot(ax - bx, ay - by);
            if (pinch) zoomAt(pinch / distance, ...toSvgPoint(svg, (ax + bx) / 2, (ay + by) / 2));
            pinch = distance;
            moved = 99;
        }
    }, { signal });

    const release = (event) => { pointers.delete(event.pointerId); pinch = null; };
    root.addEventListener("pointerup", release, { signal });
    root.addEventListener("pointercancel", release, { signal });

    // Um arrasto não conta como clique no nó onde ele terminou.
    root.addEventListener("click", (event) => {
        if (moved > 4 && event.target.closest?.("[data-tree]")) {
            event.stopPropagation();
            moved = 0;
        }
    }, { signal, capture: true });

}

/* ------------------------------------------------------------
 * Descrição ao passar o mouse (ou focar pelo teclado)
 * ------------------------------------------------------------ */

function showTooltip(nodeEl) {
    const box = root.querySelector("[data-tooltip]");
    const n = tree?.nodes.find((x) => x.key === nodeEl.dataset.node);
    if (!box || !n) return;
    box.innerHTML = tooltip(n, tree.nodes);
    box.classList.remove("hidden");

    const area = root.querySelector("#skills-tree").getBoundingClientRect();
    const dot = nodeEl.getBoundingClientRect();
    const left = Math.min(area.width - box.offsetWidth - 8, Math.max(8, dot.left - area.left + dot.width / 2 - box.offsetWidth / 2));
    const above = dot.top - area.top - box.offsetHeight - 10;
    box.style.left = `${left}px`;
    box.style.top = `${above > 8 ? above : dot.bottom - area.top + 10}px`;
}

function hideTooltip() {
    root.querySelector("[data-tooltip]")?.classList.add("hidden");
}

/* ------------------------------------------------------------
 * Eventos
 * ------------------------------------------------------------ */

async function act(button, action) {
    if (button) button.disabled = true;
    try {
        await action();
    } catch (error) {
        console.error("Erro na árvore de habilidades:", error);
        showErrorToast("Ocorreu um erro inesperado. Tente de novo.");
    } finally {
        await render();
    }
}

function select(key) {
    selected = key;
    root.querySelectorAll("[data-node]").forEach((g) => g.setAttribute("aria-pressed", String(g.dataset.node === key)));
    root.querySelector("#skills-detail").innerHTML = sidePanel();
    // Anel de seleção: redesenha só o SVG, mantendo o zoom.
    root.querySelector("[data-tree]").outerHTML = treeSvg(tree.nodes);
    root.querySelector(`[data-node="${key}"]`)?.focus();
}

function bindEvents() {

    events?.abort();
    events = new AbortController();
    const { signal } = events;

    bindPanZoom(signal);

    root.addEventListener("pointerover", (event) => {
        const nodeEl = event.target.closest?.("[data-node]");
        if (nodeEl) showTooltip(nodeEl);
    }, { signal });
    root.addEventListener("pointerout", (event) => {
        if (event.target.closest?.("[data-node]")) hideTooltip();
    }, { signal });
    root.addEventListener("focusin", (event) => {
        const nodeEl = event.target.closest?.("[data-node]");
        if (nodeEl) showTooltip(nodeEl);
    }, { signal });
    root.addEventListener("focusout", hideTooltip, { signal });

    root.addEventListener("click", (event) => {

        if (event.target.closest("[data-retry]")) {
            render();
            return;
        }

        const zoom = event.target.closest("[data-zoom]");
        if (zoom) {
            if (zoom.dataset.zoom === "reset") {
                view = { ...BASE_VIEW };
                applyView();
            } else {
                zoomAt(zoom.dataset.zoom === "in" ? 1 / 1.4 : 1.4);
            }
            return;
        }

        const nodeEl = event.target.closest("[data-node]");
        if (nodeEl) {
            select(nodeEl.dataset.node);
            return;
        }

        const unlock = event.target.closest("[data-unlock]");
        if (unlock) {
            act(unlock, async () => {
                const r = await unlockSkill(unlock.dataset.unlock);
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível desbloquear.");
                showSuccessToast("Habilidade desbloqueada.", "Árvore de habilidades");
                const node = tree.nodes.find((n) => n.key === unlock.dataset.unlock);
                const color = ATTRIBUTES.find((x) => x.key === node?.attribute)?.color;
                burst([color ?? "#c084fc", "#facc15", "#ffffff"], node?.notable ? 70 : 35);
                sfx(node?.notable ? "chest" : "combo");
            });
            return;
        }

        const reset = event.target.closest("[data-reset]");
        if (reset) {
            act(reset, async () => {
                const confirmed = await confirmAction({
                    title: "Refazer a árvore",
                    message: "Todos os PH voltam para você escolher de novo, por 300 de ouro. Quem tem 4 escudos pelo ramo Vigor fica com 3.",
                    confirmText: "Refazer", icon: "alert", variant: "danger"
                });
                if (!confirmed) return;
                const r = await resetSkillTree();
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível refazer a árvore.");
                showSuccessToast(`Seus ${r.data.available_points} PH estão livres de novo.`, "Árvore refeita");
            });
        }

    }, { signal });

    // Nós do SVG também são escolhidos pelo teclado.
    root.addEventListener("keydown", (event) => {
        const nodeEl = event.target.closest?.("[data-node]");
        if (nodeEl && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            select(nodeEl.dataset.node);
        }
    }, { signal });

}

export async function initSkillsPage(container) {
    root = container;
    selected = null;
    portrait = null; // o visual pode ter mudado desde a última visita
    view = { ...BASE_VIEW };
    root.innerHTML = `<div class="flex min-h-48 items-center justify-center text-sm text-gray-500">Carregando a árvore...</div>`;
    bindEvents();
    await render();
}
