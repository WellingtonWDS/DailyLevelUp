/**
 * ============================================================
 * Daily Level Up
 * Árvore de habilidades e recuperar a sequência (migração 006)
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow } from "../shared/normalize.js";

/** `available` é false quando o banco ainda não tem a migração 006. */
async function optionalRow(name) {
    const response = await rpc(name);
    if (response.status === 404) return { success: true, status: 404, available: false, data: null };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data[0] ?? null : null };
}

export const getSkillTree = () => optionalRow("skill_tree");
export const getStreakRecovery = () => optionalRow("streak_recovery");

export async function unlockSkill(nodeKey) {
    return firstRow(await rpc("unlock_skill", { p_node_key: nodeKey }), "A API não confirmou a habilidade.");
}

export async function resetSkillTree() {
    return firstRow(await rpc("reset_skill_tree"), "A API não confirmou a árvore refeita.");
}

export async function recoverStreak() {
    return firstRow(await rpc("recover_streak"), "A API não confirmou a recuperação.");
}
