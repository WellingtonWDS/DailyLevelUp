/**
 * ============================================================
 * Daily Level Up
 * Toast UI
 * ============================================================
 */

import {
    icon as renderIcon
} from "./icons.ui.js";

const TOAST_TYPES = {

    success: {
        icon: "checkCircle",
        title: "Sucesso",
        container:
            "border-green-500/30 bg-[#1E1E1E]/95",
        titleColor:
            "text-green-400",
        iconColor:
            "text-green-400"
    },

    error: {
        icon: "close",
        title: "Erro",
        container:
            "border-red-500/30 bg-[#1E1E1E]/95",
        titleColor:
            "text-red-400",
        iconColor:
            "text-red-400"
    },

    warning: {
        icon: "alertTriangle",
        title: "Atenção",
        container:
            "border-yellow-500/30 bg-[#1E1E1E]/95",
        titleColor:
            "text-yellow-400",
        iconColor:
            "text-yellow-400"
    },

    info: {
        icon: "info",
        title: "Informação",
        container:
            "border-blue-500/30 bg-[#1E1E1E]/95",
        titleColor:
            "text-blue-400",
        iconColor:
            "text-blue-400"
    },

    levelup: {
        icon: "trophy",
        title: "Novo nível",
        container:
            "border-purple-500/30 bg-[#1E1E1E]/95",
        titleColor:
            "text-purple-400",
        iconColor:
            "text-purple-400"
    },

    achievement: {
        icon: "star",
        title: "Conquista desbloqueada",
        container:
            "border-yellow-500/30 bg-[#1E1E1E]/95",
        titleColor:
            "text-yellow-300",
        iconColor:
            "text-yellow-300"
    }

};

let toastContainer = null;

/**
 * Escapa HTML para evitar injeção de conteúdo.
 */
function escapeHtml(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}

/**
 * Cria o container global de toasts, caso ainda não exista.
 */
function ensureToastContainer() {

    if (toastContainer?.isConnected) {
        return toastContainer;
    }

    toastContainer =
        document.getElementById("toast-container");

    if (toastContainer) {
        return toastContainer;
    }

    toastContainer =
        document.createElement("div");

    toastContainer.id = "toast-container";

    toastContainer.className = `
        fixed
        top-4
        right-4
        z-[100]
        flex
        w-[calc(100%-2rem)]
        max-w-sm
        flex-col
        gap-3
        pointer-events-none
    `;

    toastContainer.setAttribute(
        "aria-live",
        "polite"
    );

    toastContainer.setAttribute(
        "aria-atomic",
        "false"
    );

    document.body.appendChild(
        toastContainer
    );

    return toastContainer;

}

/**
 * Remove um toast com animação.
 */
function removeToast(toast) {

    if (!toast?.isConnected) {
        return;
    }

    toast.classList.add(
        "opacity-0",
        "translate-x-4"
    );

    window.setTimeout(() => {
        toast.remove();
    }, 200);

}

/**
 * Cria e exibe um toast.
 *
 * options:
 * {
 *   type: "success" | "error" | "warning" | "info" | "levelup",
 *   title: string,
 *   message: string,
 *   duration: number,
 *   persistent: boolean
 * }
 */
export function showToast({
    type = "info",
    title,
    message,
    duration = 4000,
    persistent = false
} = {}) {

    const container =
        ensureToastContainer();

    const config =
        TOAST_TYPES[type] ||
        TOAST_TYPES.info;

    const toast =
        document.createElement("div");

    const resolvedTitle =
        title || config.title;

    toast.className = `
        pointer-events-auto
        translate-x-4
        opacity-0
        rounded-xl
        border
        p-4
        shadow-2xl
        backdrop-blur-sm
        transition-all
        duration-200
        ${config.container}
    `;

    toast.setAttribute(
        "role",
        type === "error"
            ? "alert"
            : "status"
    );

    toast.innerHTML = `
        <div class="flex items-start gap-3">

            <div
                class="
                    flex
                    h-9
                    w-9
                    flex-shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-black/15
                    ${config.iconColor || config.titleColor}
                "
                aria-hidden="true"
            >
                ${renderIcon(
                    config.icon,
                    "h-5 w-5"
                )}
            </div>

            <div class="min-w-0 flex-1">

                <p
                    class="
                        text-sm
                        font-semibold
                        ${config.titleColor}
                    "
                >
                    ${escapeHtml(resolvedTitle)}
                </p>

                ${
                    message
                        ? `
                            <p
                                class="
                                    mt-1
                                    text-sm
                                    leading-relaxed
                                    text-gray-300
                                "
                            >
                                ${escapeHtml(message)}
                            </p>
                        `
                        : ""
                }

            </div>

            <button
                type="button"
                data-toast-close
                class="
                    flex
                    h-7
                    w-7
                    flex-shrink-0
                    items-center
                    justify-center
                    rounded-full
                    text-gray-500
                    transition
                    hover:bg-white/5
                    hover:text-white
                "
                aria-label="Fechar notificação"
            >
                ${renderIcon(
                    "close",
                    "h-4 w-4"
                )}
            </button>

        </div>
    `;

    container.appendChild(
        toast
    );

    requestAnimationFrame(
        () => {

            toast.classList.remove(
                "opacity-0",
                "translate-x-4"
            );

        }
    );

    toast
        .querySelector(
            "[data-toast-close]"
        )
        ?.addEventListener(
            "click",
            () => {
                removeToast(
                    toast
                );
            }
        );

    if (!persistent) {

        window.setTimeout(
            () => {
                removeToast(
                    toast
                );
            },
            duration
        );

    }

    return toast;

}

/**
 * Atalhos semânticos.
 */
export function showSuccessToast(
    message,
    title = "Sucesso"
) {

    return showToast({
        type: "success",
        title,
        message
    });

}

export function showErrorToast(
    message,
    title = "Erro"
) {

    return showToast({
        type: "error",
        title,
        message,
        duration: 6000
    });

}

export function showWarningToast(
    message,
    title = "Atenção"
) {

    return showToast({
        type: "warning",
        title,
        message,
        duration: 5000
    });

}

export function showInfoToast(
    message,
    title = "Informação"
) {

    return showToast({
        type: "info",
        title,
        message
    });

}

export function showLevelUpToast(
    level
) {

    return showToast({
        type: "levelup",
        title: "Você subiu de nível!",
        message:
            `Parabéns! Você alcançou o nível ${level}.`,
        duration: 7000
    });

}

/**
 * Remove todos os toasts ativos.
 */
export function clearToasts() {

    const container =
        ensureToastContainer();

    container
        .querySelectorAll(":scope > div")
        .forEach((toast) => {
            toast.remove();
        });

}


export function showStreakToast(
    streak
) {

    if (!streak) {
        return null;
    }

    const registeredNewDay =
        streak.registered_new_day === true;

    const streakIncreased =
        streak.streak_increased === true;

    if (
        !registeredNewDay ||
        !streakIncreased
    ) {
        return null;
    }

    const currentStreak =
        Number(
            streak.current_streak || 0
        );

    const previousStreak =
        Number(
            streak.previous_streak || 0
        );

    const longestStreak =
        Number(
            streak.longest_streak || 0
        );

    const isNewRecord =
        currentStreak > 1 &&
        currentStreak === longestStreak &&
        currentStreak > previousStreak;

    const dayLabel =
        currentStreak === 1
            ? "dia consecutivo"
            : "dias consecutivos";

    if (isNewRecord) {

        return showToast({
            type: "levelup",
            title: "🔥 Novo recorde de sequência!",
            message:
                `Você alcançou ${currentStreak} ${dayLabel}.`,
            duration: 8000
        });

    }

    return showToast({
        type: "success",
        title: "🔥 Dia contabilizado!",
        message:
            `Sua sequência agora é de ` +
            `${currentStreak} ${dayLabel}.`,
        duration: 6500
    });

}


/**
 * Exibe uma notificação especial de conquista desbloqueada.
 */
export function showAchievementUnlockedToast(
    achievement
) {

    if (!achievement) {
        return null;
    }

    const rarityLabels = {
        COMMON: "Comum",
        UNCOMMON: "Incomum",
        RARE: "Rara",
        EPIC: "Épica",
        LEGENDARY: "Lendária"
    };

    const rarity = String(
        achievement.rarity || "COMMON"
    ).toUpperCase();

    const rarityLabel =
        rarityLabels[rarity] || rarity;

    const rewardParts = [];

    if (Number(achievement.xp_reward || 0) > 0) {
        rewardParts.push(
            `${achievement.xp_reward} XP`
        );
    }

    if (Number(achievement.points_reward || 0) > 0) {
        rewardParts.push(
            `${achievement.points_reward} pontos`
        );
    }

    const streakShields =
        Number(
            achievement.reward_streak_shields
        ) || 0;

    if (streakShields > 0) {

        rewardParts.push(
            streakShields === 1
                ? "🛡️ 1 Escudo de Sequência"
                : `🛡️ ${streakShields} Escudos de Sequência`
        );

    }

    const rewardsText =
        rewardParts.length > 0
            ? `Recompensas disponíveis: ${rewardParts.join(", ")}.`
            : "";

    const messageParts = [
        achievement.unlock_message ||
        achievement.description ||
        "Uma nova conquista foi desbloqueada.",
        rewardsText
    ].filter(Boolean);

    return showToast({
        type: "achievement",
        title:
            `Conquista desbloqueada: ${achievement.title}`,
        message:
            `${messageParts.join(" ")} Raridade: ${rarityLabel}.`,
        duration: 9000
    });

}