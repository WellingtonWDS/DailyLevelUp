/**
 * ============================================================
 * Daily Level Up
 * Achievements Service
 * ============================================================
 */

import * as API from "../api.js";

/**
 * Lista todas as conquistas ativas do usuário autenticado.
 *
 * Retorna conquistas bloqueadas, desbloqueadas,
 * resgatadas e disponíveis para resgate.
 */
export async function getAchievements() {

    const response = await API.api(
        "/rpc/achievements",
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
                    "A API retornou um formato inesperado para as conquistas."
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
 * Resgata a recompensa de uma conquista desbloqueada.
 */
export async function claimAchievement(
    achievementId
) {

    const normalizedId =
        Number(achievementId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {

        return {
            success: false,
            status: 400,
            data: {
                message:
                    "O identificador da conquista é inválido."
            }
        };

    }

    const response = await API.api(
        "/rpc/claim_achievement",
        {
            method: "POST",

            body: JSON.stringify({
                p_achievement_id:
                    normalizedId
            })
        }
    );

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
                message:
                    "A API não retornou os dados do resgate da conquista."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };

}