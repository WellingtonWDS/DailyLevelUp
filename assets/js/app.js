/**
 * ============================================================
 * Daily Level Up
 * Inicialização da SPA
 * ============================================================
 */

import { CONFIG } from "./config.js";

import {
    requireAuth,
} from "./auth.js";

import {
    registerRoute,
    startRouter
} from "./router.js";

import {
    initDashboardPage
} from "./pages/dashboard.js";

import {
    initTodayPage
} from "./pages/today.js";

import {
    initSkillsPage
} from "./pages/skills.js";

import { initJourneyPage } from "./pages/journey.js";

import {
    initTasksPage
} from "./pages/tasks.js";

import {
    initProfilePage
} from "./pages/profile/profile.page.js";

import {
    refreshAchievementBadges
} from "./services/achievement-badges.service.js";

import {
    initRewardsPage
} from "./pages/rewards.js";

import {
    initHelpPage
} from "./pages/help.js";

import {
    setupLogout
} from "./ui/logout.ui.js";

import { initializeHud } from "./ui/hud.ui.js";
import { registerPwa } from "./pwa.js";

import {
    initializeOnboarding
} from "./onboarding/onboarding.controller.js";

import {
    initializeCharacter
} from "./character/character.controller.js";

/**
 * Renderiza uma página ainda não implementada.
 */
function renderPlaceholder(
    container,
    title
) {

    container.innerHTML = `
        <div
            class="min-h-[55vh]
                   flex items-center justify-center"
        >
            <div class="text-center">

                <p class="mb-3 text-5xl">
                    🚧
                </p>

                <h2 class="text-lg font-semibold">
                    ${title}
                </h2>

                <p class="mt-1 text-sm text-gray-500">
                    Este módulo ainda está em construção.
                </p>

            </div>
        </div>
    `;

}

/**
 * Registra as páginas disponíveis.
 */
function registerApplicationRoutes() {

    registerRoute(
        "today",
        {
            title: "Hoje",

            subtitle:
                "Sua meta, suas missões e o que vence hoje",

            render: async (container) => {

                await initTodayPage(
                    container
                );

            }
        }
    );

    registerRoute(
        "skills",
        {
            title: "Habilidades",

            subtitle:
                "Gaste seus pontos de habilidade nos 5 ramos",

            render: async (container) => {

                await initSkillsPage(
                    container
                );

            }
        }
    );

    registerRoute(
        "dashboard",
        {
            title: "Estatísticas",

            subtitle:
                "Sua visão geral de progresso",

            render: async (container) => {

                await initDashboardPage(
                    container
                );

            }
        }
    );


    registerRoute(
        "tasks",
        {
            title: "Tarefas",

            subtitle:
                "Gerencie suas tarefas e avance na sua jornada",

            render: async (
                container,
                headerAction
            ) => {

                await initTasksPage(
                    container,
                    headerAction
                );

            }
        }
    );


    registerRoute(
        "teams",
        {
            title: "Times",

            subtitle:
                "Colabore e evolua com outras pessoas",

            render: async (container) => {

                renderPlaceholder(
                    container,
                    "Times"
                );

            }
        }
    );


    registerRoute(
        "rewards",
        {
            title: "Recompensas",

            subtitle:
                "Troque seus pontos por recompensas",

            render: async (
                container,
                headerAction
            ) => {

                await initRewardsPage(
                    container,
                    headerAction
                );

            }
        }
    );


    registerRoute("journey", {
        title: "Jornada",
        subtitle: "A história da sua evolução",
        render: (container) => initJourneyPage(container)
    });

    registerRoute(
        "profile",
        {
            title: "Perfil",

            subtitle:
                "Consulte sua evolução, conquistas e preferências",

            render: async (container) => {

                await initProfilePage(
                    container
                );

            }
        }
    );

    registerRoute(
        "help",
        {
            title:
                "Ajuda",

            subtitle:
                "Consulte o Manual da Guilda",

            render:
                async (container) => {

                    initHelpPage(
                        container
                    );

                }
        }
    );

}

/**
 * Inicializa a aplicação.
 */
async function initApplication() {

    requireAuth();

    document.title =
        CONFIG.APP_NAME;

    setupLogout();
    initializeHud();
    registerPwa();

    registerApplicationRoutes();

    /*
     * Aguarda a primeira rota terminar completamente
     * antes de iniciar recursos globais dependentes
     * do conteúdo renderizado.
     */
    await startRouter();

    /*
     * Carrega o indicador global de recompensas
     * pendentes após iniciar a aplicação.
     */
    await refreshAchievementBadges();

    /*
     * Quem ainda não tem personagem cria antes do guia.
     */
    await initializeCharacter();

    /*
     * O Guia Inicial só é consultado depois que
     * a primeira rota terminou sua renderização.
     */
    await initializeOnboarding();

}

document.addEventListener(
    "DOMContentLoaded",
    initApplication
);