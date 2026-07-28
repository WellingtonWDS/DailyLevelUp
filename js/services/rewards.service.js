/**
 * ============================================================
 * Daily Level Up
 * Rewards Service
 * ============================================================
 */

import * as API from "../api.js";


/**
 * Lista as recompensas visíveis para o usuário autenticado.
 */
export async function getRewards() {

    const response = await API.api(
        "/rpc/rewards",
        {
            method: "POST",
            body: JSON.stringify({})
        }
    );

    if (!response.success) {
        return response;
    }

    if (!Array.isArray(response.data)) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API retornou um formato inesperado para as recompensas."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data
    };

}


/**
 * Cria uma recompensa personalizada.
 */
export async function createReward(rewardData) {

    const response = await API.api(
        "/rpc/create_reward",
        {
            method: "POST",

            body: JSON.stringify({
                p_title:
                    rewardData.title,

                p_description:
                    rewardData.description || null,

                p_points_cost:
                    Number(rewardData.pointsCost),

                p_category:
                    rewardData.category || null,

                p_reward_type:
                    rewardData.rewardType || null,

                p_minimum_level:
                    Number(rewardData.minimumLevel || 1)
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou a recompensa criada."
    );

}


/**
 * Atualiza uma recompensa personalizada.
 */
export async function updateReward(
    rewardId,
    rewardData
) {

    const normalizedId =
        Number(rewardId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {

        return invalidIdResponse();

    }

    const response = await API.api(
        "/rpc/update_reward",
        {
            method: "POST",

            body: JSON.stringify({
                p_reward_id:
                    normalizedId,

                p_title:
                    rewardData.title,

                p_description:
                    rewardData.description || null,

                p_points_cost:
                    Number(rewardData.pointsCost),

                p_category:
                    rewardData.category || null,

                p_reward_type:
                    rewardData.rewardType || null,

                p_minimum_level:
                    Number(rewardData.minimumLevel || 1)
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou a recompensa atualizada."
    );

}


/**
 * Exclui ou desativa uma recompensa personalizada.
 */
export async function deleteReward(rewardId) {

    const normalizedId =
        Number(rewardId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {

        return invalidIdResponse();

    }

    const response = await API.api(
        "/rpc/delete_reward",
        {
            method: "POST",

            body: JSON.stringify({
                p_reward_id:
                    normalizedId
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou os dados da exclusão."
    );

}


/**
 * Oculta uma recompensa predefinida.
 */
export async function hideReward(rewardId) {

    const normalizedId =
        Number(rewardId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {

        return invalidIdResponse();

    }

    const response = await API.api(
        "/rpc/hide_reward",
        {
            method: "POST",

            body: JSON.stringify({
                p_reward_id:
                    normalizedId
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou os dados da recompensa ocultada."
    );

}


/**
 * Restaura uma recompensa predefinida anteriormente ocultada.
 *
 * Esta função será usada futuramente pela tela
 * de recompensas ocultas.
 */
export async function restoreReward(rewardId) {

    const normalizedId =
        Number(rewardId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {

        return invalidIdResponse();

    }

    const response = await API.api(
        "/rpc/restore_reward",
        {
            method: "POST",

            body: JSON.stringify({
                p_reward_id:
                    normalizedId
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou os dados da recompensa restaurada."
    );

}


/**
 * Resgata uma recompensa.
 */
export async function redeemReward(rewardId) {

    const normalizedId =
        Number(rewardId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {

        return invalidIdResponse();

    }

    const response = await API.api(
        "/rpc/redeem_reward",
        {
            method: "POST",

            body: JSON.stringify({
                p_reward_id:
                    normalizedId
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou os dados do resgate."
    );

}


/**
 * Normaliza RPCs que retornam uma linha em formato de array.
 */
function normalizeSingleResult(
    response,
    emptyMessage
) {

    if (!response.success) {
        return response;
    }

    if (
        !Array.isArray(response.data) ||
        response.data.length === 0
    ) {

        return {
            success: false,
            status: 500,
            data: {
                message: emptyMessage
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };

}


function invalidIdResponse() {

    return {
        success: false,
        status: 400,
        data: {
            message:
                "O identificador da recompensa é inválido."
        }
    };

}

/**
 * Lista recompensas predefinidas ocultadas pelo usuário.
 */
export async function getHiddenRewards() {

    const response = await API.api(
        "/rpc/hidden_rewards",
        {
            method: "POST",
            body: JSON.stringify({})
        }
    );

    if (!response.success) {
        return response;
    }

    if (!Array.isArray(response.data)) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API retornou um formato inesperado para as recompensas ocultas."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data
    };

}