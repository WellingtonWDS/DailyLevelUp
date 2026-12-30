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
    getCurrentRoute,
    registerRoute,
    startRouter
} from "./router.js";

import {
    refreshAchievementBadges
} from "./services/achievement-badges.service.js";

import {
    setupLogout
} from "./ui/logout.ui.js";

import { initializeHud } from "./ui/hud.ui.js";
import { initializeNavigation } from "./ui/nav.ui.js";
import { registerPwa } from "./pwa.js";

import {
    initializeOnboarding
} from "./onboarding/onboarding.controller.js";

import {
    initializeCharacter
} from "./character/character.controller.js";

/**
 * Páginas: cada uma só é baixada quando aberta pela primeira vez (as outras vêm em segundo
 * plano depois da primeira tela, ver prefetchPages).
 */
const PAGES = {
    today: {
        title: "Hoje",
        subtitle: "Sua meta, suas missões e o que vence hoje",
        load: () => import("./pages/today.js"),
        init: (m) => m.initTodayPage
    },
    skills: {
        title: "Habilidades",
        subtitle: "Gaste seus pontos de habilidade nos 5 ramos",
        load: () => import("./pages/skills.js"),
        init: (m) => m.initSkillsPage
    },
    dashboard: {
        title: "Estatísticas",
        subtitle: "Sua visão geral de progresso",
        load: () => import("./pages/dashboard.js"),
        init: (m) => m.initDashboardPage
    },
    tasks: {
        title: "Tarefas",
        subtitle: "Gerencie suas tarefas e avance na sua jornada",
        load: () => import("./pages/tasks.js"),
        init: (m) => m.initTasksPage
    },
    teams: {
        title: "Times",
        subtitle: "Seu time, o chefão da semana e seus amigos",
        load: () => import("./pages/teams.js"),
        init: (m) => m.initTeamsPage
    },
    rewards: {
        title: "Recompensas",
        subtitle: "Troque seus pontos por recompensas",
        load: () => import("./pages/rewards.js"),
        init: (m) => m.initRewardsPage
    },
    armory: {
        title: "Arsenal",
        subtitle: "Loja, equipamentos e a mochila do seu herói",
        load: () => import("./pages/armory.js"),
        init: (m) => m.initArmoryPage
    },
    journey: {
        title: "Jornada",
        subtitle: "A história da sua evolução",
        load: () => import("./pages/journey.js"),
        init: (m) => m.initJourneyPage
    },
    profile: {
        title: "Perfil",
        subtitle: "Consulte sua evolução, conquistas e preferências",
        load: () => import("./pages/profile/profile.page.js"),
        init: (m) => m.initProfilePage
    },
    help: {
        title: "Ajuda",
        subtitle: "Consulte o Manual da Guilda",
        load: () => import("./pages/help.js"),
        init: (m) => m.initHelpPage
    }
};

function registerApplicationRoutes() {
    for (const [name, page] of Object.entries(PAGES)) {
        registerRoute(name, {
            title: page.title,
            subtitle: page.subtitle,
            render: async (container, headerAction) => page.init(await page.load())(container, headerAction)
        });
    }
}

/** Depois da primeira tela, baixa as outras páginas sem pressa: trocar de aba fica instantâneo. */
function prefetchPages() {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
    idle(() => Object.values(PAGES).forEach((page) => page.load().catch(() => {})));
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
     * Indicadores (conquistas pendentes, PH livres) e personagem (quem ainda não tem cria antes
     * do guia), juntos: um não depende do outro.
     */
    await Promise.all([refreshAchievementBadges(), initializeCharacter(), initializeNavigation(getCurrentRoute())]);

    /*
     * O Guia Inicial só é consultado depois que
     * a primeira rota terminou sua renderização.
     */
    await initializeOnboarding();

    prefetchPages();

}

document.addEventListener(
    "DOMContentLoaded",
    initApplication
);