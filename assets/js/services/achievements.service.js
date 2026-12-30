/**
 * ============================================================
 * Daily Level Up
 * Achievements Service
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow } from "../shared/normalize.js";


/**
 * Converte um valor em inteiro não negativo.
 */
function normalizeNonNegativeInteger(
    value
) {

    const normalized =
        Number(value);

    if (
        !Number.isFinite(normalized) ||
        normalized <= 0
    ) {
        return 0;
    }

    return Math.floor(
        normalized
    );

}


/**
 * Normaliza uma conquista retornada pela API.
 */
function normalizeAchievement(
    achievement
) {

    return {
        ...achievement,

        achievement_id:
            Number(
                achievement?.achievement_id
            ) || 0,

        xp_reward:
            normalizeNonNegativeInteger(
                achievement?.xp_reward
            ),

        points_reward:
            normalizeNonNegativeInteger(
                achievement?.points_reward
            ),

        reward_streak_shields:
            normalizeNonNegativeInteger(
                achievement?.reward_streak_shields
            ),

        requirement_value:
            normalizeNonNegativeInteger(
                achievement?.requirement_value
            ),

        progress_current:
            achievement?.progress_current === null ||
            achievement?.progress_current === undefined
                ? null
                : normalizeNonNegativeInteger(
                    achievement.progress_current
                ),

        progress_target:
            achievement?.progress_target === null ||
            achievement?.progress_target === undefined
                ? null
                : normalizeNonNegativeInteger(
                    achievement.progress_target
                ),

        progress_percent:
            achievement?.progress_percent === null ||
            achievement?.progress_percent === undefined
                ? null
                : Math.min(
                    Math.max(
                        Number(
                            achievement.progress_percent
                        ) || 0,
                        0
                    ),
                    100
                ),

        is_unlocked:
            achievement?.is_unlocked === true,

        claimed:
            achievement?.claimed === true,

        notification_seen:
            achievement?.notification_seen === true,

        claimable:
            achievement?.claimable === true
    };

}


/**
 * Normaliza o resultado do resgate de uma conquista.
 */
function normalizeAchievementClaim(
    claim
) {

    return {
        ...claim,

        achievement_id:
            Number(
                claim?.achievement_id
            ) || 0,

        base_xp_reward:
            normalizeNonNegativeInteger(
                claim?.base_xp_reward
            ),

        xp_awarded:
            normalizeNonNegativeInteger(
                claim?.xp_awarded
            ),

        points_awarded:
            normalizeNonNegativeInteger(
                claim?.points_awarded
            ),

        daily_xp_cap:
            normalizeNonNegativeInteger(
                claim?.daily_xp_cap
            ),

        daily_xp_before:
            normalizeNonNegativeInteger(
                claim?.daily_xp_before
            ),

        daily_xp_after:
            normalizeNonNegativeInteger(
                claim?.daily_xp_after
            ),

        current_xp:
            normalizeNonNegativeInteger(
                claim?.current_xp
            ),

        total_points:
            normalizeNonNegativeInteger(
                claim?.total_points
            ),

        previous_level:
            normalizeNonNegativeInteger(
                claim?.previous_level
            ),

        current_level:
            normalizeNonNegativeInteger(
                claim?.current_level
            ),

        leveled_up:
            claim?.leveled_up === true,

        streak_shields_reward:
            normalizeNonNegativeInteger(
                claim?.streak_shields_reward
            ),

        streak_shields_awarded:
            normalizeNonNegativeInteger(
                claim?.streak_shields_awarded
            ),

        streak_shields_discarded:
            normalizeNonNegativeInteger(
                claim?.streak_shields_discarded
            ),

        available_streak_shields:
            Math.min(
                normalizeNonNegativeInteger(
                    claim?.available_streak_shields
                ),
                3
            ),

        achievements_unlocked:
            Array.isArray(
                claim?.achievements_unlocked
            )
                ? claim.achievements_unlocked.map(
                    normalizeAchievement
                )
                : []
    };

}


/**
 * Lista todas as conquistas ativas do usuário autenticado.
 *
 * Retorna conquistas bloqueadas, desbloqueadas,
 * resgatadas e disponíveis para resgate.
 */
export async function getAchievements() {

    const response =
        await rpc("achievements");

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

        data:
            response.data.map(
                normalizeAchievement
            )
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

    const response =
        await rpc("claim_achievement", {
                    p_achievement_id:
                        normalizedId
                });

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

        data:
            normalizeAchievementClaim(
                response.data[0]
            )
    };

}
/** Usa o título de uma conquista liberada no personagem (nulo tira). Migração 015. */
export async function setTitle(title) {
    return firstRow(await rpc("set_title", { p_title: title }), "A API não confirmou o título.");
}
