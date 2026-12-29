/**
 * ============================================================
 * Daily Level Up
 * Arsenal: loja, inventário e equipar (migração 014)
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow } from "../shared/normalize.js";

/** Catálogo com o que é seu e o que está equipado. `available` é false sem a migração 014. */
export async function getArmory() {
    const response = await rpc("armory");
    if (response.status === 404) return { success: true, status: 404, available: false, data: null };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data[0] ?? null : null };
}

export const buyItem = async (key) => firstRow(await rpc("buy_item", { p_item_key: key }), "A API não confirmou a compra.");
export const equipItem = async (slot, key = null) => firstRow(await rpc("equip", { p_slot: slot, p_item_key: key }), "A API não confirmou.");
