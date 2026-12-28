/**
 * ============================================================
 * Daily Level Up
 * Action Sheet
 * ============================================================
 */
import {
    icon
} from "./icons.ui.js";


let overlayElement = null;

let sheetElement = null;

let currentActions = [];

function ensureActionSheet() {

    if (overlayElement) {
        return;
    }

    overlayElement =
        document.createElement("div");

    overlayElement.id =
        "action-sheet-overlay";

    overlayElement.className = `
        fixed inset-0
        z-[999]
        hidden
        items-end
        justify-center
        bg-black/70
    `;

    overlayElement.innerHTML = `

        <div
            id="action-sheet"
            class="
                w-full
                rounded-t-3xl
                bg-game-panel
                border-t border-game-edge
                shadow-2xl

                translate-y-full
                transition-transform
                duration-300
            "
        >

            <div
                class="
                    flex
                    justify-center
                    pt-3
                "
            >

                <div
                    class="
                        h-1.5
                        w-12
                        rounded-full
                        bg-game-high
                    "
                ></div>

            </div>

            <div
                id="action-sheet-content"
                class="p-5"
            ></div>

        </div>

    `;

    document.body.appendChild(
        overlayElement
    );

    sheetElement =
        document.getElementById(
            "action-sheet"
        );

    overlayElement.addEventListener(
        "click",
        (event) => {

            if (
                event.target === overlayElement
            ) {

                closeActionSheet();

            }

        }
    );

}

export function openActionSheet({

    title = "",

    actions = []

}) {

    ensureActionSheet();

    currentActions =
        actions;

    const container =
        document.getElementById(
            "action-sheet-content"
        );

    container.innerHTML = `

        <h2
            class="
                mb-5
                text-center
                text-lg
                font-semibold
            "
        >
            ${title}
        </h2>

        ${actions
            .map(
                (action, index) => `

                    <button

                        type="button"

                        data-index="${index}"

                        class="
                            flex
                            w-full
                            items-center
                            gap-4

                            rounded-xl

                            px-4
                            py-4

                            hover:bg-game-raise

                            transition
                        "

                    >

                        <span
                            class="
                                flex
                                h-10
                                w-10
                                flex-shrink-0
                                items-center
                                justify-center
                                rounded-xl
                                bg-purple-500/10
                                text-purple-400
                            "
                            aria-hidden="true"
                        >
                            ${icon(
                                action.icon || "circle",
                                "h-5 w-5"
                            )}
                        </span>

                        <span
                            class="
                                text-left
                                text-base
                            "
                        >
                            ${action.label}
                        </span>

                    </button>

                `
            )
            .join("")}

        <button

            id="action-sheet-cancel"

            class="
                mt-4

                w-full

                rounded-xl

                bg-game-raise

                py-4

                text-center

                font-medium

                hover:bg-game-high

                transition
            "

        >

            Cancelar

        </button>

    `;

    overlayElement.classList.remove(
        "hidden"
    );

    overlayElement.classList.add(
        "flex"
    );

    requestAnimationFrame(() => {

        sheetElement.classList.remove(
            "translate-y-full"
        );

    });

    container
        .querySelectorAll(
            "[data-index]"
        )
        .forEach(

            (button) => {

                button.addEventListener(
                    "click",

                    () => {

                        const index =
                            Number(
                                button.dataset.index
                            );

                        closeActionSheet();

                        currentActions[
                            index
                        ]?.onClick?.();

                    }

                );

            }

        );

    document
        .getElementById(
            "action-sheet-cancel"
        )
        .addEventListener(
            "click",
            closeActionSheet
        );

}

export function closeActionSheet() {

    if (!overlayElement) {
        return;
    }

    sheetElement.classList.add(
        "translate-y-full"
    );

    setTimeout(() => {

        overlayElement.classList.add(
            "hidden"
        );

        overlayElement.classList.remove(
            "flex"
        );

    }, 250);

}