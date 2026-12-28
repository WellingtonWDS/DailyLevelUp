/**
 * ============================================================
 * Daily Level Up
 * Tela "Habilidades": árvore com 5 ramos de 3 camadas (versão 1.3)
 * ============================================================
 */

import { getSkillTree, unlockSkill, resetSkillTree } from "../services/skills.service.js";
import { ATTRIBUTES } from "../character/attributes.js";
import { confirmAction } from "../ui/confirm.ui.js";
import { showErrorToast, showSuccessToast } from "../ui/toast.ui.js";
import { escapeHtml, formatNumber } from "../shared/format.js";

const CARD = "rounded-2xl border border-[#2A2A2A] bg-[#1E1E1E] p-5";

let root = null;
let events = null;

function nodeTemplate(n) {

    const state = n.unlocked
        ? `<span class="text-xs text-green-400">✅ Desbloqueada</span>`
        : n.coming_soon
            ? `<span class="text-xs text-gray-500">🔒 ${escapeHtml(n.coming_soon)}</span>`
            : n.can_unlock
                ? `<button type="button" data-unlock="${n.key}" class="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold transition hover:bg-purple-500">Desbloquear · 1 PH</button>`
                : `<span class="text-xs text-gray-500">🔒 ${n.attribute_level < n.min_attribute_level
                    ? `Precisa do atributo no nível ${n.min_attribute_level} (está no ${n.attribute_level})`
                    : n.tier > 1 ? "Desbloqueie a camada anterior" : "Sem PH livres"}</span>`;

    return `
        <li data-node="${n.key}" class="rounded-xl border px-3 py-3 ${n.unlocked ? "border-green-500/30 bg-green-500/5" : "border-[#2A2A2A]"}">
            <p class="text-[11px] uppercase tracking-wide text-gray-500">Camada ${n.tier} · atributo ${n.min_attribute_level}+</p>
            <p class="mt-1 text-sm ${n.coming_soon ? "text-gray-500" : "text-gray-200"}">${escapeHtml(n.title)}</p>
            <div class="mt-2">${state}</div>
        </li>
    `;

}

async function render() {

    if (!root?.isConnected) return;

    const response = await getSkillTree();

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

    const { points, nodes, milestones, reset_cost: resetCost, gold } = response.data;

    const branches = ATTRIBUTES.map((a) => `
        <article class="${CARD}" data-branch="${a.key}">
            <h2 class="font-semibold">${a.emoji} ${a.label}</h2>
            <p class="text-xs text-gray-500">${a.area} · nível ${nodes.find((n) => n.attribute === a.key)?.attribute_level ?? 1}</p>
            <ol class="mt-4 space-y-3">${nodes.filter((n) => n.attribute === a.key).map(nodeTemplate).join("")}</ol>
        </article>
    `).join("");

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
            <div class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">${branches}</div>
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

function bindEvents() {

    events?.abort();
    events = new AbortController();

    root.addEventListener("click", (event) => {

        if (event.target.closest("[data-retry]")) {
            render();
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

}

export async function initSkillsPage(container) {
    root = container;
    root.innerHTML = `<div class="flex min-h-48 items-center justify-center text-sm text-gray-500">Carregando a árvore...</div>`;
    bindEvents();
    await render();
}
