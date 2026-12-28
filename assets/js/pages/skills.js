/**
 * ============================================================
 * Daily Level Up
 * Tela "Habilidades": árvore desenhada (versão 1.3)
 * ============================================================
 *
 * O personagem no centro e os 5 ramos saindo em estrela, com 3 camadas cada. As ligações
 * acendem na cor do atributo conforme os nós são desbloqueados. Clicar num nó abre o detalhe.
 */

import { getSkillTree, unlockSkill, resetSkillTree } from "../services/skills.service.js";
import { ATTRIBUTES } from "../character/attributes.js";
import { refreshCharacter } from "../character/character.controller.js";
import { renderCharacter } from "../character/character.ui.js";
import { confirmAction } from "../ui/confirm.ui.js";
import { showErrorToast, showSuccessToast } from "../ui/toast.ui.js";
import { escapeHtml, formatNumber } from "../shared/format.js";

const CARD = "rounded-2xl border border-[#2A2A2A] bg-[#1E1E1E] p-5";
const RADIUS = [0, 150, 265, 380];  // distância do centro por camada
const NODE_R = [0, 30, 34, 40];      // tamanho do nó por camada: o fim do ramo é maior
const ROMAN = ["", "I", "II", "III"];

let root = null;
let events = null;
let tree = null;
let selected = null;
let portrait = null; // retrato do personagem já desenhado, como imagem, para o centro da árvore

const angleOf = (i) => (-90 + i * 72) * Math.PI / 180;
const pos = (i, tier) => [Math.cos(angleOf(i)) * RADIUS[tier], Math.sin(angleOf(i)) * RADIUS[tier]];

// Estrelas de fundo sempre no mesmo lugar (sem Math.random, para não piscar a cada render).
const STARS = Array.from({ length: 70 }, (_, k) => [((k * 137) % 1000) - 500, ((k * 251) % 1000) - 500, (k % 3) * 0.5 + 0.6]);

function stateOf(n) {
    if (n.unlocked) return "unlocked";
    if (n.coming_soon) return "soon";
    return n.can_unlock ? "available" : "locked";
}

function treeSvg(nodes) {

    const links = [];
    const dots = [];
    const labels = [];

    ATTRIBUTES.forEach((a, i) => {
        const branch = nodes.filter((n) => n.attribute === a.key).sort((x, y) => x.tier - y.tier);

        branch.forEach((n) => {
            const [x1, y1] = n.tier === 1 ? [0, 0] : pos(i, n.tier - 1);
            const [x2, y2] = pos(i, n.tier);
            const lit = n.unlocked;
            links.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${lit ? a.color : "#3A3A3A"}"
                stroke-width="${lit ? 6 : 3}" ${lit ? `filter="url(#glow)"` : `stroke-dasharray="${n.coming_soon ? "2 8" : "10 8"}"`}
                stroke-linecap="round" />`);

            const state = stateOf(n);
            const r = NODE_R[n.tier];
            const isSel = selected === n.key;
            dots.push(`
                <g data-node="${n.key}" data-state="${state}" role="button" tabindex="0" class="cursor-pointer outline-none"
                   aria-label="${escapeHtml(`${a.label}, camada ${n.tier}: ${n.title}`)}" aria-pressed="${isSel}"
                   transform="translate(${x2} ${y2})">
                    <title>${escapeHtml(`${a.label} ${ROMAN[n.tier]}: ${n.title}`)}</title>
                    ${state === "available" ? `<circle r="${r + 10}" fill="none" stroke="${a.color}" stroke-width="2" class="motion-safe:animate-pulse" />` : ""}
                    ${isSel ? `<circle r="${r + 6}" fill="none" stroke="#fff" stroke-width="2" />` : ""}
                    <circle r="${r}" fill="${state === "unlocked" ? a.color : "#1A1A1A"}" fill-opacity="${state === "unlocked" ? 0.9 : 1}"
                            stroke="${state === "locked" || state === "soon" ? "#444" : a.color}" stroke-width="3"
                            ${state === "unlocked" ? `filter="url(#glow)"` : ""} ${state === "soon" ? `stroke-dasharray="4 5"` : ""} />
                    <text text-anchor="middle" dy="${n.tier === 3 ? 2 : 4}" font-size="${n.tier === 3 ? 26 : 20}"
                          opacity="${state === "locked" || state === "soon" ? 0.35 : 1}">${state === "soon" ? "🔒" : a.emoji}</text>
                    <text text-anchor="middle" y="${r + 18}" font-size="13" font-weight="700"
                          fill="${state === "unlocked" ? a.color : "#888"}">${ROMAN[n.tier]}</text>
                </g>
            `);
        });

        const [cx, cy] = [Math.cos(angleOf(i)), Math.sin(angleOf(i))];
        const anchor = cx > 0.3 ? "start" : cx < -0.3 ? "end" : "middle";
        labels.push(`<text data-branch="${a.key}" x="${cx * 440}" y="${cy * 440 + (cy < -0.9 ? -6 : cy > 0.3 ? 28 : 6)}" text-anchor="${anchor}"
            font-size="20" font-weight="700" fill="${a.color}">${a.emoji} ${a.label}</text>`);
    });

    return `
        <svg viewBox="-590 -530 1180 1080" class="mx-auto block w-full max-w-[720px] select-none" role="group" aria-label="Árvore de habilidades">
            <defs>
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="6" result="b" />
                    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <radialGradient id="core"><stop offset="0" stop-color="#7c3aed" stop-opacity=".45" /><stop offset="1" stop-color="#7c3aed" stop-opacity="0" /></radialGradient>
            </defs>
            ${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".25" />`).join("")}
            ${RADIUS.slice(1).map((r) => `<circle r="${r}" fill="none" stroke="#2A2A2A" stroke-width="1" />`).join("")}
            <circle r="120" fill="url(#core)" />
            ${links.join("")}
            <circle r="62" fill="#161616" stroke="#7c3aed" stroke-width="3" />
            ${portrait ? `<image href="${portrait}" x="-46" y="-46" width="92" height="92" style="image-rendering:pixelated" aria-hidden="true" data-tree-character />` : ""}
            ${dots.join("")}
            ${labels.join("")}
        </svg>
    `;

}

function detailPanel(nodes, availablePoints) {

    const n = nodes.find((x) => x.key === selected);
    if (!n) return `<p class="text-sm text-gray-400">Toque num nó da árvore para ver o que ele dá.</p>`;

    const a = ATTRIBUTES.find((x) => x.key === n.attribute);
    const state = stateOf(n);
    const why = n.attribute_level < n.min_attribute_level
        ? `Precisa de ${a.label} no nível ${n.min_attribute_level} (está no ${n.attribute_level}).`
        : n.tier > 1 && !nodes.find((x) => x.key === `${n.attribute}_${n.tier - 1}`)?.unlocked
            ? "Desbloqueie antes a camada anterior deste ramo."
            : availablePoints < 1 ? "Você não tem PH livres." : "";

    const action = {
        unlocked: `<p class="text-sm text-green-400">✅ Desbloqueada</p>`,
        soon: `<p class="text-sm text-gray-400">🔒 ${escapeHtml(n.coming_soon)}</p>`,
        available: `<button type="button" data-unlock="${n.key}" class="w-full rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold transition hover:bg-purple-500">Desbloquear · 1 PH</button>`,
        locked: `<p class="text-sm text-gray-400">🔒 ${why}</p>`
    }[state];

    return `
        <p class="text-xs font-semibold uppercase tracking-wide" style="color:${a.color}">${a.emoji} ${a.label} · camada ${ROMAN[n.tier]}</p>
        <h2 class="mt-2 text-lg font-semibold">${escapeHtml(n.title)}</h2>
        <p class="mt-1 text-xs text-gray-500">Exige ${a.label} no nível ${n.min_attribute_level}${n.tier > 1 ? " e a camada anterior" : ""} · ${a.label} hoje: nível ${n.attribute_level}</p>
        <div class="mt-4">${action}</div>

        <h3 class="mt-6 text-xs font-semibold uppercase tracking-wide text-gray-500">Caminho de ${a.label}</h3>
        <ol class="mt-2 space-y-2" data-branch-path="${a.key}">
            ${nodes.filter((x) => x.attribute === n.attribute).sort((x, y) => x.tier - y.tier).map((x) => `
                <li>
                    <button type="button" data-select="${x.key}" class="w-full rounded-lg border px-3 py-2 text-left text-xs transition
                        ${x.key === n.key ? "border-white/40 bg-white/5" : "border-[#2A2A2A] hover:border-[#3A3A3A]"}">
                        <span class="font-semibold" style="color:${a.color}">${ROMAN[x.tier]}</span>
                        <span class="${x.coming_soon ? "text-gray-500" : "text-gray-200"}">${escapeHtml(x.title)}</span>
                        <span class="block text-[11px] text-gray-500">${x.unlocked ? "✅ desbloqueada" : x.coming_soon ? `🔒 ${escapeHtml(x.coming_soon)}` : `atributo ${x.min_attribute_level}+`}</span>
                    </button>
                </li>
            `).join("")}
        </ol>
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
    selected ??= tree.nodes.find((n) => n.can_unlock)?.key ?? tree.nodes[0]?.key;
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
                            ${points.earned} ganhos: ${points.from_level} pelo nível geral, ${points.from_attributes} pelos atributos
                            e ${points.from_milestones} pelos marcos de sequência · ${points.spent} usados
                        </p>
                    </div>
                    <button type="button" data-reset class="rounded-lg border border-[#3A3A3A] px-3 py-1.5 text-xs text-gray-300 transition hover:border-purple-500/50 disabled:opacity-50"
                            ${points.spent === 0 ? "disabled" : ""}>
                        Refazer a árvore · 🪙 ${formatNumber(resetCost)}
                    </button>
                </div>
                <div class="mt-4 flex flex-wrap gap-2 text-xs" aria-label="Marcos de sequência">
                    ${milestones.map((m) => `
                        <span class="rounded-full border px-2 py-1 ${m.reached
                            ? "border-orange-500/30 bg-orange-500/10 text-orange-300"
                            : "border-[#3A3A3A] text-gray-500"}">🔥 ${m.days} dias ${m.reached ? "· +1 PH" : ""}</span>
                    `).join("")}
                </div>
                <p class="mt-3 text-xs text-gray-500">Você tem 🪙 ${formatNumber(gold ?? 0)} de ouro. Os bônus valem para o XP dos atributos; o nível geral continua só pelas tarefas.</p>
            </article>

            <div class="grid gap-5 lg:grid-cols-[1fr_300px]">
                <article class="${CARD} overflow-hidden bg-[radial-gradient(circle_at_center,#1f1630_0%,#141414_70%)] p-2 sm:p-4" id="skills-tree">
                    ${treeSvg(nodes)}
                    <p class="pb-2 text-center text-[11px] text-gray-500">
                        Brilhando: desbloqueado · pulsando: dá para desbloquear agora · tracejado: ainda não alcançado
                    </p>
                </article>
                <aside class="${CARD} self-start lg:sticky lg:top-4" id="skills-detail" aria-live="polite">
                    ${detailPanel(nodes, points.available)}
                </aside>
            </div>
        </div>
    `;


}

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
    paint();
    root.querySelector(`[data-node="${key}"]`)?.focus();
}

function bindEvents() {

    events?.abort();
    events = new AbortController();

    root.addEventListener("click", (event) => {

        if (event.target.closest("[data-retry]")) {
            render();
            return;
        }

        const nodeEl = event.target.closest("[data-node], [data-select]");
        if (nodeEl) {
            select(nodeEl.dataset.node ?? nodeEl.dataset.select);
            return;
        }

        const unlock = event.target.closest("[data-unlock]");
        if (unlock) {
            act(unlock, async () => {
                const r = await unlockSkill(unlock.dataset.unlock);
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível desbloquear.");
                showSuccessToast("Habilidade desbloqueada.", "Árvore de habilidades");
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

    }, { signal: events.signal });

    // Nós do SVG também abrem pelo teclado.
    root.addEventListener("keydown", (event) => {
        const nodeEl = event.target.closest?.("[data-node]");
        if (nodeEl && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            select(nodeEl.dataset.node);
        }
    }, { signal: events.signal });

}

export async function initSkillsPage(container) {
    root = container;
    selected = null;
    portrait = null; // o visual pode ter mudado desde a última visita
    root.innerHTML = `<div class="flex min-h-48 items-center justify-center text-sm text-gray-500">Carregando a árvore...</div>`;
    bindEvents();
    await render();
}
