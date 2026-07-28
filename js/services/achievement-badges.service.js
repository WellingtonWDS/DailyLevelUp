/**
 * ============================================================
 * Daily Level Up
 * Achievement Badges Service
 * ============================================================
 */

import {
    getAchievements
} from "./achievements.service.js";

import {
    updateAchievementBadges
} from "../ui/achievement-badges.ui.js";


let lastClaimableCount = 0;


/**
 * Consulta quantas conquistas possuem recompensa disponível.
 */
export async function refreshAchievementBadges() {

    try {

        const response =
            await getAchievements();

        if (!response.success) {

            console.warn(
                "Não foi possível atualizar os indicadores de conquistas:",
                response.data?.message
            );

            return lastClaimableCount;

        }

        lastClaimableCount =
            response.data.filter(
                (achievement) =>
                    achievement.claimable === true
            ).length;

        updateAchievementBadges(
            lastClaimableCount
        );

        return lastClaimableCount;

    } catch (error) {

        console.error(
            "Erro ao atualizar os indicadores de conquistas:",
            error
        );

        return lastClaimableCount;

    }

}


/**
 * Atualiza os indicadores a partir de uma lista
 * que já foi carregada, evitando nova chamada à API.
 */
export function updateAchievementBadgesFromList(
    achievements
) {

    if (!Array.isArray(achievements)) {
        return;
    }

    lastClaimableCount =
        achievements.filter(
            (achievement) =>
                achievement.claimable === true
        ).length;

    updateAchievementBadges(
        lastClaimableCount
    );

}


/**
 * Permite atualizar diretamente após uma operação.
 */
export function setAchievementBadgeCount(count) {

    lastClaimableCount =
        Math.max(
            Number(count || 0),
            0
        );

    updateAchievementBadges(
        lastClaimableCount
    );

}