/**
 * ============================================================
 * Daily Level Up
 * Página de Recompensas
 * ============================================================
 */

import {
    getRewards,
    getHiddenRewards,
    createReward,
    updateReward,
    deleteReward,
    hideReward,
    restoreReward,
    redeemReward,
    getRewardLocks,
    setRewardAttribute,
    withAttributeLock
} from "../services/rewards.service.js";

import {
    getRewardsElements,
    showRewardsLoading,
    showRewardsError,
    renderRewards,
    getSelectedRewardFilter,
    filterRewards,
    getRewardModalTemplate,
    getRewardModalElements,
    openRewardModal,
    closeRewardModal,
    showRewardFormError,
    setRewardFormSubmitting,
    bindRewardActions,
    bindRewardModal,
    getHiddenRewardsModalTemplate,
    getHiddenRewardsModalElements,
    openHiddenRewardsModal,
    closeHiddenRewardsModal,
    renderHiddenRewards,
    showHiddenRewardsLoading,
    showHiddenRewardsError,
    bindHiddenRewardsModal,
    setRestoreRewardLoading
} from "../ui/rewards.ui.js";

import {
    confirmAction
} from "../ui/confirm.ui.js";

import { getPoints } from "../services/today.service.js";
import { formatNumber } from "../shared/format.js";

import {
    showSuccessToast,
    showErrorToast,
    showWarningToast,
    showAchievementUnlockedToast
} from "../ui/toast.ui.js";

import {
    openActionSheet
} from "../ui/action-sheet.ui.js";

import {
    showFab
} from "../ui/fab.ui.js";

import {
    icon
} from "../ui/icons.ui.js";


let rewardsCache = [];
let rewardModalElements = null;
let hiddenRewardsCache = [];
let hiddenRewardsModalElements = null;

async function loadHiddenRewards() {

    if (!hiddenRewardsModalElements) {
        return;
    }

    showHiddenRewardsLoading(
        hiddenRewardsModalElements
    );

    try {

        const response =
            await getHiddenRewards();

        if (!response.success) {

            showHiddenRewardsError(
                hiddenRewardsModalElements,
                response.data?.message ||
                "Não foi possível carregar as recompensas ocultas."
            );

            return;

        }

        hiddenRewardsCache =
            response.data;

        renderHiddenRewards(
            hiddenRewardsModalElements,
            hiddenRewardsCache
        );

    } catch (error) {

        console.error(
            "Erro ao carregar recompensas ocultas:",
            error
        );

        showHiddenRewardsError(
            hiddenRewardsModalElements,
            "Ocorreu um erro inesperado ao carregar as recompensas ocultas."
        );

    }

}


async function handleOpenHiddenRewards() {

    openHiddenRewardsModal(
        hiddenRewardsModalElements
    );

    await loadHiddenRewards();

}


async function handleRestoreReward(
    rewardId,
    button
) {

    const hiddenReward =
        hiddenRewardsCache.find(
            (reward) =>
                reward.reward_id === rewardId
        );

    if (!hiddenReward) {

        showErrorToast(
            "A recompensa oculta não foi encontrada."
        );

        return;

    }

    const confirmed =
        await confirmAction({
            title: "Restaurar recompensa",
            message:
                `Deseja restaurar "${hiddenReward.title}" ao seu catálogo?`,
            confirmText: "Restaurar",
            cancelText: "Cancelar",
            icon: "eye",
            variant: "primary"
        });

    if (!confirmed) {
        return;
    }

    setRestoreRewardLoading(
        button,
        true
    );

    try {

        const response =
            await restoreReward(rewardId);

        if (!response.success) {

            showErrorToast(
                response.data?.message ||
                "Não foi possível restaurar a recompensa."
            );

            return;

        }

        hiddenRewardsCache =
            hiddenRewardsCache.filter(
                (reward) =>
                    reward.reward_id !== rewardId
            );

        renderHiddenRewards(
            hiddenRewardsModalElements,
            hiddenRewardsCache
        );

        /*
         * Recarrega o catálogo para receber o objeto completo
         * com saldo, nível e disponibilidade.
         */
        await loadRewards(
            getRewardsElements()
        );

        showSuccessToast(
            `A recompensa "${response.data.title}" voltou ao catálogo.`,
            "Recompensa restaurada"
        );

    } catch (error) {

        console.error(
            "Erro ao restaurar recompensa:",
            error
        );

        showErrorToast(
            "Ocorreu um erro inesperado ao restaurar a recompensa."
        );

    } finally {

        if (button?.isConnected) {

            setRestoreRewardLoading(
                button,
                false
            );

        }

    }

}

/**
 * ============================================================
 * TEMPLATE
 * ============================================================
 */

function getRewardsPageTemplate() {

    return `
        <section
            id="rewards-loading"
            class="min-h-[60vh]
                   flex flex-col
                   items-center justify-center gap-4"
        >
            <div class="spinner"></div>

            <p class="text-sm text-gray-500">
                Carregando recompensas...
            </p>
        </section>


        <section
            id="rewards-error"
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
                    Não foi possível carregar as recompensas
                </h2>

                <p
                    id="rewards-error-message"
                    class="mt-2 text-sm text-gray-400"
                ></p>

                <button
                    type="button"
                    id="rewards-retry-btn"
                    class="mt-5 rounded-lg
                           bg-purple-600 px-5 py-2.5
                           text-sm font-semibold"
                >
                    Tentar novamente
                </button>
            </div>
        </section>


        <section
            id="rewards-content"
            class="hidden space-y-5"
        >

            <div
                data-onboarding-target="rewards-summary"
                class="grid grid-cols-2
                       gap-3 lg:grid-cols-4"
            >

                <article
                    class="rounded-xl
                           border border-game-edge
                           bg-game-panel p-4"
                >
                    <p class="text-xs text-gray-400">
                        ⭐ Seus pontos
                    </p>

                    <p
                        id="rewards-user-points"
                        class="mt-1 text-2xl
                               font-bold text-yellow-400"
                    >
                        0
                    </p>
                </article>

                <article
                    class="hidden sm:block rounded-xl
                           border border-game-edge
                           bg-game-panel p-4"
                >
                    <p class="text-xs text-gray-400">
                        Recompensas
                    </p>

                    <p
                        id="rewards-total-count"
                        class="mt-1 text-2xl font-bold"
                    >
                        0
                    </p>
                </article>

                <article
                    class="hidden sm:block rounded-xl
                           border border-game-edge
                           bg-game-panel p-4"
                >
                    <p class="text-xs text-gray-400">
                        Personalizadas
                    </p>

                    <p
                        id="rewards-custom-count"
                        class="mt-1 text-2xl
                               font-bold text-purple-400"
                    >
                        0
                    </p>
                </article>

                <article
                    class="rounded-xl
                           border border-game-edge
                           bg-game-panel p-4"
                >
                    <p class="text-xs text-gray-400">
                        Disponíveis
                    </p>

                    <p
                        id="rewards-available-count"
                        class="mt-1 text-2xl
                               font-bold text-green-400"
                    >
                        0
                    </p>
                </article>

            </div>


            <div
                class="flex flex-col gap-3
                       sm:flex-row
                       sm:items-center
                       sm:justify-between"
            >

                <div>
                    <h2 class="font-semibold">
                        Catálogo de recompensas
                    </h2>

                    <p class="mt-1 text-xs text-gray-500">
                        Troque seus pontos por momentos que valorizem seu esforço.
                    </p>

                    <p class="mt-1 text-xs text-gray-500" data-currency-note>
                        ⭐ Pontos vêm só de tarefas concluídas e compram recompensas da vida real.
                        🪙 Ouro (expedição, missões e baú) fica no jogo e não compra recompensas.
                    </p>
                </div>

                <select
                    id="rewards-filter"
                    class="rounded-lg
                           border border-game-edge2
                           bg-game-raise
                           px-3 py-2 text-sm"
                >
                    <option value="ALL">
                        Todas
                    </option>

                    <option value="AVAILABLE">
                        Disponíveis
                    </option>

                    <option value="CUSTOM">
                        Personalizadas
                    </option>

                    <option value="PREDEFINED">
                        Predefinidas
                    </option>

                    <option value="LOCKED">
                        Bloqueadas por nível
                    </option>
                </select>

            </div>


            <div
                id="rewards-list"
                class="grid grid-cols-1
                       gap-4 lg:grid-cols-2"
            ></div>


            <div
                id="rewards-empty"
                class="hidden py-16 text-center"
            >
                <span
                    class="
                        flex
                        items-center
                        justify-center
                        text-purple-400
                        group-hover:scale-110
                        transition
                    "
                    aria-hidden="true"
                >
                    ${icon(
                        "gift",
                        "h-6 w-6"
                    )}
                </span>

                <h2 class="font-semibold">
                    Nenhuma recompensa encontrada
                </h2>

                <p class="mt-1 text-sm text-gray-500">
                    Crie uma recompensa personalizada ou altere o filtro.
                </p>
            </div>

        </section>

        ${getRewardModalTemplate()}
        ${getHiddenRewardsModalTemplate()}
    `;

}


/**
 * ============================================================
 * HELPERS
 * ============================================================
 */

function findRewardById(rewardId) {

    return rewardsCache.find(
        (reward) =>
            reward.reward_id === rewardId
    ) || null;

}


function renderFilteredRewards(elements) {

    const filtered =
        filterRewards(
            rewardsCache,
            getSelectedRewardFilter(elements)
        );

    renderRewards(
        elements,
        filtered,
        rewardsCache
    );

}


function synchronizeUserPoints(
    newPoints
) {

    rewardsCache =
        rewardsCache.map(
            (reward) => ({
                ...reward,

                user_points:
                    newPoints,

                has_enough_points:
                    newPoints >= reward.points_cost,

                can_redeem:
                    reward.is_active === true &&
                    reward.meets_level_requirement === true &&
                    reward.attribute_locked !== true &&
                    newPoints >= reward.points_cost
            })
        );

}


/**
 * ============================================================
 * CARREGAMENTO
 * ============================================================
 */

async function loadRewards(elements) {

    showRewardsLoading(elements);

    const [response, locks] =
        await Promise.all([getRewards(), getRewardLocks()]);

    if (!response.success) {

        showRewardsError(
            elements,
            response.data?.message
        );

        return;

    }

    rewardsCache =
        response.data.map((reward) => withAttributeLock(reward, locks));

    renderFilteredRewards(elements);

    // O saldo vem dentro de cada recompensa; com o catálogo vazio, busca no painel.
    if (rewardsCache.length === 0 && elements.pointsDisplay) {
        const points = await getPoints().catch(() => null);
        if (points !== null) elements.pointsDisplay.textContent = formatNumber(points);
    }

}


/**
 * ============================================================
 * CRIAÇÃO / EDIÇÃO
 * ============================================================
 */

async function handleSaveReward(formData) {

    setRewardFormSubmitting(
        rewardModalElements,
        true
    );

    try {

        const isEditing =
            Boolean(formData.rewardId);

        const response =
            isEditing
                ? await updateReward(
                    formData.rewardId,
                    formData
                )
                : await createReward(
                    formData
                );

        if (!response.success) {
            showRewardFormError(rewardModalElements, response.data?.message);
            return;
        }

        // O atributo exigido é gravado à parte (migração 015).
        if (formData.requiredAttribute || isEditing) {
            const lock = await setRewardAttribute(response.data.reward_id, formData.requiredAttribute, formData.requiredAttributeLevel);
            if (!lock.success && lock.status !== 404) {
                showRewardFormError(rewardModalElements, lock.data?.message);
                return;
            }
        }
        response.data = withAttributeLock(response.data, await getRewardLocks());

        if (isEditing) {

            rewardsCache =
                rewardsCache.map(
                    (reward) =>
                        reward.reward_id ===
                        response.data.reward_id
                            ? response.data
                            : reward
                );

        } else {

            rewardsCache = [
                response.data,
                ...rewardsCache
            ];

        }

        closeRewardModal(
            rewardModalElements
        );

        renderFilteredRewards(
            getRewardsElements()
        );

        showSuccessToast(
            isEditing
                ? "A recompensa foi atualizada."
                : "A recompensa foi criada.",
            isEditing
                ? "Recompensa atualizada"
                : "Recompensa criada"
        );

    } catch (error) {

        console.error(error);

        showRewardFormError(
            rewardModalElements,
            "Ocorreu um erro inesperado."
        );

    } finally {

        setRewardFormSubmitting(
            rewardModalElements,
            false
        );

    }

}


/**
 * ============================================================
 * RESGATE
 * ============================================================
 */

async function handleRedeemReward(rewardId) {

    const reward =
        findRewardById(rewardId);

    if (!reward) {
        return;
    }

    const confirmed =
        await confirmAction({
            title: "Resgatar recompensa",
            message:
                `Deseja gastar ${reward.points_cost} pontos para resgatar "${reward.title}"?`,
            confirmText: "Resgatar",
            icon: "gift",
            variant: "primary"
        });

    if (!confirmed) {
        return;
    }

    const response =
        await redeemReward(rewardId);

    if (!response.success) {

        showErrorToast(
            response.data?.message ||
            "Não foi possível resgatar a recompensa."
        );

        return;

    }

    const result =
        response.data;

    synchronizeUserPoints(
        result.remaining_points
    );

    rewardsCache =
        rewardsCache.map(
            (cachedReward) => {

                if (
                    cachedReward.reward_id !==
                    rewardId
                ) {
                    return cachedReward;
                }

                return {
                    ...cachedReward,
                    redemption_count:
                        result.redemption_count,
                    last_redeemed_at:
                        result.purchased_at
                };

            }
        );

    renderFilteredRewards(
        getRewardsElements()
    );

    showSuccessToast(
        `Você gastou ${result.points_spent} pontos. Saldo restante: ${result.remaining_points}.`,
        "Recompensa resgatada"
    );

    const achievements =
        Array.isArray(
            result.achievements_unlocked
        )
            ? result.achievements_unlocked
            : [];

    achievements.forEach(
        (achievement, index) => {

            window.setTimeout(
                () => {
                    showAchievementUnlockedToast(
                        achievement
                    );
                },
                index * 700
            );

        }
    );

}


/**
 * ============================================================
 * EDIÇÃO, EXCLUSÃO E OCULTAÇÃO
 * ============================================================
 */

function handleEditReward(rewardId) {

    const reward =
        findRewardById(rewardId);

    if (!reward?.can_edit) {

        showWarningToast(
            "Esta recompensa não pode ser editada."
        );

        return;

    }

    openRewardModal(
        rewardModalElements,
        reward
    );

}


async function handleDeleteReward(rewardId) {

    const reward =
        findRewardById(rewardId);

    if (!reward) {
        return;
    }

    const confirmed =
        await confirmAction({
            title: "Excluir recompensa",
            message:
                `Deseja excluir a recompensa "${reward.title}"?`,
            confirmText: "Excluir",
            icon: "trash",
            variant: "danger"
        });

    if (!confirmed) {
        return;
    }

    const response =
        await deleteReward(rewardId);

    if (!response.success) {

        showErrorToast(
            response.data?.message
        );

        return;

    }

    rewardsCache =
        rewardsCache.filter(
            (item) =>
                item.reward_id !== rewardId
        );

    renderFilteredRewards(
        getRewardsElements()
    );

    showSuccessToast(
        response.data.deletion_type ===
        "DEACTIVATED"
            ? "A recompensa foi desativada para preservar o histórico."
            : "A recompensa foi excluída.",
        "Recompensa removida"
    );

}


async function handleHideReward(rewardId) {

    const reward =
        findRewardById(rewardId);

    if (!reward) {
        return;
    }

    const confirmed =
        await confirmAction({
            title: "Ocultar recompensa",
            message:
                `Deseja remover "${reward.title}" do seu catálogo?`,
            confirmText: "Ocultar",
            icon: "eye",
            variant: "primary"
        });

    if (!confirmed) {
        return;
    }

    const response =
        await hideReward(rewardId);

    if (!response.success) {

        showErrorToast(
            response.data?.message
        );

        return;

    }

    rewardsCache =
        rewardsCache.filter(
            (item) =>
                item.reward_id !== rewardId
        );

    renderFilteredRewards(
        getRewardsElements()
    );

    showSuccessToast(
        "A recompensa foi ocultada. Ela poderá ser restaurada posteriormente.",
        "Recompensa ocultada"
    );

}


/**
 * ============================================================
 * INICIALIZAÇÃO
 * ============================================================
 */

export async function initRewardsPage(
    container,
    headerAction
) {

    if (!container) {

        throw new Error(
            "O container de Recompensas não foi informado."
        );

    }

    container.innerHTML =
        getRewardsPageTemplate();

    container.classList.add(
        "pb-24"
    );

    if (headerAction) {

        headerAction.innerHTML = `
            <div class="hidden md:flex items-center gap-2">

                <button
                    type="button"
                    id="hidden-rewards-btn"
                    class="rounded-lg
                           bg-game-raise
                           px-4 py-2.5
                           text-sm font-medium
                           text-gray-300 transition
                           hover:bg-game-high"
                >
                    Recompensas ocultas
                </button>

                <button
                    type="button"
                    id="new-reward-btn"
                    class="flex items-center gap-2
                           rounded-lg bg-purple-600
                           px-4 py-2.5
                           text-sm font-semibold
                           hover:bg-purple-700"
                >
                    <span>+</span>
                    <span>Nova recompensa</span>
                </button>

            </div>
        `;

    }

    rewardModalElements =
        getRewardModalElements();

    hiddenRewardsModalElements =
        getHiddenRewardsModalElements();

    const elements =
        getRewardsElements();

    bindRewardActions(
        elements,
        {
            onRedeem:
                handleRedeemReward,

            onEdit:
                handleEditReward,

            onDelete:
                handleDeleteReward,

            onHide:
                handleHideReward
        }
    );

    bindRewardModal(
        rewardModalElements,
        {
            onSubmit:
                handleSaveReward
        }
    );

    bindHiddenRewardsModal(
        hiddenRewardsModalElements,
        {
            onRetry:
                loadHiddenRewards,

            onRestore:
                handleRestoreReward
        }
    );

    elements.newRewardButtons.forEach(
        (button) => {

            button.addEventListener(
                "click",
                () => {

                    openRewardModal(
                        rewardModalElements
                    );

                }
            );

        }
    );

    document
    .getElementById("hidden-rewards-btn")
    ?.addEventListener(
        "click",
        handleOpenHiddenRewards
    );

    elements.filter?.addEventListener(
        "change",
        () => {

            renderFilteredRewards(
                elements
            );

        }
    );

    elements.retryButton?.addEventListener(
        "click",
        () => {

            loadRewards(
                elements
            );

        }
    );
    /*
     * ============================================================
     * FAB (Mobile)
     * ============================================================
     */
    showFab({

        icon: "plus",

        color:"purple",

        ariaLabel: "Ações de recompensas",
        
        container,

        onClick() {

            openActionSheet({

                title: "Recompensas",

                actions: [

                    {

                        icon: "plus",

                        label: "Nova recompensa",

                        onClick() {

                            openRewardModal(
                                rewardModalElements
                            );

                        }

                    },

                    {

                        icon: "eye",

                        label: "Recompensas ocultas",

                        onClick() {

                            handleOpenHiddenRewards();

                        }

                    }

                ]

            });

        }

    });
    

    await loadRewards(elements);

}

