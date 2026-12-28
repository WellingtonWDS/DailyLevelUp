/**
 * ============================================================
 * Daily Level Up
 * Floating Action Button
 * ============================================================
 */

import {
    icon as renderIcon
} from "./icons.ui.js";

let fabElement = null;
let currentContainer = null;

const COLOR_CLASSES = {

    purple: [
        "bg-purple-600",
        "hover:bg-purple-700"
    ],

    green: [
        "bg-green-600",
        "hover:bg-green-700"
    ],

    blue: [
        "bg-blue-600",
        "hover:bg-blue-700"
    ],

    red: [
        "bg-red-600",
        "hover:bg-red-700"
    ],

    amber: [
        "bg-amber-500",
        "hover:bg-amber-600"
    ],

    gray: [
        "bg-game-raise",
        "hover:bg-game-high"
    ]

};

function applyFabColor(
    fab,
    color
) {

    Object.values(COLOR_CLASSES)
        .flat()
        .forEach(

            (className) => {

                fab.classList.remove(
                    className
                );

            }

        );

    const colors =
        COLOR_CLASSES[color] ??
        COLOR_CLASSES.purple;

    fab.classList.add(
        ...colors
    );

}

/**
 * Obtém o botão global.
 */
function getFab() {

    if (!fabElement) {

        fabElement =
            document.getElementById("fab-btn");

    }

    return fabElement;

}

/**
 * Exibe o FAB.
 */
export function showFab({

    icon="plus",

    color="purple",

    ariaLabel="Ação",

    container=null,

    onClick

}) {

    const fab = getFab();

    if (!fab) {

        console.warn(
            "FAB global não encontrado."
        );

        return;

    }

    /*
     * Remove o espaçamento do container anterior,
     * caso exista.
     */
    if (
        currentContainer &&
        currentContainer !== container
    ) {

        currentContainer.classList.remove(
            "pb-24"
        );

    }

    currentContainer = container;

    if (currentContainer) {

        currentContainer.classList.add(
            "pb-24"
        );

    }

    fab.innerHTML =
        renderIcon(
            icon,
            [
                "flex",
                "h-6",
                "w-6",
                "items-center",
                "justify-center",
                "leading-none"
            ].join(" ")
        );

    applyFabColor(
        fab,
        color
    );

    fab.setAttribute(
        "aria-label",
        ariaLabel
    );

    fab.classList.remove(
        "hidden"
    );

    fab.onclick = onClick;

}

/**
 * Oculta o FAB.
 */
export function hideFab() {

    const fab = getFab();

    if (!fab) {
        return;
    }

    if (currentContainer) {

        currentContainer.classList.remove(
            "pb-24"
        );

        currentContainer = null;

    }

    applyFabColor(
        fab,
        "purple"
    );

    fab.classList.add(
        "hidden"
    );

    fab.onclick = null;

    fab.innerHTML =
        renderIcon(
            "plus",
            [
                "flex",
                "h-6",
                "w-6",
                "items-center",
                "justify-center",
                "leading-none"
            ].join(" ")
        );

    fab.setAttribute(
        "aria-label",
        "Ação"
    );

}