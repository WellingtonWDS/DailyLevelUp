/**
 * ============================================================
 * Daily Level Up
 * Rewards UI
 * ============================================================
 */

import{
    icon
} from "../ui/icons.ui.js"


import { ATTRIBUTES, getAttribute } from "../character/attributes.js";
import { getElement } from "../shared/dom.js";
import { escapeHtml, formatNumber, formatDateTime } from "../shared/format.js";

/**
 * ============================================================
 * ELEMENTOS
 * ============================================================
 */

export function getRewardsElements() {

    const elements = {
        loading:
            getElement("rewards-loading"),

        error:
            getElement("rewards-error"),

        errorMessage:
            getElement("rewards-error-message"),

        retryButton:
            getElement("rewards-retry-btn"),

        content:
            getElement("rewards-content"),

        list:
            getElement("rewards-list"),

        empty:
            getElement("rewards-empty"),

        filter:
            getElement("rewards-filter"),

        pointsDisplay:
            getElement("rewards-user-points"),

        totalCount:
            getElement("rewards-total-count"),

        customCount:
            getElement("rewards-custom-count"),

        availableCount:
            getElement("rewards-available-count"),

        newRewardButtons:
            [
                getElement("new-reward-btn"),
                getElement("new-reward-btn-mobile")
            ].filter(Boolean)
    };

    const required = [
        "loading",
        "error",
        "errorMessage",
        "content",
        "list",
        "empty"
    ];

    const missing =
        required.filter(
            (key) => !elements[key]
        );

    if (missing.length > 0) {

        throw new Error(
            `Elementos obrigatórios de recompensas não encontrados: ${missing.join(", ")}`
        );

    }

    return elements;

}


/**
 * ============================================================
 * ESTADOS DA PÁGINA
 * ============================================================
 */

export function showRewardsLoading(elements) {

    elements.loading.classList.remove("hidden");
    elements.error.classList.add("hidden");
    elements.content.classList.add("hidden");

}


export function showRewardsError(
    elements,
    message
) {

    elements.loading.classList.add("hidden");
    elements.content.classList.add("hidden");

    elements.errorMessage.textContent =
        message ||
        "Não foi possível carregar as recompensas.";

    elements.error.classList.remove("hidden");
    elements.error.classList.add("flex");

}


export function showRewardsContent(elements) {

    elements.loading.classList.add("hidden");

    elements.error.classList.add("hidden");
    elements.error.classList.remove("flex");

    elements.content.classList.remove("hidden");

}


/**
 * ============================================================
 * FILTROS E RESUMO
 * ============================================================
 */

export function getSelectedRewardFilter(elements) {

    return elements.filter?.value || "ALL";

}


export function filterRewards(
    rewards,
    selectedFilter
) {

    switch (selectedFilter) {

        case "CUSTOM":
            return rewards.filter(
                (reward) =>
                    reward.is_custom === true
            );

        case "PREDEFINED":
            return rewards.filter(
                (reward) =>
                    reward.is_custom !== true
            );

        case "AVAILABLE":
            return rewards.filter(
                (reward) =>
                    reward.can_redeem === true
            );

        case "LOCKED":
            return rewards.filter(
                (reward) =>
                    reward.meets_level_requirement !== true
            );

        default:
            return rewards;

    }

}


export function updateRewardsSummary(
    elements,
    rewards
) {

    const firstReward =
        rewards[0] || null;

    const userPoints =
        firstReward?.user_points || 0;

    const customCount =
        rewards.filter(
            (reward) =>
                reward.is_custom === true
        ).length;

    const availableCount =
        rewards.filter(
            (reward) =>
                reward.can_redeem === true
        ).length;

    if (elements.pointsDisplay) {

        elements.pointsDisplay.textContent =
            formatNumber(userPoints);

    }

    if (elements.totalCount) {

        elements.totalCount.textContent =
            formatNumber(rewards.length);

    }

    if (elements.customCount) {

        elements.customCount.textContent =
            formatNumber(customCount);

    }

    if (elements.availableCount) {

        elements.availableCount.textContent =
            formatNumber(availableCount);

    }

}


/**
 * ============================================================
 * CARDS
 * ============================================================
 */

function createRewardCard(reward) {

    const title =
        escapeHtml(reward.title);

    const description =
        escapeHtml(reward.description);

    const category =
        escapeHtml(
            reward.category || "GERAL"
        );

    const typeLabel =
        reward.is_custom
            ? "Personalizada"
            : "Predefinida";

    let statusText;
    let statusClasses;

    if (reward.attribute_locked) {

        statusText =
            `Libera com ${getAttribute(reward.required_attribute).label} ${reward.required_attribute_level} (você: ${reward.attribute_current})`;

        statusClasses =
            "border-amber-500/30 bg-amber-500/10 text-amber-300";

    } else if (!reward.meets_level_requirement) {

        statusText =
            `Requer nível ${reward.minimum_level}`;

        statusClasses =
            "border-red-500/30 bg-red-500/10 text-red-300";

    } else if (!reward.has_enough_points) {

        statusText =
            "Pontos insuficientes";

        statusClasses =
            "border-orange-500/30 bg-orange-500/10 text-orange-300";

    } else {

        statusText =
            "Disponível";

        statusClasses =
            "border-green-500/30 bg-green-500/10 text-green-300";

    }

    const redeemButton =
        reward.can_redeem
            ? `
                <button
                    type="button"
                    data-action="redeem-reward"
                    data-reward-id="${reward.reward_id}"
                    class="flex-1 rounded-lg
                           bg-purple-600 px-4 py-2.5
                           text-sm font-semibold text-white
                           transition hover:bg-purple-700"
                >
                    Resgatar
                </button>
            `
            : `
                <button
                    type="button"
                    disabled
                    class="flex-1 cursor-not-allowed
                           rounded-lg bg-game-raise
                           px-4 py-2.5
                           text-sm font-medium
                           text-gray-600"
                >
                    Indisponível
                </button>
            `;

    let managementActions = "";

    if (reward.can_edit) {

        managementActions += `
            <button
                type="button"
                data-action="edit-reward"
                data-reward-id="${reward.reward_id}"
                class="rounded-lg
                       bg-game-raise
                       px-3 py-2.5
                       text-sm text-gray-300
                       transition hover:bg-game-high"
                aria-label="Editar recompensa"
            >
                ${icon(
                    "edit",
                    "h-4 w-4"
                )}
            </button>
        `;

    }

    if (reward.can_delete) {

        managementActions += `
            <button
                type="button"
                data-action="delete-reward"
                data-reward-id="${reward.reward_id}"
                class="rounded-lg
                       bg-red-500/10
                       px-3 py-2.5
                       text-sm text-red-400
                       transition hover:bg-red-500/20"
                aria-label="Excluir recompensa"
            >
                ${icon(
                    "trash",
                    "h-4 w-4"
                )}
            </button>
        `;

    }

    if (reward.can_hide) {

        managementActions += `
            <button
                type="button"
                data-action="hide-reward"
                data-reward-id="${reward.reward_id}"
                class="
                    rounded-lg
                    bg-game-raise
                    px-3
                    py-2.5
                    text-gray-400
                    transition
                    hover:bg-game-high
                "
                aria-label="Ocultar recompensa"
            >
                ${icon(
                    "eyeOff",
                    "h-4 w-4"
                )}
            </button>
        `;

    }

    return `
        <article
            class="rounded-2xl
                   border border-game-edge
                   bg-game-panel
                   p-5 transition
                   hover:border-purple-500/30"
            data-reward-card="${reward.reward_id}"
        >

            <div
                class="flex items-start
                       justify-between gap-4"
            >

                <div class="flex min-w-0 gap-3">

                    <div
                        class="
                            flex
                            h-12
                            w-12
                            flex-shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            bg-purple-500/10
                            text-purple-400
                        "
                        aria-hidden="true"
                    >
                        ${icon(
                            "gift",
                            "h-6 w-6"
                        )}
                    </div>

                    <div class="min-w-0">

                        <h3
                            class="text-base
                                   font-semibold text-white"
                        >
                            ${title}
                        </h3>

                        ${description ? `<p
                            class="mt-1 text-xs
                                   leading-relaxed
                                   text-gray-400"
                        >
                            ${description}
                        </p>` : ""}

                    </div>

                </div>

                <span
                    class="flex-shrink-0
                           rounded-full
                           border border-purple-500/20
                           bg-purple-500/10
                           px-2 py-1
                           text-[11px] text-purple-300"
                >
                    ${typeLabel}
                </span>

            </div>

            <div
                class="mt-4 flex flex-wrap gap-2"
            >

                <span
                    class="
                        inline-flex
                        items-center
                        gap-1.5
                        rounded-full
                        border
                        border-yellow-500/20
                        bg-yellow-500/10
                        px-2
                        py-1
                        text-xs
                        font-medium
                        text-yellow-300
                    "
                >
                    ${icon(
                        "points",
                        "h-3.5 w-3.5"
                    )}

                    <span>
                        ${formatNumber(reward.points_cost)} pontos
                    </span>
                </span>

                <span
                    class="rounded-full
                           border border-game-edge2
                           bg-game-raise
                           px-2 py-1
                           text-xs text-gray-400"
                >
                    ${category}
                </span>

                <span
                    class="rounded-full border
                           px-2 py-1 text-xs
                           ${statusClasses}"
                >
                    ${statusText}
                </span>

            </div>

            ${
                Number(reward.redemption_count || 0) > 0
                    ? `
                        <div
                            class="mt-4 rounded-lg
                                   bg-black/10 px-3 py-2"
                        >
                            <p class="text-xs text-gray-500">
                                Resgatada
                                ${formatNumber(reward.redemption_count)}
                                vez${Number(reward.redemption_count) === 1 ? "" : "es"}.
                            </p>

                            <p class="mt-1 text-[11px] text-gray-600">
                                Último resgate:
                                ${formatDateTime(reward.last_redeemed_at)}
                            </p>
                        </div>
                    `
                    : ""
            }

            <div
                class="mt-5 flex gap-2"
            >
                ${redeemButton}
                ${managementActions}
            </div>

        </article>
    `;

}


export function renderRewards(
    elements,
    rewards,
    fullRewards = rewards
) {

    showRewardsContent(elements);

    updateRewardsSummary(
        elements,
        fullRewards
    );

    if (
        !Array.isArray(rewards) ||
        rewards.length === 0
    ) {

        elements.list.innerHTML = "";

        elements.list.classList.add("hidden");
        elements.empty.classList.remove("hidden");

        return;

    }

    elements.empty.classList.add("hidden");
    elements.list.classList.remove("hidden");

    elements.list.innerHTML =
        rewards
            .map(createRewardCard)
            .join("");

}


/**
 * ============================================================
 * MODAL DE CRIAÇÃO / EDIÇÃO
 * ============================================================
 */

export function getRewardModalTemplate() {

    return `
        <div
            id="reward-form-modal"
            class="hidden fixed inset-0 z-50
                   items-end justify-center
                   bg-black/70 px-4
                   sm:items-center"
            role="dialog"
            aria-modal="true"
        >

            <div
                class="w-full max-w-lg
                       rounded-t-2xl sm:rounded-2xl
                       border border-game-edge
                       bg-game-panel
                       p-5 sm:p-6"
            >

                <div
                    class="flex items-start
                           justify-between gap-4"
                >

                    <div>
                        <h2
                            id="reward-modal-title"
                            class="text-lg font-semibold"
                        >
                            Nova recompensa
                        </h2>

                        <p class="mt-1 text-xs text-gray-500">
                            Crie um incentivo que faça sentido para você.
                        </p>
                    </div>

                    <button
                        type="button"
                        id="reward-modal-close"
                        class="flex h-9 w-9
                               items-center justify-center
                               rounded-full bg-game-raise
                               text-gray-400"
                    >
                        ${icon(
                            "close",
                            "h-4 w-4"
                        )}
                    </button>

                </div>

                <div
                    id="reward-form-error"
                    class="hidden mt-4
                           rounded-lg
                           border border-red-500/30
                           bg-red-500/10
                           px-3 py-2
                           text-sm text-red-400"
                ></div>

                <form
                    id="reward-form"
                    class="mt-5 space-y-4"
                    novalidate
                >

                    <input
                        type="hidden"
                        id="reward-form-id"
                    >

                    <div>
                        <label
                            for="reward-form-title"
                            class="mb-1 block
                                   text-xs text-gray-400"
                        >
                            Título
                        </label>

                        <input
                            type="text"
                            id="reward-form-title"
                            minlength="3"
                            maxlength="100"
                            required
                            class="w-full rounded-lg
                                   border border-game-edge2
                                   bg-game-raise
                                   px-3 py-2.5
                                   text-sm text-white
                                   focus:border-purple-500
                                   focus:outline-none"
                        >
                    </div>

                    <div>
                        <label
                            for="reward-form-description"
                            class="mb-1 block
                                   text-xs text-gray-400"
                        >
                            Descrição <span class="text-gray-500">(opcional)</span>
                        </label>

                        <textarea
                            id="reward-form-description"
                            rows="3"
                            class="w-full resize-none
                                   rounded-lg
                                   border border-game-edge2
                                   bg-game-raise
                                   px-3 py-2.5
                                   text-sm text-white
                                   focus:border-purple-500
                                   focus:outline-none"
                        ></textarea>
                    </div>

                    <div
                        class="grid grid-cols-1
                               gap-3 sm:grid-cols-2"
                    >

                        <div>
                            <label
                                for="reward-form-cost"
                                class="mb-1 block
                                       text-xs text-gray-400"
                            >
                                Custo em pontos
                            </label>

                            <input
                                type="number"
                                id="reward-form-cost"
                                min="1"
                                placeholder="Ex.: 50"
                                required
                                class="w-full rounded-lg
                                       border border-game-edge2
                                       bg-game-raise
                                       px-3 py-2.5
                                       text-sm text-white"
                            >
                        </div>

                        <div>
                            <label
                                for="reward-form-level"
                                class="mb-1 block
                                       text-xs text-gray-400"
                            >
                                Nível mínimo
                            </label>

                            <input
                                type="number"
                                id="reward-form-level"
                                min="1"
                                max="100"
                                value="1"
                                required
                                class="w-full rounded-lg
                                       border border-game-edge2
                                       bg-game-raise
                                       px-3 py-2.5
                                       text-sm text-white"
                            >
                        </div>

                    </div>

                    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label for="reward-form-attribute" class="mb-1 block text-xs text-gray-400">Libera com o atributo</label>
                            <select id="reward-form-attribute" class="w-full rounded-lg border border-game-edge2 bg-game-raise px-3 py-2.5 text-sm text-white">
                                <option value="">Nenhum</option>
                                ${ATTRIBUTES.map((a) => `<option value="${a.key}">${a.emoji} ${a.label}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label for="reward-form-attribute-level" class="mb-1 block text-xs text-gray-400">no nível</label>
                            <input type="number" id="reward-form-attribute-level" min="1" max="100" value="10" class="w-full rounded-lg border border-game-edge2 bg-game-raise px-3 py-2.5 text-sm text-white">
                        </div>
                    </div>

                    <div
                        class="grid grid-cols-1
                               gap-3 sm:grid-cols-2"
                    >

                        <div class="sm:col-span-2">
                            <label
                                for="reward-form-category"
                                class="mb-1 block
                                       text-xs text-gray-400"
                            >
                                Categoria <span class="text-gray-500">(opcional)</span>
                            </label>

                            <input
                                type="text"
                                id="reward-form-category"
                                placeholder="Ex.: Lazer"
                                class="w-full rounded-lg
                                       border border-game-edge2
                                       bg-game-raise
                                       px-3 py-2.5
                                       text-sm text-white"
                            >
                        </div>

                        <div class="hidden">
                            <label
                                for="reward-form-type"
                                class="mb-1 block
                                       text-xs text-gray-400"
                            >
                                Tipo
                            </label>

                            <input
                                type="text"
                                id="reward-form-type"
                                placeholder="Ex.: PERSONAL"
                                class="w-full rounded-lg
                                       border border-game-edge2
                                       bg-game-raise
                                       px-3 py-2.5
                                       text-sm text-white"
                            >
                        </div>

                    </div>

                    <div
                        class="flex flex-col-reverse
                               gap-3 pt-2 sm:flex-row"
                    >

                        <button
                            type="button"
                            id="reward-form-cancel"
                            class="flex-1 rounded-lg
                                   bg-game-raise
                                   px-4 py-2.5
                                   text-sm text-gray-300"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            id="reward-form-submit"
                            class="flex flex-1
                                   items-center justify-center gap-2
                                   rounded-lg bg-purple-600
                                   px-4 py-2.5
                                   text-sm font-semibold text-white
                                   hover:bg-purple-700
                                   disabled:opacity-60"
                        >
                            Salvar recompensa
                        </button>

                    </div>

                </form>

            </div>

        </div>
    `;

}


export function getRewardModalElements() {

    return {
        modal:
            getElement("reward-form-modal"),

        modalTitle:
            getElement("reward-modal-title"),

        closeButton:
            getElement("reward-modal-close"),

        cancelButton:
            getElement("reward-form-cancel"),

        form:
            getElement("reward-form"),

        error:
            getElement("reward-form-error"),

        rewardId:
            getElement("reward-form-id"),

        title:
            getElement("reward-form-title"),

        description:
            getElement("reward-form-description"),

        pointsCost:
            getElement("reward-form-cost"),

        minimumLevel:
            getElement("reward-form-level"),

        attribute:
            getElement("reward-form-attribute"),

        attributeLevel:
            getElement("reward-form-attribute-level"),

        category:
            getElement("reward-form-category"),

        rewardType:
            getElement("reward-form-type"),

        submitButton:
            getElement("reward-form-submit")
    };

}


export function openRewardModal(
    elements,
    reward = null
) {

    elements.form.reset();
    elements.error.classList.add("hidden");
    elements.error.textContent = "";

    if (reward) {

        elements.modalTitle.textContent =
            "Editar recompensa";

        elements.rewardId.value =
            reward.reward_id;

        elements.title.value =
            reward.title || "";

        elements.description.value =
            reward.description || "";

        elements.pointsCost.value =
            reward.points_cost || "";

        elements.minimumLevel.value =
            reward.minimum_level || 1;

        elements.attribute.value = reward.required_attribute || "";
        elements.attributeLevel.value = reward.required_attribute_level || 10;

        elements.category.value =
            reward.category || "";

        elements.rewardType.value =
            reward.reward_type || "";

    } else {

        elements.modalTitle.textContent =
            "Nova recompensa";

        elements.rewardId.value = "";
        elements.minimumLevel.value = 1;
        elements.attribute.value = "";
        elements.attributeLevel.value = 10;

    }

    elements.modal.classList.remove("hidden");
    elements.modal.classList.add("flex");

    document.body.classList.add("overflow-hidden");

    requestAnimationFrame(() => {
        elements.title.focus();
    });

}


export function closeRewardModal(elements) {

    elements.modal.classList.add("hidden");
    elements.modal.classList.remove("flex");

    document.body.classList.remove("overflow-hidden");

}


export function getRewardFormData(elements) {

    return {
        rewardId:
            elements.rewardId.value
                ? Number(elements.rewardId.value)
                : null,

        title:
            elements.title.value.trim(),

        description:
            elements.description.value.trim(),

        pointsCost:
            Number(elements.pointsCost.value),

        minimumLevel:
            Number(elements.minimumLevel.value || 1),

        requiredAttribute:
            elements.attribute.value || null,

        requiredAttributeLevel:
            Number(elements.attributeLevel.value || 0),

        category:
            elements.category.value.trim(),

        rewardType:
            elements.rewardType.value.trim()
    };

}


export function validateRewardFormData(data) {

    if (!data.title) {
        return "Informe o título da recompensa.";
    }

    if (
        data.title.length < 3 ||
        data.title.length > 100
    ) {
        return "O título deve ter entre 3 e 100 caracteres.";
    }

    if (
        !Number.isInteger(data.pointsCost) ||
        data.pointsCost <= 0
    ) {
        return "Informe um custo em pontos válido.";
    }

    if (
        !Number.isInteger(data.minimumLevel) ||
        data.minimumLevel < 1 ||
        data.minimumLevel > 100
    ) {
        return "O nível mínimo deve estar entre 1 e 100.";
    }

    return null;

}


export function showRewardFormError(
    elements,
    message
) {

    elements.error.textContent =
        message ||
        "Não foi possível salvar a recompensa.";

    elements.error.classList.remove("hidden");

}


export function setRewardFormSubmitting(
    elements,
    submitting
) {

    elements.submitButton.disabled =
        submitting;

    elements.closeButton.disabled =
        submitting;

    elements.cancelButton.disabled =
        submitting;

    elements.submitButton.innerHTML =
        submitting
            ? `
                <div
                    class="h-4 w-4 animate-spin
                           rounded-full
                           border-2 border-white/20
                           border-t-white"
                ></div>

                <span>Salvando...</span>
            `
            : "<span>Salvar recompensa</span>";

}


/**
 * ============================================================
 * EVENTOS
 * ============================================================
 */

export function bindRewardActions(
    elements,
    handlers = {}
) {

    elements.list.addEventListener(
        "click",
        (event) => {

            const button =
                event.target.closest(
                    "[data-action][data-reward-id]"
                );

            if (!button) {
                return;
            }

            const rewardId =
                Number(button.dataset.rewardId);

            const action =
                button.dataset.action;

            const actions = {
                "redeem-reward":
                    handlers.onRedeem,

                "edit-reward":
                    handlers.onEdit,

                "delete-reward":
                    handlers.onDelete,

                "hide-reward":
                    handlers.onHide
            };

            const callback =
                actions[action];

            if (
                typeof callback === "function"
            ) {
                callback(
                    rewardId,
                    button
                );
            }

        }
    );

}


export function bindRewardModal(
    elements,
    handlers = {}
) {

    elements.closeButton.addEventListener(
        "click",
        () => closeRewardModal(elements)
    );

    elements.cancelButton.addEventListener(
        "click",
        () => closeRewardModal(elements)
    );

    elements.modal.addEventListener(
        "click",
        (event) => {

            if (event.target === elements.modal) {
                closeRewardModal(elements);
            }

        }
    );

    elements.form.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const data =
                getRewardFormData(elements);

            const validationError =
                validateRewardFormData(data);

            if (validationError) {

                showRewardFormError(
                    elements,
                    validationError
                );

                return;

            }

            if (
                typeof handlers.onSubmit === "function"
            ) {
                await handlers.onSubmit(data);
            }

        }
    );

}

/**
 * ============================================================
 * MODAL DE RECOMPENSAS OCULTAS
 * ============================================================
 */

export function getHiddenRewardsModalTemplate() {

    return `
        <div
            id="hidden-rewards-modal"
            class="hidden fixed inset-0 z-50
                   items-end justify-center
                   bg-black/70 px-4
                   sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hidden-rewards-modal-title"
        >

            <div
                class="w-full max-w-2xl
                       rounded-t-2xl sm:rounded-2xl
                       border border-game-edge
                       bg-game-panel
                       p-5 sm:p-6"
            >

                <div
                    class="flex items-start
                           justify-between gap-4"
                >

                    <div>
                        <h2
                            id="hidden-rewards-modal-title"
                            class="text-lg font-semibold"
                        >
                            Recompensas ocultas
                        </h2>

                        <p class="mt-1 text-xs text-gray-500">
                            Restaure recompensas predefinidas ao seu catálogo.
                        </p>
                    </div>

                    <button
                        type="button"
                        id="hidden-rewards-modal-close"
                        class="flex h-9 w-9
                               items-center justify-center
                               rounded-full bg-game-raise
                               text-gray-400 transition
                               hover:bg-game-high
                               hover:text-white"
                        aria-label="Fechar modal"
                    >
                        ${icon(
                            "close",
                            "h-4 w-4"
                        )}
                    </button>

                </div>

                <!-- Loading -->
                <div
                    id="hidden-rewards-loading"
                    class="flex min-h-48
                           items-center justify-center"
                >
                    <div
                        class="h-6 w-6 animate-spin
                               rounded-full
                               border-2 border-white/20
                               border-t-white"
                    ></div>
                </div>

                <!-- Erro -->
                <div
                    id="hidden-rewards-error"
                    class="hidden mt-5
                           rounded-xl
                           border border-red-500/30
                           bg-red-500/10
                           p-4"
                >
                    <p
                        id="hidden-rewards-error-message"
                        class="text-sm text-red-400"
                    ></p>

                    <button
                        type="button"
                        id="hidden-rewards-retry-btn"
                        class="mt-3 rounded-lg
                               bg-red-500/20
                               px-3 py-2
                               text-xs font-medium
                               text-red-300
                               transition
                               hover:bg-red-500/30"
                    >
                        Tentar novamente
                    </button>
                </div>

                <!-- Lista -->
                <div
                    id="hidden-rewards-list"
                    class="hidden mt-5
                           max-h-[60vh]
                           space-y-3 overflow-y-auto"
                ></div>

                <!-- Vazio -->
                <div
                    id="hidden-rewards-empty"
                    class="hidden py-12 text-center"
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
                        bg-blue-500/10
                        text-blue-400
                    "
                    aria-hidden="true"
                >
                    ${icon(
                        "eye",
                        "h-7 w-7"
                    )}
                </div>

                    <h3 class="font-semibold">
                        Nenhuma recompensa oculta
                    </h3>

                    <p class="mt-1 text-sm text-gray-500">
                        As recompensas ocultadas aparecerão aqui.
                    </p>
                </div>

            </div>

        </div>
    `;

}


export function getHiddenRewardsModalElements() {

    const elements = {
        modal:
            getElement("hidden-rewards-modal"),

        closeButton:
            getElement("hidden-rewards-modal-close"),

        loading:
            getElement("hidden-rewards-loading"),

        error:
            getElement("hidden-rewards-error"),

        errorMessage:
            getElement("hidden-rewards-error-message"),

        retryButton:
            getElement("hidden-rewards-retry-btn"),

        list:
            getElement("hidden-rewards-list"),

        empty:
            getElement("hidden-rewards-empty")
    };

    const required = [
        "modal",
        "closeButton",
        "loading",
        "error",
        "errorMessage",
        "list",
        "empty"
    ];

    const missing = required.filter(
        (key) => !elements[key]
    );

    if (missing.length > 0) {
        throw new Error(
            `Elementos obrigatórios do modal de recompensas ocultas não encontrados: ${missing.join(", ")}`
        );
    }

    return elements;

}


export function openHiddenRewardsModal(elements) {

    elements.modal.classList.remove("hidden");
    elements.modal.classList.add("flex");

    document.body.classList.add("overflow-hidden");

}


export function closeHiddenRewardsModal(elements) {

    elements.modal.classList.add("hidden");
    elements.modal.classList.remove("flex");

    document.body.classList.remove("overflow-hidden");

}


export function showHiddenRewardsLoading(elements) {

    elements.loading.classList.remove("hidden");
    elements.error.classList.add("hidden");
    elements.list.classList.add("hidden");
    elements.empty.classList.add("hidden");

}


export function showHiddenRewardsError(
    elements,
    message
) {

    elements.loading.classList.add("hidden");
    elements.list.classList.add("hidden");
    elements.empty.classList.add("hidden");

    elements.errorMessage.textContent =
        message ||
        "Não foi possível carregar as recompensas ocultas.";

    elements.error.classList.remove("hidden");

}


function createHiddenRewardItem(reward) {

    return `
        <article
            class="flex flex-col gap-4
                   rounded-xl border border-game-edge
                   bg-game-raise p-4
                   sm:flex-row
                   sm:items-center
                   sm:justify-between"
            data-hidden-reward="${reward.reward_id}"
        >

            <div class="min-w-0">

                <div class="flex items-center gap-3">

                    <div
                        class="
                            flex
                            h-12
                            w-12
                            flex-shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            bg-purple-500/10
                            text-purple-400
                        "
                        aria-hidden="true"
                    >
                        ${icon(
                            "gift",
                            "h-6 w-6"
                        )}
                    </div>

                    <div class="min-w-0">

                        <h3
                            class="truncate
                                   text-sm font-semibold"
                        >
                            ${escapeHtml(reward.title)}
                        </h3>

                        <p
                            class="mt-1 text-xs
                                   text-gray-500"
                        >
                            ${formatNumber(reward.points_cost)}
                            pontos
                            · nível
                            ${formatNumber(reward.minimum_level || 1)}
                        </p>

                    </div>

                </div>

                ${
                    reward.description
                        ? `
                            <p
                                class="mt-3 text-xs
                                       leading-relaxed
                                       text-gray-400"
                            >
                                ${escapeHtml(reward.description)}
                            </p>
                        `
                        : ""
                }

            </div>

            <button
                type="button"
                data-action="restore-reward"
                data-reward-id="${reward.reward_id}"
                class="flex flex-shrink-0
                       items-center justify-center gap-2
                       rounded-lg bg-purple-600
                       px-4 py-2.5
                       text-sm font-semibold
                       text-white transition
                       hover:bg-purple-700
                       disabled:cursor-not-allowed
                       disabled:opacity-60"
            >
                <span>Restaurar</span>
            </button>

        </article>
    `;

}


export function renderHiddenRewards(
    elements,
    rewards
) {

    elements.loading.classList.add("hidden");
    elements.error.classList.add("hidden");

    if (
        !Array.isArray(rewards) ||
        rewards.length === 0
    ) {

        elements.list.innerHTML = "";
        elements.list.classList.add("hidden");
        elements.empty.classList.remove("hidden");

        return;

    }

    elements.empty.classList.add("hidden");
    elements.list.classList.remove("hidden");

    elements.list.innerHTML =
        rewards
            .map(createHiddenRewardItem)
            .join("");

}


export function setRestoreRewardLoading(
    button,
    isLoading
) {

    if (!button) {
        return;
    }

    button.disabled = isLoading;

    button.innerHTML =
        isLoading
            ? `
                <div
                    class="h-4 w-4 animate-spin
                           rounded-full
                           border-2 border-white/20
                           border-t-white"
                ></div>

                <span>Restaurando...</span>
            `
            : "<span>Restaurar</span>";

}


export function bindHiddenRewardsModal(
    elements,
    handlers = {}
) {

    elements.closeButton.addEventListener(
        "click",
        () => {
            closeHiddenRewardsModal(elements);
        }
    );

    elements.modal.addEventListener(
        "click",
        (event) => {

            if (event.target === elements.modal) {
                closeHiddenRewardsModal(elements);
            }

        }
    );

    elements.retryButton?.addEventListener(
        "click",
        () => {

            if (
                typeof handlers.onRetry === "function"
            ) {
                handlers.onRetry();
            }

        }
    );

    elements.list.addEventListener(
        "click",
        (event) => {

            const button =
                event.target.closest(
                    "[data-action='restore-reward'][data-reward-id]"
                );

            if (!button) {
                return;
            }

            const rewardId =
                Number(button.dataset.rewardId);

            if (
                !Number.isInteger(rewardId) ||
                rewardId <= 0
            ) {
                return;
            }

            if (
                typeof handlers.onRestore === "function"
            ) {
                handlers.onRestore(
                    rewardId,
                    button
                );
            }

        }
    );

}