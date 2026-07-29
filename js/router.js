/**
 * ============================================================
 * Daily Level Up
 * SPA Router
 * ============================================================
 */
import {
    hideFab
} from "./ui/fab.ui.js";

import {
    icon
} from "./ui/icons.ui.js"

const routes = new Map();

let contentElement = null;
let titleElement = null;
let subtitleElement = null;
let headerActionElement = null;


/**
 * Registra uma rota.
 *
 * Cada rota deve possuir:
 * {
 *   title: "...",
 *   subtitle: "...",
 *   render: async (container) => {}
 * }
 */
export function registerRoute(name, route) {

    routes.set(name, route);

}

/**
 * Obtém a rota atual pela URL.
 */
export function getCurrentRoute() {

    return window.location.hash
        .replace("#", "")
        .trim() || "dashboard";

}

/**
 * Atualiza o destaque visual dos menus.
 */
function updateNavigation(activeRoute) {

    document
        .querySelectorAll("[data-page]")
        .forEach((element) => {

            const isActive =
                element.dataset.page === activeRoute;

            const isDesktop =
                element.closest("aside") !== null;

            const isMobile =
                !isDesktop;

            element.classList.toggle(
                "nav-active-bg",
                isActive && isDesktop
            );

            element.classList.toggle(
                "nav-active",
                isActive && isMobile
            );

            element.classList.toggle(
                "text-gray-500",
                !isActive && isMobile
            );

            element.classList.toggle(
                "font-medium",
                isActive
            );

            if (isActive) {

                element.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                element.removeAttribute(
                    "aria-current"
                );

            }

        });

}

/**
 * Exibe um estado genérico de carregamento.
 */
function showRouteLoading() {

    contentElement.innerHTML = `
        <div
            class="min-h-[60vh] flex flex-col
                   items-center justify-center gap-4"
        >
            <div class="spinner"></div>

            <p class="text-sm text-gray-500">
                Carregando página...
            </p>
        </div>
    `;

}

/**
 * Exibe erro ao carregar uma rota.
 */
function showRouteError(message) {

    contentElement.innerHTML = `
        <div
            class="min-h-[60vh]
                   flex items-center justify-center"
        >
            <div
                class="w-full max-w-md
                       rounded-2xl
                       border border-red-500/20
                       bg-[#1E1E1E]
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

                <h2 class="mb-2 text-lg font-semibold">
                    Não foi possível abrir esta página
                </h2>

                <p class="text-sm text-gray-400">
                    ${message}
                </p>
            </div>
        </div>
    `;

}

/**
 * Renderiza uma rota.
 */
export async function renderRoute(routeName) {

    const route =
        routes.get(routeName) ||
        routes.get("dashboard");

    if (!route) {
        throw new Error(
            "A rota padrão dashboard não foi registrada."
        );
    }

    const resolvedRouteName =
        routes.has(routeName)
            ? routeName
            : "dashboard";

    updateNavigation(resolvedRouteName);

    titleElement.textContent =
        route.title || "";

    subtitleElement.textContent =
        route.subtitle || "";

    headerActionElement.innerHTML = "";

    /*
     * Esconde o FAB ao trocar de rota.
     * Cada página decide se deseja mostrá-lo novamente.
     */

    hideFab();

    if (typeof route.render !== "function") {

        showRouteError(
            "A rota não possui uma função de renderização."
        );

        return;

    }

    showRouteLoading();

    try {

        contentElement.classList.remove(
            "page-fade"
        );

        void contentElement.offsetWidth;

        contentElement.classList.add(
            "page-fade"
        );

        /*
         * Remove o espaçamento reservado para o FAB.
         * As páginas que utilizam o botão o adicionam novamente.
         */
        contentElement.classList.remove(
            "pb-24"
        );

        await route.render(
            contentElement,
            headerActionElement
        );

    } catch (error) {

        console.error(
            `Erro ao renderizar a rota "${resolvedRouteName}":`,
            error
        );

        showRouteError(
            "Ocorreu um erro inesperado ao carregar o conteúdo."
        );

    }

}

/**
 * Navega para outra rota.
 */
export function navigateTo(routeName) {

    const targetRoute =
        routes.has(routeName)
            ? routeName
            : "dashboard";

    if (getCurrentRoute() === targetRoute) {

        renderRoute(targetRoute);
        return;

    }

    window.location.hash = targetRoute;

}

/**
 * Configura os links que possuem data-page.
 */
function setupNavigationLinks() {

    document
        .querySelectorAll("[data-page]")
        .forEach((element) => {

            element.addEventListener(
                "click",
                (event) => {

                    event.preventDefault();

                    navigateTo(
                        element.dataset.page
                    );

                }
            );

        });

}

/**
 * Inicia o router.
 */
export function startRouter({
    contentId = "page-content",
    titleId = "page-title",
    subtitleId = "page-subtitle",
    headerActionId = "page-header-action"
} = {}) {

    contentElement =
        document.getElementById(contentId);

    titleElement =
        document.getElementById(titleId);

    subtitleElement =
        document.getElementById(subtitleId);

    headerActionElement =
        document.getElementById(
            headerActionId
        );

    const missing = [];

    if (!contentElement) {
        missing.push(contentId);
    }

    if (!titleElement) {
        missing.push(titleId);
    }

    if (!subtitleElement) {
        missing.push(subtitleId);
    }

    if (!headerActionElement) {
        missing.push(headerActionId);
    }

    if (missing.length > 0) {

        throw new Error(
            `Elementos obrigatórios do router não encontrados: ${missing.join(", ")}`
        );

    }

    setupNavigationLinks();

    window.addEventListener(
        "hashchange",
        () => {
            renderRoute(
                getCurrentRoute()
            );
        }
    );

    renderRoute(
        getCurrentRoute()
    );

}