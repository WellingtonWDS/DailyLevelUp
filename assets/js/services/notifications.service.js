/**
 * ============================================================
 * Daily Level Up
 * Notificações no aparelho (migração 009)
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow } from "../shared/normalize.js";

/** Preferências e chave pública. `available` é false quando o banco ainda não tem a migração 009. */
export async function getPushConfig() {
    const response = await rpc("push_config");
    if (response.status === 404) return { success: true, status: 404, available: false, data: null };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data[0] ?? null : null };
}

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function keyBytes(base64) {
    const padded = (base64 + "=".repeat((4 - base64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
    return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

export async function currentSubscription() {
    if (!pushSupported()) return null;
    const registration = await navigator.serviceWorker.getRegistration();
    return registration ? registration.pushManager.getSubscription() : null;
}

/** Pede permissão, inscreve este aparelho e guarda no banco. */
export async function enablePush(publicKey) {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
        return { success: false, data: { message: "O navegador não deu permissão para notificações. Libere nas configurações do site." } };
    }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription()
        ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
    const { endpoint, keys } = subscription.toJSON();
    return firstRow(await rpc("save_push_subscription", {
        p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_user_agent: navigator.userAgent
    }), "A API não confirmou a inscrição.");
}

export async function disablePush() {
    const subscription = await currentSubscription();
    if (!subscription) return { success: true, data: null };
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe().catch(() => {});
    return firstRow(await rpc("delete_push_subscription", { p_endpoint: endpoint }), "A API não confirmou a remoção.");
}

// `weeklySummary` só vai quando a tela o mostra (banco com a migração 010).
export async function setReminders({ enabled, hour, nightWarning, weeklySummary }) {
    const params = { p_enabled: enabled, p_reminder_hour: hour, p_night_warning: nightWarning };
    if (weeklySummary !== undefined) params.p_weekly_summary = weeklySummary;
    return firstRow(await rpc("set_reminders", params),
        "A API não confirmou os lembretes.");
}
