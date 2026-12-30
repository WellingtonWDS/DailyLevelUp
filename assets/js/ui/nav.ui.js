/**
 * ============================================================
 * Daily Level Up
 * Navegação: botão "Mais" da barra do celular e selo de PH livres
 * ============================================================
 *
 * A barra do celular tem espaço para 5 botões. As telas que ficam de fora (e Ajuda e Sair, que
 * no computador ficam no rodapé do menu lateral) abrem num menu por baixo.
 */

import { ROUTE_RENDERED_EVENT, navigateTo } from "../router.js";
import { getSkillTree } from "../services/skills.service.js";
import { openActionSheet } from "./action-sheet.ui.js";
import { PROGRESS_EVENT } from "./hud.ui.js";
import { confirmLogout } from "./logout.ui.js";

export const MORE_PAGES = [
    { route: "skills", label: "Habilidades", icon: "skillTree" },
    { route: "armory", label: "Arsenal", icon: "sword" },
    { route: "teams", label: "Times", icon: "users" },
    { route: "journey", label: "Jornada", icon: "map" },
    { route: "dashboard", label: "Estatísticas", icon: "analytics" },
    { route: "help", label: "Ajuda", icon: "helpCircle" }
];

let freePoints = 0;

function openMoreMenu() {
    openActionSheet({
        title: "Mais",
        actions: [
            ...MORE_PAGES.map((page) => ({
                icon: page.icon,
                label: page.route === "skills" && freePoints > 0 ? `${page.label} · ${freePoints} PH livres` : page.label,
                onClick: () => navigateTo(page.route)
            })),
            { icon: "logout", label: "Sair", onClick: confirmLogout }
        ]
    });
}

function highlightMore(route) {
    const button = document.querySelector("[data-more-menu]");
    if (!button) return;
    const active = MORE_PAGES.some((page) => page.route === route);
    button.classList.toggle("nav-active", active);
    button.classList.toggle("text-gray-500", !active);
    button.classList.toggle("font-medium", active);
}

async function refreshSkillBadge() {
    const tree = await getSkillTree();
    freePoints = Number(tree?.data?.points?.available ?? 0);
    const desktop = document.querySelector("[data-skill-points-badge]");
    if (desktop) {
        desktop.textContent = String(freePoints);
        desktop.classList.toggle("hidden", freePoints <= 0);
    }
    document.querySelector("[data-more-badge]")?.classList.toggle("hidden", freePoints <= 0);
}

export function initializeNavigation(currentRoute) {
    document.querySelector("[data-more-menu]")?.addEventListener("click", openMoreMenu);

    let lastRoute = currentRoute;
    highlightMore(currentRoute);
    window.addEventListener(ROUTE_RENDERED_EVENT, (event) => {
        const route = event.detail?.routeName;
        highlightMore(route);
        if (lastRoute === "skills") refreshSkillBadge(); // saiu da árvore: pode ter gastado PH
        lastRoute = route;
    });
    window.addEventListener(PROGRESS_EVENT, () => refreshSkillBadge());
    return refreshSkillBadge();
}
