/**
 * ============================================================
 * Daily Level Up
 * Achievements UI
 * ============================================================
 */
import {
    icon as renderIcon
} from "../ui/icons.ui.js"

import { getElement } from "../shared/dom.js";
import { getCurrentCharacter } from "../character/character.controller.js";
import { escapeHtml, formatNumber, formatDateTime, clampPercentage, formatPercent } from "../shared/format.js";

const RARITY_STYLES = {
    COMMON: {
        label: "Comum",
        border: "border-gray-500/30",
        background: "bg-gray-500/5",
        text: "text-gray-300",
        badge: "border-gray-500/30 bg-gray-500/10 text-gray-300",
        progress: "bg-gray-400"
    },

    UNCOMMON: {
        label: "Incomum",
        border: "border-green-500/30",
        background: "bg-green-500/5",
        text: "text-green-300",
        badge: "border-green-500/30 bg-green-500/10 text-green-300",
        progress: "bg-green-500"
    },

    RARE: {
        label: "Rara",
        border: "border-blue-500/30",
        background: "bg-blue-500/5",
        text: "text-blue-300",
        badge: "border-blue-500/30 bg-blue-500/10 text-blue-300",
        progress: "bg-blue-500"
    },

    EPIC: {
        label: "Épica",
        border: "border-purple-500/40",
        background: "bg-purple-500/5",
        text: "text-purple-300",
        badge: "border-purple-500/40 bg-purple-500/10 text-purple-300",
        progress: "bg-purple-500"
    },

    LEGENDARY: {
        label: "Lendária",
        border: "border-yellow-500/40",
        background: "bg-yellow-500/5",
        text: "text-yellow-300",
        badge: "border-yellow-500/40 bg-yellow-500/10 text-yellow-300",
        progress: "bg-yellow-500"
    }
};

function getRarityStyle(rarity) {
    const normalized =
        String(rarity || "COMMON").toUpperCase();

    return (
        RARITY_STYLES[normalized] ||
        RARITY_STYLES.COMMON
    );
}

export function getAchievementsElements() {
    const elements = {
        loading:
            getElement("achievements-loading"),

        error:
            getElement("achievements-error"),

        errorMessage:
            getElement("achievements-error-message"),

        retryButton:
            getElement("achievements-retry-btn"),

        content:
            getElement("achievements-content"),

        list:
            getElement("achievements-list"),

        empty:
            getElement("achievements-empty"),

        filter:
            getElement("achievements-filter"),

        totalCount:
            getElement("achievements-total-count"),

        unlockedCount:
            getElement("achievements-unlocked-count"),

        claimableCount:
            getElement("achievements-claimable-count"),

        claimedCount:
            getElement("achievements-claimed-count")
    };

    const required = [
        "loading",
        "error",
        "errorMessage",
        "content",
        "list",
        "empty"
    ];

    const missing = required.filter(
        (key) => !elements[key]
    );

    if (missing.length > 0) {
        throw new Error(
            `Elementos obrigatórios de conquistas não encontrados: ${missing.join(", ")}`
        );
    }

    return elements;
}

export function showAchievementsLoading(elements) {
    elements.loading.classList.remove("hidden");
    elements.error.classList.add("hidden");
    elements.content.classList.add("hidden");
}

export function showAchievementsError(
    elements,
    message = "Não foi possível carregar as conquistas."
) {
    elements.loading.classList.add("hidden");
    elements.content.classList.add("hidden");

    elements.errorMessage.textContent = message;
    elements.error.classList.remove("hidden");
    elements.error.classList.add("flex");
}

export function showAchievementsContent(elements) {
    elements.loading.classList.add("hidden");

    elements.error.classList.add("hidden");
    elements.error.classList.remove("flex");

    elements.content.classList.remove("hidden");
}

export function setAchievementsEmptyState(
    elements,
    isEmpty
) {
    elements.empty.classList.toggle(
        "hidden",
        !isEmpty
    );

    elements.list.classList.toggle(
        "hidden",
        isEmpty
    );
}

export function updateAchievementsSummary(
    elements,
    achievements
) {
    const total = achievements.length;

    const unlocked = achievements.filter(
        (achievement) =>
            achievement.is_unlocked === true
    ).length;

    const claimable = achievements.filter(
        (achievement) =>
            achievement.claimable === true
    ).length;

    const claimed = achievements.filter(
        (achievement) =>
            achievement.claimed === true
    ).length;

    if (elements.totalCount) {
        elements.totalCount.textContent =
            formatNumber(total);
    }

    if (elements.unlockedCount) {
        elements.unlockedCount.textContent =
            formatNumber(unlocked);
    }

    if (elements.claimableCount) {
        elements.claimableCount.textContent =
            formatNumber(claimable);
    }

    if (elements.claimedCount) {
        elements.claimedCount.textContent =
            formatNumber(claimed);
    }
}

export function getSelectedAchievementFilter(
    elements
) {
    return elements.filter?.value || "ALL";
}

export function filterAchievements(
    achievements,
    selectedFilter
) {
    switch (selectedFilter) {
        case "LOCKED":
            return achievements.filter(
                (achievement) =>
                    achievement.is_unlocked !== true
            );

        case "UNLOCKED":
            return achievements.filter(
                (achievement) =>
                    achievement.is_unlocked === true
            );

        case "CLAIMABLE":
            return achievements.filter(
                (achievement) =>
                    achievement.claimable === true
            );

        case "CLAIMED":
            return achievements.filter(
                (achievement) =>
                    achievement.claimed === true
            );

        default:
            return achievements;
    }
}

function createProgressSection(achievement, rarity) {
    // Secreta travada: só a dica, sem pista do quanto falta.
    if (achievement.secret && !achievement.is_unlocked) return "";
    if (achievement.is_unlocked) {
        return `
            <div class="mt-4">
                <div
                    class="flex items-center justify-between
                           text-xs"
                >
                    <span class="text-green-400">
                        Conquista desbloqueada
                    </span>

                    <span class="text-gray-500">
                        100%
                    </span>
                </div>

                <div
                    class="mt-2 h-2 overflow-hidden
                           rounded-full bg-game-raise"
                >
                    <div
                        class="h-full w-full rounded-full
                               bg-green-500"
                    ></div>
                </div>
            </div>
        `;
    }

    if (
        achievement.progress_current === null ||
        achievement.progress_target === null ||
        achievement.progress_percent === null
    ) {
        return `
            <div
                class="mt-4 rounded-lg
                       border border-game-edge
                       bg-black/10 px-3 py-2"
            >
                <p class="text-xs text-gray-500">
                    Condição especial
                </p>

                <p class="mt-1 text-xs text-gray-400">
                    O progresso desta conquista é calculado
                    por uma regra específica.
                </p>
            </div>
        `;
    }

    const progressCurrent =
        Number(achievement.progress_current || 0);

    const progressTarget =
        Number(achievement.progress_target || 0);

    const percent =
        clampPercentage(
            achievement.progress_percent
        );

    return `
        <div class="mt-4">

            <div
                class="flex items-center
                       justify-between gap-3"
            >
                <span class="text-xs text-gray-500">
                    ${formatNumber(progressCurrent)}
                    /
                    ${formatNumber(progressTarget)}
                </span>

                <span class="text-xs text-gray-500">
                    ${formatPercent(percent)}
                </span>
            </div>

            <div
                class="mt-2 h-2 overflow-hidden
                       rounded-full bg-game-raise"
            >
                <div
                    class="h-full rounded-full
                           transition-all duration-500
                           ${rarity.progress}"
                    style="width: ${percent}%"
                ></div>
            </div>

        </div>
    `;
}

function createAchievementState(achievement) {
    if (achievement.claimable) {
        return {
            label: "Recompensa disponível",
            classes:
                "border-yellow-500/30 bg-yellow-500/10 text-yellow-300"
        };
    }

    if (achievement.claimed) {
        return {
            label: "Recompensa resgatada",
            classes:
                "border-green-500/30 bg-green-500/10 text-green-300"
        };
    }

    if (achievement.is_unlocked) {
        return {
            label: "Desbloqueada",
            classes:
                "border-purple-500/30 bg-purple-500/10 text-purple-300"
        };
    }

    return {
        label: "Bloqueada",
        classes:
            "border-gray-500/20 bg-gray-500/5 text-gray-500"
    };
}

/**
 * Monta os badges das recompensas da conquista.
 */
function createAchievementRewards(
    achievement
) {

    const rewards = [];

    const xpReward =
        Number(
            achievement.xp_reward
        ) || 0;

    const pointsReward =
        Number(
            achievement.points_reward
        ) || 0;

    const streakShields =
        Number(
            achievement.reward_streak_shields
        ) || 0;


    if (xpReward > 0) {

        rewards.push(`
            <span
                class="
                    inline-flex
                    items-center
                    rounded-full
                    border
                    border-purple-500/20
                    bg-purple-500/10
                    px-2
                    py-1
                    text-[11px]
                    text-purple-300
                "
            >
                +${formatNumber(xpReward)} XP
            </span>
        `);

    }


    if (pointsReward > 0) {

        rewards.push(`
            <span
                class="
                    inline-flex
                    items-center
                    rounded-full
                    border
                    border-yellow-500/20
                    bg-yellow-500/10
                    px-2
                    py-1
                    text-[11px]
                    text-yellow-300
                "
            >
                +${formatNumber(pointsReward)} pontos
            </span>
        `);

    }


    if (streakShields > 0) {

        const shieldLabel =
            streakShields === 1
                ? "Escudo"
                : "Escudos";

        rewards.push(`
            <span
                class="
                    inline-flex
                    items-center
                    gap-1
                    rounded-full
                    border
                    border-blue-500/20
                    bg-blue-500/10
                    px-2
                    py-1
                    text-[11px]
                    text-blue-300
                "
                title="Escudo de Sequência"
            >
                <span aria-hidden="true">
                    🛡️
                </span>

                +${formatNumber(streakShields)}
                ${shieldLabel}
            </span>
        `);

    }


    if (achievement.title_reward) {
        rewards.push(`<span class="inline-flex items-center rounded-full border border-yellow-400/30 bg-yellow-400/10 px-2 py-1 text-[11px] text-yellow-200"
            data-title-reward>🏷️ Título “${escapeHtml(achievement.title_reward)}”</span>`);
    }

    if (achievement.item_name) {
        rewards.push(`<span class="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-1 text-[11px] text-sky-200"
            data-item-reward>⚔️ ${escapeHtml(achievement.item_name)}</span>`);
    }

    return rewards.join("");

}

/** Usar ou tirar o título de uma conquista liberada. */
function createTitleAction(achievement) {
    if (!achievement.is_unlocked || !achievement.title_reward) return "";
    const inUse = getCurrentCharacter()?.appearance?.title === achievement.title_reward;
    return `
        <button type="button" data-action="use-title" data-title="${inUse ? "" : escapeHtml(achievement.title_reward)}"
                class="mt-3 w-full rounded-lg border border-yellow-400/40 px-4 py-2 text-sm text-yellow-200 hover:bg-yellow-400/10">
            ${inUse ? "✅ Título em uso · tirar" : "Usar o título"}
        </button>`;
}

function createAchievementCard(achievement) {
    const rarity =
        getRarityStyle(achievement.rarity);

    const state =
        createAchievementState(achievement);

    const title =
        escapeHtml(achievement.title);

    const description =
        escapeHtml(achievement.description);

    const unlockMessage =
        escapeHtml(achievement.unlock_message);

    const icon = achievement.icon
        ? escapeHtml(achievement.icon)
        : null;

    const action = achievement.claimable
        ? `
            <button
                type="button"
                data-action="claim-achievement"
                data-achievement-id="${achievement.achievement_id}"
                class="mt-4 flex w-full
                       items-center justify-center gap-2
                       rounded-lg bg-purple-600
                       px-4 py-2.5
                       text-sm font-semibold
                       text-white transition
                       hover:bg-purple-700"
            >
                Resgatar recompensa
            </button>
        `
        : "";

    const claimedDate = achievement.claimed
        ? `
            <p class="mt-3 text-[11px] text-gray-600">
                Resgatada em:
                ${formatDateTime(achievement.claimed_at)}
            </p>
        `
        : "";

    const unlockedDate = achievement.is_unlocked
        ? `
            <p class="mt-1 text-[11px] text-gray-600">
                Desbloqueada em:
                ${formatDateTime(achievement.achieved_at)}
            </p>
        `
        : "";

    return `
        <article
            class="relative overflow-hidden
                   rounded-2xl border
                   p-5 transition
                   ${rarity.border}
                   ${rarity.background}
                   ${
                       achievement.is_unlocked
                           ? ""
                           : "opacity-75 grayscale-[35%]"
                   }"
            data-achievement-card="${achievement.achievement_id}"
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
                            overflow-hidden
                            rounded-xl
                            bg-black/15
                            text-yellow-400
                        "
                        ${
                            icon
                                ? `title="${escapeHtml(icon)}"`
                                : ""
                        }
                        aria-hidden="true"
                    >
                        ${renderIcon(
                            "award",
                            "h-6 w-6"
                        )}
                    </div>

                    <div class="min-w-0">

                        <h3
                            class="text-base font-semibold
                                   ${rarity.text}"
                        >
                            ${title}
                        </h3>

                        <p
                            class="mt-1 text-xs
                                   leading-relaxed
                                   text-gray-400"
                        >
                            ${achievement.secret && !achievement.is_unlocked
                                ? `<span class="italic" data-hint>🔒 Secreta. Dica: ${escapeHtml(achievement.hint || "continue jogando...")}</span>`
                                : description || "Sem descrição."}
                        </p>

                    </div>

                </div>

                <span
                    class="inline-flex flex-shrink-0
                           items-center rounded-full
                           border px-2 py-1
                           text-[11px] font-medium
                           ${rarity.badge}"
                >
                    ${rarity.label}
                </span>

            </div>

            <div
                class="mt-4 flex flex-wrap gap-2"
            >

                <span
                    class="
                        inline-flex
                        items-center
                        rounded-full
                        border
                        px-2
                        py-1
                        text-[11px]
                        font-medium
                        ${state.classes}
                    "
                >
                    ${state.label}
                </span>

                ${createAchievementRewards(
                    achievement
                )}

            </div>

            ${createProgressSection(achievement, rarity)}

            ${
                achievement.is_unlocked && unlockMessage
                    ? `
                        <div
                            class="mt-4 rounded-xl
                                   border border-game-edge
                                   bg-black/10
                                   px-3 py-3"
                        >
                            <p class="text-xs leading-relaxed text-gray-400">
                                ${unlockMessage}
                            </p>
                        </div>
                    `
                    : ""
            }

            ${unlockedDate}
            ${claimedDate}
            ${action}
            ${createTitleAction(achievement)}

        </article>
    `;
}

export function renderAchievements(
    elements,
    achievements
) {
    showAchievementsContent(elements);

    updateAchievementsSummary(
        elements,
        achievements
    );

    if (
        !Array.isArray(achievements) ||
        achievements.length === 0
    ) {
        elements.list.innerHTML = "";
        setAchievementsEmptyState(
            elements,
            true
        );

        return;
    }

    setAchievementsEmptyState(
        elements,
        false
    );

    elements.list.innerHTML =
        achievements
            .map(createAchievementCard)
            .join("");
}

export function bindAchievementActions(
    elements,
    handlers = {}
) {
    elements.list.addEventListener(
        "click",
        (event) => {
            const titleButton = event.target.closest("[data-action='use-title']");
            if (titleButton && typeof handlers.onTitle === "function") {
                handlers.onTitle(titleButton.dataset.title || null, titleButton);
                return;
            }

            const button = event.target.closest(
                "[data-action='claim-achievement'][data-achievement-id]"
            );

            if (!button) {
                return;
            }

            const achievementId =
                Number(
                    button.dataset.achievementId
                );

            if (
                !Number.isInteger(achievementId) ||
                achievementId <= 0
            ) {
                return;
            }

            if (
                typeof handlers.onClaim === "function"
            ) {
                handlers.onClaim(
                    achievementId,
                    button
                );
            }
        }
    );
}

export function bindAchievementsFilter(
    elements,
    callback
) {
    if (
        !elements.filter ||
        typeof callback !== "function"
    ) {
        return;
    }

    elements.filter.addEventListener(
        "change",
        () => {
            callback(
                elements.filter.value
            );
        }
    );
}

export function bindAchievementsRetry(
    elements,
    callback
) {
    if (
        !elements.retryButton ||
        typeof callback !== "function"
    ) {
        return;
    }

    elements.retryButton.addEventListener(
        "click",
        callback
    );
}

export function setClaimButtonLoading(
    button,
    isLoading
) {
    if (!button) {
        return;
    }

    button.disabled = isLoading;

    if (isLoading) {
        button.innerHTML = `
            <div
                class="h-4 w-4 animate-spin
                       rounded-full
                       border-2 border-white/20
                       border-t-white"
            ></div>

            <span>Resgatando...</span>
        `;

        return;
    }

    button.innerHTML = `
        <span>Resgatar recompensa</span>
    `;
}