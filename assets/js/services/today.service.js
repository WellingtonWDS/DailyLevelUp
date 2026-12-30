/**
 * ============================================================
 * Daily Level Up
 * Laço diário: tela Hoje, meta, baú e expedição (migração 005)
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow } from "../shared/normalize.js";

/** Tudo da tela Hoje. `available` é false quando o banco ainda não tem a migração 005. */
export async function getToday() {
    const response = await rpc("today");
    if (response.status === 404) return { success: true, status: 404, available: false, data: null };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data[0] ?? null : null };
}

export const GOALS = [
    { key: "LEVE", label: "Leve", xp: 10, hint: "1 tarefa simples" },
    { key: "REGULAR", label: "Regular", xp: 25, hint: "1 tarefa moderada" },
    { key: "INTENSA", label: "Intensa", xp: 50, hint: "1 tarefa complexa" }
];

export async function setDailyGoal(goal) {
    return firstRow(await rpc("set_daily_goal", { p_goal: goal }), "A API não confirmou a meta.");
}

export async function openDailyChest() {
    return firstRow(await rpc("open_daily_chest"), "A API não retornou o baú.");
}

/** Troca a 2ª ou a 3ª missão do dia por outra (migração 016). */
export async function swapMission(slot) {
    return firstRow(await rpc("swap_mission", { p_slot: slot }), "A API não confirmou a troca.");
}

export async function collectExpedition() {
    return firstRow(await rpc("collect_expedition"), "A API não retornou a coleta.");
}

/** Saldo de pontos (moeda das recompensas reais), para mostrar ao lado do ouro. */
export async function getPoints() {
    const response = await rpc("dashboard");
    return response.success && Array.isArray(response.data) ? response.data[0]?.total_points ?? null : null;
}
