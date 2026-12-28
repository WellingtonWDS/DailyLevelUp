/**
 * ============================================================
 * Daily Level Up
 * Página de Perfil
 * ============================================================
 */

import {
    icon
} from "../../ui/icons.ui.js";

import {
    refreshAchievementBadges
} from "../../services/achievement-badges.service.js";

import {
    initOverviewTab,
    destroyOverviewTab
} from "./overview.tab.js";

import {
    initAchievementsTab
} from "./achievements.tab.js";

import {
    initProgressionTab
} from "./progression.tab.js";

import {
    initAccountTab
} from "./account.tab.js";

import {
    PROFILE_TABS,
    resolveProfileTab
} from "./profile.utils.js";


/**
 * Aba ativa enquanto a rota Perfil estiver aberta.
 */
let activeProfileTab =
    PROFILE_TABS.OVERVIEW;

let renderedProfileTab = null;


/**
 * Template externo da página Perfil.
 */
function getProfilePageTemplate() {

    return `
        <section class="space-y-5">

            <div
                class="
                    flex
                    gap-2
                    overflow-x-auto
                    rounded-xl
                    border
                    border-game-edge
                    bg-game-panel
                    p-1
                "
                role="tablist"
                aria-label="Seções do perfil"
                data-onboarding-target="profile-tabs"
                aria-orientation="horizontal"
            >

                ${getProfileTabButton({
                    tab: PROFILE_TABS.OVERVIEW,
                    label: "Visão geral",
                    iconName: "user"
                })}

                ${getProfileTabButton({
                    tab: PROFILE_TABS.ACHIEVEMENTS,
                    label: "Conquistas",
                    iconName: "award",
                    showAchievementBadge: true
                })}

                ${getProfileTabButton({
                    tab: PROFILE_TABS.PROGRESSION,
                    label: "Progressão",
                    iconName: "analytics"
                })}

                ${getProfileTabButton({
                    tab: PROFILE_TABS.ACCOUNT,
                    label: "Conta",
                    iconName: "settings"
                })}

            </div>

            <div
                id="profile-tab-content"
                role="tabpanel"
                aria-labelledby="profile-tab-overview"
                tabindex="0"
            ></div>

        </section>
    `;

}


/**
 * Retorna o botão de uma aba.
 */
function getProfileTabButton({
    tab,
    label,
    iconName,
    showAchievementBadge = false
}) {

    return `
        <button
            id="profile-tab-${tab}"
            type="button"
            data-profile-tab="${tab}"
            class="
                profile-tab
                relative
                inline-flex
                flex-shrink-0
                items-center
                gap-2
                rounded-lg
                px-4
                py-2
                text-sm
                font-medium
                transition
            "
            role="tab"
            aria-controls="profile-tab-content"
            aria-selected="false"
            tabindex="-1"
        >
            ${icon(
                iconName,
                "h-4 w-4"
            )}

            <span>
                ${label}
            </span>

            ${
                showAchievementBadge
                    ? `
                        <span
                            data-achievement-badge="profile-tab"
                            class="
                                hidden
                                h-2.5
                                w-2.5
                                rounded-full
                                bg-red-500
                                animate-pulse
                            "
                            aria-hidden="true"
                        ></span>
                    `
                    : ""
            }
        </button>
    `;

}


/**
 * Atualiza o estado visual das abas.
 */
function updateProfileTabs(
    activeTab
) {

    document
        .querySelectorAll(
            "[data-profile-tab]"
        )
        .forEach((button) => {

            const isActive =
                button.dataset.profileTab ===
                activeTab;

            button.classList.toggle(
                "bg-purple-600",
                isActive
            );

            button.classList.toggle(
                "text-white",
                isActive
            );

            button.classList.toggle(
                "text-gray-400",
                !isActive
            );

            button.classList.toggle(
                "hover:bg-game-raise",
                !isActive
            );

            button.setAttribute(
                "aria-selected",
                String(isActive)
            );

            button.setAttribute(
                "tabindex",
                isActive
                    ? "0"
                    : "-1"
            );

        });

    const content =
        document.getElementById(
            "profile-tab-content"
        );

    if (content) {

        content.setAttribute(
            "aria-labelledby",
            `profile-tab-${activeTab}`
        );

    }

}


/**
 * Limpa recursos da aba atual.
 */
function destroyCurrentProfileTab() {

    if (
        renderedProfileTab ===
        PROFILE_TABS.OVERVIEW
    ) {

        destroyOverviewTab();

    }

}


/**
 * Renderiza uma aba interna.
 */
async function renderProfileTab(
    tabName
) {

    const content =
        document.getElementById(
            "profile-tab-content"
        );

    if (!content) {
        return;
    }

    const resolvedTab =
        resolveProfileTab(
            tabName
        );

    destroyCurrentProfileTab();

    activeProfileTab =
        resolvedTab;

    updateProfileTabs(
        resolvedTab
    );

    content.innerHTML = "";

    switch (resolvedTab) {

        case PROFILE_TABS.ACHIEVEMENTS:

            await initAchievementsTab(
                content
            );

            break;

        case PROFILE_TABS.PROGRESSION:

            await initProgressionTab(
                content
            );

            break;

        case PROFILE_TABS.ACCOUNT:

            await initAccountTab(
                content
            );

            break;

        case PROFILE_TABS.OVERVIEW:
        default:

            await initOverviewTab(
                content
            );

            break;

    }

    renderedProfileTab = resolvedTab;

}


/**
 * Configura os eventos das abas.
 */
function setupProfileTabs() {

    document
        .querySelectorAll(
            "[data-profile-tab]"
        )
        .forEach((button) => {

            button.addEventListener(
                "click",
                async () => {

                    const selectedTab =
                        button.dataset.profileTab;

                    if (
                        selectedTab ===
                        activeProfileTab
                    ) {
                        return;
                    }

                    await renderProfileTab(
                        selectedTab
                    );

                }
            );

        });

}


/**
 * Inicializa a rota Perfil.
 */
export async function initProfilePage(
    container
) {

    if (!container) {

        throw new Error(
            "O container da página de Perfil não foi informado."
        );

    }

    container.innerHTML =
        getProfilePageTemplate();

    setupProfileTabs();

    await renderProfileTab(
        activeProfileTab
    );

    await refreshAchievementBadges();

}