/**
 * ============================================================
 * Daily Level Up
 * Serviço de recompensas
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow, invalidIdResponse, rowList, toPositiveId } from "../shared/normalize.js";

const INVALID_ID = "O identificador da recompensa é inválido.";

function rewardPayload(rewardData) {
    return {
        p_title: rewardData.title,
        p_description: rewardData.description || null,
        p_points_cost: Number(rewardData.pointsCost),
        p_category: rewardData.category || null,
        p_reward_type: rewardData.rewardType || null,
        p_minimum_level: Number(rewardData.minimumLevel || 1)
    };
}

/**
 * Ações que recebem só o id da recompensa.
 */
async function rewardAction(name, rewardId, emptyMessage) {
    const id = toPositiveId(rewardId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return firstRow(await rpc(name, { p_reward_id: id }), emptyMessage);
}

export async function getRewards() {
    return rowList(await rpc("rewards"), "A API retornou um formato inesperado para as recompensas.");
}

export async function getHiddenRewards() {
    return rowList(await rpc("hidden_rewards"), "A API retornou um formato inesperado para as recompensas ocultas.");
}

export async function createReward(rewardData) {
    return firstRow(await rpc("create_reward", rewardPayload(rewardData)), "A API não retornou a recompensa criada.");
}

export async function updateReward(rewardId, rewardData) {
    const id = toPositiveId(rewardId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return firstRow(
        await rpc("update_reward", { p_reward_id: id, ...rewardPayload(rewardData) }),
        "A API não retornou a recompensa atualizada."
    );
}

export function deleteReward(rewardId) {
    return rewardAction("delete_reward", rewardId, "A API não retornou os dados da exclusão.");
}

export function hideReward(rewardId) {
    return rewardAction("hide_reward", rewardId, "A API não retornou os dados da recompensa ocultada.");
}

export function restoreReward(rewardId) {
    return rewardAction("restore_reward", rewardId, "A API não retornou os dados da recompensa restaurada.");
}

export function redeemReward(rewardId) {
    return rewardAction("redeem_reward", rewardId, "A API não retornou os dados do resgate.");
}

/** Recompensas que exigem nível de atributo (migração 015). Sem a migração, lista vazia. */
export async function getRewardLocks() {
    const response = await rpc("reward_locks");
    return response.success && Array.isArray(response.data) ? response.data : [];
}

export const setRewardAttribute = async (rewardId, attribute, level) =>
    firstRow(await rpc("set_reward_attribute", { p_reward_id: rewardId, p_attribute: attribute, p_level: attribute ? level : null }),
        "A API não confirmou o atributo.");

/** Junta a trava de atributo na recompensa: cadeado, nível atual e se dá para resgatar. */
export function withAttributeLock(reward, locks) {
    const lock = locks.find((l) => l.reward_id === reward.reward_id);
    if (!lock) return { ...reward, required_attribute: null, required_attribute_level: null, attribute_locked: false };
    const locked = lock.current_level < lock.required_attribute_level;
    return {
        ...reward,
        required_attribute: lock.required_attribute,
        required_attribute_level: lock.required_attribute_level,
        attribute_current: lock.current_level,
        attribute_locked: locked,
        can_redeem: reward.can_redeem === true && !locked
    };
}
