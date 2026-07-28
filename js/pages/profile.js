/**
 * ============================================================
 * Daily Level Up
 * Página de Perfil
 * ============================================================
 */

import {
    initAchievementsPage
} from "./achievements.js";

import {
    refreshAchievementBadges
} from "../services/achievement-badges.service.js";

import {
    icon
} from "../ui/icons.ui.js"


/**
 * Aba ativa enquanto a rota Perfil estiver aberta.
 */
let activeProfileTab = "overview";


/**
 * Template externo da página Perfil.
 */
function getProfilePageTemplate() {

    return `
        <section class="space-y-5">

            <!-- Navegação interna -->
            <div
                class="flex gap-2 overflow-x-auto
                       rounded-xl border border-[#2A2A2A]
                       bg-[#1E1E1E] p-1"
                role="tablist"
                aria-label="Seções do perfil"
            >

                <button
                    type="button"
                    data-profile-tab="overview"
                    class="
                        profile-tab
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
                >
                    ${icon(
                        "user",
                        "h-4 w-4"
                    )}

                    <span>
                        Visão geral
                    </span>
                </button>

                <button
                type="button"
                data-profile-tab="achievements"
                class="profile-tab
                    relative flex-shrink-0
                    rounded-lg px-4 py-2
                    text-sm font-medium
                    transition"
                role="tab"
            >
                <span class="flex items-center gap-2">

                    <span
                        class="
                            inline-flex
                            items-center
                            gap-2
                        "
                    >
                        ${icon(
                            "award",
                            "h-4 w-4"
                        )}

                        <span>
                            Conquistas
                        </span>
                    </span>

                    <span
                        data-achievement-badge="profile-tab"
                        class="hidden h-2.5 w-2.5
                            rounded-full bg-red-500 animate-pulse"
                        aria-hidden="true" 
                    ></span>

                </span>
            </button>

            </div>

            <!-- Conteúdo da aba -->
            <div id="profile-tab-content"></div>

        </section>
    `;

}


/**
 * Template temporário da visão geral.
 */
function getProfileOverviewTemplate() {

    return `
        <section class="space-y-5">

            <article
                class="rounded-2xl
                       border border-[#2A2A2A]
                       bg-[#1E1E1E]
                       p-6"
            >
                <div
                    class="flex flex-col gap-5
                           sm:flex-row
                           sm:items-center"
                >

                    <div
                        class="
                            flex
                            h-20
                            w-20
                            items-center
                            justify-center
                            rounded-full
                            border
                            border-purple-500/30
                            bg-purple-500/10
                            text-purple-400
                        "
                        aria-hidden="true"
                    >
                        ${icon(
                            "user",
                            "h-10 w-10"
                        )}
                    </div>

                    <div>
                        <h2 class="text-xl font-bold">
                            Seu perfil
                        </h2>

                        <p class="mt-1 text-sm text-gray-400">
                            Acompanhe sua identidade e sua jornada
                            no DailyLevelUp.
                        </p>
                    </div>

                </div>
            </article>

            <article
                class="rounded-2xl
                       border border-[#2A2A2A]
                       bg-[#1E1E1E]
                       p-6 text-center"
            >
                <p
                    class="mb-3 text-4xl"
                    aria-hidden="true"
                >
                    🚧
                </p>

                <h2 class="font-semibold">
                    Perfil em construção
                </h2>

                <p class="mt-1 text-sm text-gray-500">
                    Dados pessoais, título equipado e preferências
                    serão adicionados posteriormente.
                </p>
            </article>

        </section>
    `;

}


/**
 * Atualiza o estado visual das abas.
 */
function updateProfileTabs(activeTab) {

    document
        .querySelectorAll("[data-profile-tab]")
        .forEach((button) => {

            const isActive =
                button.dataset.profileTab === activeTab;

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
                "hover:bg-[#2A2A2A]",
                !isActive
            );

            button.setAttribute(
                "aria-selected",
                String(isActive)
            );

        });

}


/**
 * Renderiza uma aba interna.
 */
async function renderProfileTab(tabName) {

    const content =
        document.getElementById(
            "profile-tab-content"
        );

    if (!content) {
        return;
    }

    const resolvedTab =
        tabName === "achievements"
            ? "achievements"
            : "overview";

    activeProfileTab = resolvedTab;

    updateProfileTabs(
        resolvedTab
    );

    if (resolvedTab === "achievements") {

        /*
         * Reutilizamos a página de conquistas dentro
         * do container interno do Perfil.
         */
        await initAchievementsPage(
            content
        );

        return;

    }

    content.innerHTML =
        getProfileOverviewTemplate();

}


/**
 * Configura as abas internas.
 */
function setupProfileTabs() {

    document
        .querySelectorAll("[data-profile-tab]")
        .forEach((button) => {

            button.addEventListener(
                "click",
                async () => {

                    await renderProfileTab(
                        button.dataset.profileTab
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
    /*
    * Atualiza também a bolinha da aba interna,
    * que acabou de ser criada no DOM.
    */
    await refreshAchievementBadges();

}