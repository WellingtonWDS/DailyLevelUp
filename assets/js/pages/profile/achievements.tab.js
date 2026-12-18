import {
    initAchievementsPage
} from "../achievements.js";


/**
 * Inicializa a aba de Conquistas do Perfil.
 */
export async function initAchievementsTab(
    container
) {

    if (!container) {

        throw new Error(
            "O container da aba Conquistas não foi informado."
        );

    }

    await initAchievementsPage(
        container
    );

}