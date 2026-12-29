/**
 * ============================================================
 * Daily Level Up
 * Jornada: antes × hoje, diário do herói, retrato do mês e o ano (migração 010)
 * ============================================================
 */

import { rpc } from "../api.js";

/** Tudo da tela Jornada. `available` é false quando o banco ainda não tem a migração 010. */
export async function getJourney() {
    const response = await rpc("journey");
    if (response.status === 404) return { success: true, status: 404, available: false, data: null };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data[0] ?? null : null };
}
