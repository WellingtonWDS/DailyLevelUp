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

/**
 * Evento emitido quando uma rota termina de renderizar.
 */
export const ROUTE_RENDERED_EVENT =
    "dlu:route-rendered";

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

/** Página inicial: a tela Hoje (versão 1.2). */
export const DEFAULT_ROUTE = "today";

/**
 * Obtém a rota atual pela URL.
 */
export function getCurrentRoute() {

    return window.location.hash
        .replace("#", "")
        .trim() || DEFAULT_ROUTE;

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
 * Informa à aplicação que uma rota terminou
 * sua tentativa de renderização.
 */
function dispatchRouteRendered({
    routeName,
    success,
    error = null
}) {

    window.dispatchEvent(
        new CustomEvent(
            ROUTE_RENDERED_EVENT,
            {
                detail: {
                    routeName,
                    success,
                    error
                }
            }
        )
    );

}

/**
 * Renderiza uma rota.
 */
export async function renderRoute(
    routeName
) {

    const route =
        routes.get(routeName) ||
        routes.get(DEFAULT_ROUTE);

    if (!route) {

        throw new Error(
            `A rota padrão ${DEFAULT_ROUTE} não foi registrada.`
        );

    }

    const resolvedRouteName =
        routes.has(routeName)
            ? routeName
            : DEFAULT_ROUTE;

    updateNavigation(
        resolvedRouteName
    );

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

    if (
        typeof route.render !==
        "function"
    ) {

        const error =
            new Error(
                "A rota não possui uma função de renderização."
            );

        showRouteError(
            error.message
        );

        dispatchRouteRendered({
            routeName:
                resolvedRouteName,

            success:
                false,

            error
        });

        return {
            success:
                false,

            routeName:
                resolvedRouteName,

            error
        };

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
         * As páginas que utilizam o botão adicionam
         * novamente quando necessário.
         */
        contentElement.classList.remove(
            "pb-24"
        );

        await route.render(
            contentElement,
            headerActionElement
        );

        dispatchRouteRendered({
            routeName:
                resolvedRouteName,

            success:
                true
        });

        return {
            success:
                true,

            routeName:
                resolvedRouteName,

            error:
                null
        };

    } catch (error) {

        console.error(
            `Erro ao renderizar a rota "${resolvedRouteName}":`,
            error
        );

        showRouteError(
            "Ocorreu um erro inesperado ao carregar o conteúdo."
        );

        dispatchRouteRendered({
            routeName:
                resolvedRouteName,

            success:
                false,

            error
        });

        return {
            success:
                false,

            routeName:
                resolvedRouteName,

            error
        };

    }

}

/**
 * Navega para outra rota.
 *
 * Se a rota já estiver aberta, força sua
 * renderização e aguarda a conclusão.
 */
export async function navigateTo(
    routeName
) {

    const targetRoute =
        routes.has(routeName)
            ? routeName
            : DEFAULT_ROUTE;

    if (
        getCurrentRoute() ===
        targetRoute
    ) {

        return await renderRoute(
            targetRoute
        );

    }

    window.location.hash =
        targetRoute;

    return {
        success:
            true,

        routeName:
            targetRoute,

        navigationPending:
            true
    };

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
export async function startRouter({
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
        async () => {

            await renderRoute(
                getCurrentRoute()
            );

        }
    );

    return await renderRoute(
        getCurrentRoute()
    );

}