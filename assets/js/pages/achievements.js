/**
 * ============================================================
 * Daily Level Up
 * Controlador da página de Conquistas
 * ============================================================
 */

import {
    getAchievements,
    claimAchievement,
    setTitle
} from "../services/achievements.service.js";
import { refreshCharacter } from "../character/character.controller.js";

import {
    getAchievementsElements,
    showAchievementsLoading,
    showAchievementsError,
    renderAchievements,
    getSelectedAchievementFilter,
    filterAchievements,
    bindAchievementActions,
    bindAchievementsFilter,
    bindAchievementsRetry,
    setClaimButtonLoading
} from "../ui/achievements.ui.js";

import {
    confirmAction
} from "../ui/confirm.ui.js";

import {
    showSuccessToast,
    showErrorToast,
    showWarningToast,
    showLevelUpToast,
    showAchievementUnlockedToast
} from "../ui/toast.ui.js";

import {
    updateAchievementBadgesFromList
} from "../services/achievement-badges.service.js";

import {
    icon
} from "../ui/icons.ui.js"


/**
 * Cache local das conquistas.
 *
 * O filtro visual usa esse cache e não realiza
 * uma nova chamada à API.
 */
let achievementsCache = [];


/**
 * ============================================================
 * TEMPLATE DA PÁGINA
 * ============================================================
 */

function getAchievementsPageTemplate() {

    return `
        <!-- =================================================
             ESTADO: CARREGANDO
        ================================================== -->
        <section
            id="achievements-loading"
            class="min-h-[60vh] flex flex-col
                   items-center justify-center gap-4"
        >
            <div
                class="spinner"
                aria-hidden="true"
            ></div>

            <p class="text-sm text-gray-500">
                Carregando suas conquistas...
            </p>
        </section>


        <!-- =================================================
             ESTADO: ERRO
        ================================================== -->
        <section
            id="achievements-error"
            class="hidden min-h-[60vh]
                   items-center justify-center"
        >
            <div
                class="w-full max-w-md
                       rounded-2xl
                       border border-red-500/20
                       bg-game-panel
                       p-6 text-center"
            >
                <div
                    class="
                        mx-auto
                        mb-4
                        flex
                        h-14
                        w-14
                        items-center
                        justify-center
                        rounded-2xl
                        bg-yellow-500/10
                        text-yellow-400
                    "
                    aria-hidden="true"
                >
                    ${icon(
                        "alertTriangle",
                        "h-7 w-7"
                    )}
                </div>

                <h2 class="text-lg font-semibold">
                    Não foi possível carregar as conquistas
                </h2>

                <p
                    id="achievements-error-message"
                    class="mt-2 text-sm text-gray-400"
                >
                    Ocorreu um erro ao consultar suas conquistas.
                </p>

                <button
                    type="button"
                    id="achievements-retry-btn"
                    class="mt-5 rounded-lg
                           bg-purple-600
                           px-5 py-2.5
                           text-sm font-semibold
                           text-white transition
                           hover:bg-purple-700"
                >
                    Tentar novamente
                </button>
            </div>
        </section>


        <!-- =================================================
             CONTEÚDO PRINCIPAL
        ================================================== -->
        <section
            id="achievements-content"
            class="hidden space-y-5"
        >

            <!-- Resumo -->
            <div
                class="grid grid-cols-2
                       gap-3 lg:grid-cols-4"
            >

                <article
                    class="rounded-xl
                           border border-game-edge
                           bg-game-panel
                           p-4"
                >
                    <p class="text-xs text-gray-400">
                        Total
                    </p>

                    <p
                        id="achievements-total-count"
                        class="mt-1 text-2xl
                               font-bold text-white"
                    >
                        0
                    </p>
                </article>

                <article
                    class="rounded-xl
                           border border-game-edge
                           bg-game-panel
                           p-4"
                >
                    <p class="text-xs text-gray-400">
                        Desbloqueadas
                    </p>

                    <p
                        id="achievements-unlocked-count"
                        class="mt-1 text-2xl
                               font-bold text-purple-400"
                    >
                        0
                    </p>
                </article>

                <article
                    class="rounded-xl
                           border border-game-edge
                           bg-game-panel
                           p-4"
                >
                    <p class="text-xs text-gray-400">
                        Para resgatar
                    </p>

                    <p
                        id="achievements-claimable-count"
                        class="mt-1 text-2xl
                               font-bold text-yellow-400"
                    >
                        0
                    </p>
                </article>

                <article
                    class="rounded-xl
                           border border-game-edge
                           bg-game-panel
                           p-4"
                >
                    <p class="text-xs text-gray-400">
                        Resgatadas
                    </p>

                    <p
                        id="achievements-claimed-count"
                        class="mt-1 text-2xl
                               font-bold text-green-400"
                    >
                        0
                    </p>
                </article>

            </div>


            <!-- Filtro e explicação -->
            <div
                class="flex flex-col gap-3
                       sm:flex-row
                       sm:items-center
                       sm:justify-between"
            >

                <div>
                    <h2 class="text-base font-semibold">
                        Coleção de conquistas
                    </h2>

                    <p class="mt-1 text-xs text-gray-500">
                        Desbloqueie marcos e resgate suas recompensas.
                    </p>
                </div>

                <select
                    id="achievements-filter"
                    class="w-full rounded-lg
                           border border-game-edge2
                           bg-game-raise
                           px-3 py-2
                           text-sm text-white
                           focus:border-purple-500
                           focus:outline-none
                           sm:w-auto"
                >
                    <option value="ALL">
                        Todas
                    </option>

                    <option value="CLAIMABLE">
                        Disponíveis para resgate
                    </option>

                    <option value="UNLOCKED">
                        Desbloqueadas
                    </option>

                    <option value="CLAIMED">
                        Resgatadas
                    </option>

                    <option value="LOCKED">
                        Bloqueadas
                    </option>
                </select>

            </div>


            <!-- Lista -->
            <div
                id="achievements-list"
                class="grid grid-cols-1
                       gap-4 lg:grid-cols-2"
            ></div>


            <!-- Lista vazia -->
            <div
                id="achievements-empty"
                class="hidden py-16 text-center"
            >
                <div
                    class="
                        mx-auto
                        mb-4
                        flex
                        h-14
                        w-14
                        items-center
                        justify-center
                        rounded-2xl
                        bg-yellow-500/10
                        text-yellow-400
                    "
                    aria-hidden="true"
                >
                    ${icon(
                        "award",
                        "h-7 w-7"
                    )}
                </div>

                <h2 class="font-semibold">
                    Nenhuma conquista encontrada
                </h2>

                <p class="mt-1 text-sm text-gray-500">
                    Não há conquistas que correspondam ao filtro selecionado.
                </p>
            </div>

        </section>
    `;

}


/**
 * ============================================================
 * HELPERS
 * ============================================================
 */

function findAchievementById(achievementId) {

    return achievementsCache.find(
        (achievement) =>
            achievement.achievement_id === achievementId
    ) || null;

}


/**
 * Renderiza a lista conforme o filtro atual.
 */
function renderFilteredAchievements(elements) {

    const selectedFilter =
        getSelectedAchievementFilter(elements);

    const filteredAchievements =
        filterAchievements(
            achievementsCache,
            selectedFilter
        );

    renderAchievements(
        elements,
        filteredAchievements
    );

    /*
     * O resumo deve refletir a coleção completa,
     * não somente o resultado filtrado.
     */
    const totalElement =
        document.getElementById(
            "achievements-total-count"
        );

    const unlockedElement =
        document.getElementById(
            "achievements-unlocked-count"
        );

    const claimableElement =
        document.getElementById(
            "achievements-claimable-count"
        );

    const claimedElement =
        document.getElementById(
            "achievements-claimed-count"
        );

    if (totalElement) {
        totalElement.textContent =
            String(achievementsCache.length);
    }

    if (unlockedElement) {
        unlockedElement.textContent =
            String(
                achievementsCache.filter(
                    (achievement) =>
                        achievement.is_unlocked === true
                ).length
            );
    }

    if (claimableElement) {
        claimableElement.textContent =
            String(
                achievementsCache.filter(
                    (achievement) =>
                        achievement.claimable === true
                ).length
            );
    }

    if (claimedElement) {
        claimedElement.textContent =
            String(
                achievementsCache.filter(
                    (achievement) =>
                        achievement.claimed === true
                ).length
            );
    }

}


/**
 * ============================================================
 * CARREGAMENTO
 * ============================================================
 */

async function loadAchievements(elements) {

    showAchievementsLoading(elements);

    try {

        const response =
            await getAchievements();

        if (!response.success) {

            showAchievementsError(
                elements,
                response.data?.message ||
                "Não foi possível carregar suas conquistas."
            );

            return;

        }

        achievementsCache =
            response.data;

        updateAchievementBadgesFromList(
            achievementsCache
        );    

        renderFilteredAchievements(
            elements
        );

    } catch (error) {

        console.error(
            "Erro inesperado ao carregar conquistas:",
            error
        );

        showAchievementsError(
            elements,
            "Ocorreu um erro inesperado ao carregar as conquistas."
        );

    }

}

/**
 * Monta o texto das recompensas efetivamente recebidas.
 */
function buildClaimRewardsMessage(
    claim
) {

    const rewardParts = [];

    const xpAwarded =
        Number(
            claim?.xp_awarded
        ) || 0;

    const pointsAwarded =
        Number(
            claim?.points_awarded
        ) || 0;

    const shieldsAwarded =
        Number(
            claim?.streak_shields_awarded
        ) || 0;

    const availableShields =
        Number(
            claim?.available_streak_shields
        ) || 0;

    if (xpAwarded > 0) {

        rewardParts.push(
            `${xpAwarded} XP`
        );

    }

    if (pointsAwarded > 0) {

        rewardParts.push(
            `${pointsAwarded} pontos`
        );

    }

    if (shieldsAwarded > 0) {

        rewardParts.push(
            shieldsAwarded === 1
                ? "🛡️ 1 Escudo de Sequência"
                : `🛡️ ${shieldsAwarded} Escudos de Sequência`
        );

    }

    let message =
        rewardParts.length > 0
            ? `Você recebeu ${rewardParts.join(", ")}.`
            : "A recompensa foi resgatada.";

    if (shieldsAwarded > 0) {

        message +=
            ` Saldo de escudos: ` +
            `${availableShields}/3.`;

    }

    return message;

}


/**
 * ============================================================
 * RESGATE DE RECOMPENSA
 * ============================================================
 */

async function handleClaimAchievement(
    achievementId,
    button
) {

    const achievement =
        findAchievementById(
            achievementId
        );

    if (!achievement) {

        showErrorToast(
            "A conquista não foi encontrada."
        );

        return;

    }

    if (!achievement.claimable) {

        showWarningToast(
            "Esta conquista não possui uma recompensa disponível para resgate.",
            "Resgate indisponível"
        );

        return;

    }

    const confirmed =
        await confirmAction({
            title: "Resgatar recompensa",
            message:
                `Deseja resgatar a recompensa da conquista "${achievement.title}"?`,
            confirmText: "Resgatar",
            cancelText: "Cancelar",
            icon: "gift",
            variant: "primary"
        });

    if (!confirmed) {
        return;
    }

    setClaimButtonLoading(
        button,
        true
    );

    try {

        const response =
            await claimAchievement(
                achievementId
            );

        if (!response.success) {

            showErrorToast(
                response.data?.message ||
                "Não foi possível resgatar a recompensa."
            );

            return;

        }

        const claim =
            response.data;

        /*
         * Atualiza a conquista resgatada no cache.
         */
        achievementsCache =
            achievementsCache.map(
                (cachedAchievement) => {

                    if (
                        cachedAchievement.achievement_id !==
                        achievementId
                    ) {
                        return cachedAchievement;
                    }

                    return {
                        ...cachedAchievement,
                        claimed: true,
                        claimable: false,
                        claimed_at:
                            claim.claimed_at,
                        notification_seen: true
                    };

                }
            );


        /*
         * Novas conquistas podem ter sido desbloqueadas
         * pelo XP, nível ou pontos recebidos no resgate.
         */
        const unlockedAchievements =
            Array.isArray(
                claim.achievements_unlocked
            )
                ? claim.achievements_unlocked
                : [];

        if (unlockedAchievements.length > 0) {

            const unlockedIds =
                new Set(
                    unlockedAchievements.map(
                        (item) =>
                            item.achievement_id
                    )
                );

            achievementsCache =
                achievementsCache.map(
                    (cachedAchievement) => {

                        if (
                            !unlockedIds.has(
                                cachedAchievement.achievement_id
                            )
                        ) {
                            return cachedAchievement;
                        }

                        const unlocked =
                            unlockedAchievements.find(
                                (item) =>
                                    item.achievement_id ===
                                    cachedAchievement.achievement_id
                            );

                        return {
                            ...cachedAchievement,
                            is_unlocked: true,
                            achieved_at:
                                unlocked.achieved_at,
                            claimed: false,
                            claimed_at: null,
                            claimable: true,
                            notification_seen: false,
                            progress_percent: 100
                        };

                    }
                );

        }

        updateAchievementBadgesFromList(
            achievementsCache
        );


        renderFilteredAchievements(
            getAchievementsElements()
        );


        showSuccessToast(
            buildClaimRewardsMessage(
                claim
            ),
            "Recompensa resgatada"
        );

        const discardedShields =
            Number(
                claim.streak_shields_discarded
            ) || 0;

        if (discardedShields > 0) {

            showWarningToast(
                discardedShields === 1
                    ? "Você já possui o limite de 3 escudos. O escudo excedente não pôde ser armazenado."
                    : `Você já possui o limite de 3 escudos. ` +
                      `${discardedShields} escudos excedentes não puderam ser armazenados.`,
                "Limite de escudos atingido"
            );

        }


        if (
            claim.xp_awarded <
            claim.base_xp_reward
        ) {

            showWarningToast(
                "Parte do XP não foi concedida porque você atingiu o limite diário.",
                "Limite diário de XP"
            );

        }


        if (claim.leveled_up) {

            showLevelUpToast(
                claim.current_level
            );

        }


        unlockedAchievements.forEach(
            (unlockedAchievement, index) => {

                window.setTimeout(
                    () => {

                        showAchievementUnlockedToast(
                            unlockedAchievement
                        );

                    },
                    index * 700
                );

            }
        );

    } catch (error) {

        console.error(
            "Erro inesperado ao resgatar conquista:",
            error
        );

        showErrorToast(
            "Ocorreu um erro inesperado ao resgatar a recompensa."
        );

    } finally {

        /*
         * O card pode ter sido recriado pelo render.
         * Só restauramos o botão antigo caso ainda esteja no DOM.
         */
        if (button?.isConnected) {

            setClaimButtonLoading(
                button,
                false
            );

        }

    }

}


/**
 * ============================================================
 * EVENTOS
 * ============================================================
 */

function setupAchievementsEvents(elements) {

    bindAchievementActions(
        elements,
        {
            onClaim:
                handleClaimAchievement,
            onTitle: async (title, button) => {
                button.disabled = true;
                const r = await setTitle(title);
                if (!r.success) {
                    showErrorToast(r.data?.message || "Não foi possível trocar o título.");
                    button.disabled = false;
                    return;
                }
                await refreshCharacter();
                showSuccessToast(title ? `Agora você é “${title}”.` : "Título tirado.");
                renderFilteredAchievements(elements);
            }
        }
    );

    bindAchievementsFilter(
        elements,
        () => {

            renderFilteredAchievements(
                elements
            );

        }
    );

    bindAchievementsRetry(
        elements,
        () => {

            loadAchievements(
                elements
            );

        }
    );

}


/**
 * ============================================================
 * INICIALIZAÇÃO DA ROTA
 * ============================================================
 */

export async function initAchievementsPage(
    container
) {

    if (!container) {

        throw new Error(
            "O container da página de Conquistas não foi informado."
        );

    }

    container.innerHTML =
        getAchievementsPageTemplate();

    let elements;

    try {

        elements =
            getAchievementsElements();

    } catch (error) {

        console.error(
            "Não foi possível inicializar a página de Conquistas:",
            error
        );

        return;

    }

    setupAchievementsEvents(
        elements
    );

    await loadAchievements(
        elements
    );

}