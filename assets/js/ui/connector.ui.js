/**
 * ============================================================
 * Daily Level Up
 * Perfil › Conta: conectar ao Claude (conector MCP)
 * ============================================================
 *
 * Gera a chave que a pessoa cola no cadastro do conector no Claude. A chave aparece uma vez só;
 * depois a lista mostra apenas o final dela, para reconhecer e revogar.
 */

import { CONFIG } from "../config.js";
import { escapeHtml, formatDateTime } from "../shared/format.js";
import { confirmAction } from "./confirm.ui.js";
import { showErrorToast, showSuccessToast } from "./toast.ui.js";
import { createConnectorKey, getConnectorKeys, revokeConnectorKey } from "../services/connector.service.js";

const BUTTON = "rounded-lg border border-game-edge2 px-3 py-1.5 text-xs text-gray-300 transition hover:border-purple-500/50";

export function connectorSectionTemplate() {
    return `
        <article id="connector-section" class="hidden rounded-2xl border border-game-edge bg-game-panel p-5 sm:p-6">
            <h3 class="font-semibold text-white">Conectar ao Claude</h3>
            <p class="mt-1 text-sm text-gray-500">
                Deixe o Claude (e o Claude Duet) ver o seu dia, criar e concluir tarefas por você.
                Cadastre um conector personalizado no Claude com o endereço abaixo e uma chave daqui.
            </p>

            <div class="mt-4 rounded-xl border border-game-edge bg-game-deep p-3 text-sm">
                <span class="block text-[11px] text-gray-500">Endereço do conector</span>
                <code class="break-all text-purple-300" data-connector-url>${escapeHtml(CONFIG.MCP_URL)}</code>
                <span class="mt-2 block text-[11px] text-gray-500">Forma de entrar: API key, enviada como Authorization: Bearer</span>
            </div>

            <form class="mt-4 flex flex-col gap-2 sm:flex-row" data-connector-form>
                <label for="connector-label" class="sr-only">Nome da chave</label>
                <input id="connector-label" maxlength="40" value="Claude" required
                       class="flex-1 rounded-lg border border-game-edge2 bg-game-raise px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none">
                <button type="submit" class="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold transition hover:bg-purple-500 disabled:opacity-60">
                    Gerar chave
                </button>
            </form>

            <div data-connector-new class="mt-4 hidden rounded-xl border border-green-500/30 bg-green-500/10 p-3" role="status"></div>

            <ul data-connector-list class="mt-4 space-y-2"></ul>
        </article>
    `;
}

function keyRow(k) {
    const used = k.last_used_at ? `usada em ${formatDateTime(k.last_used_at)}` : "ainda não usada";
    const status = k.revoked_at
        ? `<span class="text-red-300">revogada em ${formatDateTime(k.revoked_at)}</span>`
        : `<button type="button" class="${BUTTON}" data-connector-revoke="${k.key_id}">Revogar</button>`;
    return `
        <li class="flex items-center justify-between gap-3 rounded-xl border border-game-edge px-3 py-2 text-sm ${k.revoked_at ? "opacity-60" : ""}"
            data-connector-key="${k.key_id}">
            <span>
                <span class="block text-gray-200">${escapeHtml(k.label)} <span class="text-gray-500">· termina em ${escapeHtml(k.key_hint)}</span></span>
                <span class="block text-[11px] text-gray-500">criada em ${formatDateTime(k.created_at)} · ${used}</span>
            </span>
            ${status}
        </li>
    `;
}

/** Mostra a seção. Se o banco ainda não tiver a migração 004, ela fica escondida. */
export async function initConnectorSection(root) {

    const section = root.querySelector("#connector-section");
    if (!section) return;

    const list = section.querySelector("[data-connector-list]");
    const fresh = section.querySelector("[data-connector-new]");
    const form = section.querySelector("[data-connector-form]");

    async function load() {
        const response = await getConnectorKeys();
        if (!response.success) {
            if (response.status !== 404) showErrorToast(response.data?.message || "Não foi possível carregar as chaves.");
            return false;
        }
        list.innerHTML = response.data.length
            ? response.data.map(keyRow).join("")
            : `<li class="text-sm text-gray-500">Nenhuma chave ainda.</li>`;
        return true;
    }

    if (!(await load())) return;
    section.classList.remove("hidden");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const button = form.querySelector("button");
        button.disabled = true;
        try {
            const response = await createConnectorKey(form.querySelector("#connector-label").value.trim());
            if (!response.success) {
                showErrorToast(response.data?.message || "Não foi possível gerar a chave.");
                return;
            }
            fresh.innerHTML = `
                <p class="text-sm font-medium text-green-300">Copie a chave agora: ela não aparece de novo.</p>
                <div class="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <code class="flex-1 break-all rounded-lg bg-black/30 px-3 py-2 text-xs text-white" data-connector-secret>${escapeHtml(response.data.api_key)}</code>
                    <button type="button" class="${BUTTON}" data-connector-copy>Copiar</button>
                </div>
            `;
            fresh.classList.remove("hidden");
            fresh.querySelector("[data-connector-copy]").addEventListener("click", async () => {
                try {
                    await navigator.clipboard.writeText(response.data.api_key);
                    showSuccessToast("Chave copiada.", "Conector do Claude");
                } catch {
                    showErrorToast("Não deu para copiar. Selecione a chave e copie manualmente.");
                }
            });
            await load();
        } finally {
            button.disabled = false;
        }
    });

    list.addEventListener("click", async (event) => {
        const id = event.target.closest("[data-connector-revoke]")?.dataset.connectorRevoke;
        if (!id) return;
        const confirmed = await confirmAction({
            title: "Revogar chave?",
            message: "O Claude que usa esta chave perde o acesso ao seu Daily Level Up em até 1 minuto.",
            confirmText: "Revogar",
            variant: "danger"
        });
        if (!confirmed) return;
        const response = await revokeConnectorKey(id);
        if (!response.success) {
            showErrorToast(response.data?.message || "Não foi possível revogar a chave.");
            return;
        }
        showSuccessToast("A chave foi revogada.", "Conector do Claude");
        await load();
    });

}
