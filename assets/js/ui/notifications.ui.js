/**
 * ============================================================
 * Daily Level Up
 * Perfil › Conta: notificações no celular
 * ============================================================
 */

import {
    getPushConfig, pushSupported, currentSubscription, enablePush, disablePush, setReminders
} from "../services/notifications.service.js";
import { showErrorToast, showSuccessToast } from "./toast.ui.js";

const HOURS = Array.from({ length: 15 }, (_, i) => i + 6);

export function notificationsSectionTemplate() {
    return `<article id="notifications-section" class="hidden rounded-2xl border border-game-edge bg-game-panel p-5 sm:p-6" aria-live="polite"></article>`;
}

function body(config, subscribed) {

    const device = !pushSupported()
        ? `<p class="text-sm text-yellow-300">Este navegador não recebe notificações. No celular Android, use o Chrome e instale o app (menu ⋮ › Instalar app).</p>`
        : !config.public_key
            ? `<p class="text-sm text-gray-400">O servidor ainda não está configurado para enviar notificações.</p>`
            : subscribed
                ? `<div class="flex flex-wrap items-center gap-3">
                       <span class="text-sm text-green-300">🔔 Este aparelho recebe as notificações.</span>
                       <button type="button" data-push-disable class="rounded-lg border border-game-edge2 px-3 py-1.5 text-xs text-gray-300 hover:border-red-500/50 disabled:opacity-60">Desligar neste aparelho</button>
                   </div>`
                : `<button type="button" data-push-enable class="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold disabled:opacity-60">🔔 Ativar neste aparelho</button>
                   ${Notification.permission === "denied" ? `<p class="mt-2 text-xs text-yellow-300">As notificações estão bloqueadas para este site. Libere nas configurações do navegador.</p>` : ""}`;

    return `
        <h3 class="font-semibold text-white">Notificações no celular</h3>
        <p class="mt-1 text-sm text-gray-500">
            Um lembrete no horário que você escolher, se a meta do dia ainda não foi cumprida, e um aviso às 21 h
            quando a sequência está em risco. No máximo um de cada por dia.
        </p>
        <div class="mt-4">${device}</div>
        <form data-reminders-form class="mt-5 grid gap-3 sm:grid-cols-3">
            <label class="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" name="enabled" ${config.enabled ? "checked" : ""} class="h-4 w-4 accent-purple-500"> Lembretes ligados
            </label>
            <label class="flex items-center gap-2 text-sm text-gray-300">
                Horário
                <select name="hour" class="rounded-lg border border-game-edge2 bg-game-raise px-2 py-1.5 text-sm text-white">
                    ${HOURS.map((h) => `<option value="${h}" ${h === config.reminder_hour ? "selected" : ""}>${h}:00</option>`).join("")}
                </select>
            </label>
            <label class="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" name="night" ${config.night_warning ? "checked" : ""} class="h-4 w-4 accent-purple-500"> Aviso das 21 h
            </label>
            ${config.weekly_summary === undefined ? "" : `<label class="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" name="weekly" ${config.weekly_summary ? "checked" : ""} class="h-4 w-4 accent-purple-500"> Resumo da semana (domingo)
            </label>`}
            <div class="sm:col-span-3">
                <button type="submit" class="rounded-lg border border-game-edge2 px-4 py-2 text-sm text-gray-200 hover:border-purple-500/50 disabled:opacity-60">Salvar preferências</button>
                <span class="ml-2 text-xs text-gray-500">${config.devices} ${config.devices === 1 ? "aparelho inscrito" : "aparelhos inscritos"}</span>
            </div>
        </form>
    `;

}

export async function initNotificationsSection(container) {

    const section = container.querySelector("#notifications-section");
    if (!section) return;

    const render = async () => {
        const response = await getPushConfig();
        if (!response.success || !response.available || !response.data) {
            section.classList.add("hidden");
            return;
        }
        const subscribed = Boolean(await currentSubscription().catch(() => null));
        section.innerHTML = body(response.data, subscribed);
        section.classList.remove("hidden");
        section._config = response.data;
    };

    const act = async (button, action) => {
        if (button) button.disabled = true;
        try {
            await action();
        } catch (error) {
            console.error("Erro nas notificações:", error);
            showErrorToast("Não foi possível mudar as notificações. Tente de novo.");
        } finally {
            await render();
        }
    };

    section.addEventListener("click", (event) => {
        const enable = event.target.closest("[data-push-enable]");
        if (enable) {
            act(enable, async () => {
                const r = await enablePush(section._config.public_key);
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível ativar.");
                showSuccessToast("Este aparelho vai receber os lembretes.", "Notificações");
            });
        }
        const disable = event.target.closest("[data-push-disable]");
        if (disable) {
            act(disable, async () => {
                const r = await disablePush();
                if (!r.success) return showErrorToast(r.data?.message || "Não foi possível desligar.");
                showSuccessToast("Este aparelho não recebe mais notificações.", "Notificações");
            });
        }
    });

    section.addEventListener("submit", (event) => {
        event.preventDefault();
        const form = event.target;
        act(form.querySelector("button[type=submit]"), async () => {
            const r = await setReminders({ enabled: form.enabled.checked, hour: Number(form.hour.value), nightWarning: form.night.checked, weeklySummary: form.weekly?.checked });
            if (!r.success) return showErrorToast(r.data?.message || "Não foi possível salvar.");
            showSuccessToast("Preferências salvas.", "Notificações");
        });
    });

    await render();

}
