/**
 * ============================================================
 * Daily Level Up
 * Confirm Modal UI
 * ============================================================
 */

import {
    icon as renderIcon
} from "./icons.ui.js";

let modalElements = null;
let pendingResolver = null;

/**
 * Garante que o modal exista no DOM.
 */
function ensureConfirmModal() {

    if (modalElements?.modal?.isConnected) {
        return modalElements;
    }

    const wrapper = document.createElement("div");

    wrapper.innerHTML = `
        <div
            id="confirm-modal"
            class="hidden fixed inset-0 z-[90]
                   bg-black/70 px-4
                   items-center justify-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            aria-describedby="confirm-modal-message"
        >

            <div
                id="confirm-modal-panel"
                class="w-full max-w-sm
                       rounded-2xl
                       border border-[#2A2A2A]
                       bg-[#1E1E1E]
                       p-6
                       shadow-2xl"
            >

                <div class="text-center">

                    <div
                        id="confirm-modal-icon"
                        class="mb-3 text-4xl"
                        aria-hidden="true"
                    >
                        ${renderIcon("info", "h-4 w-4")}
                    </div>

                    <h2
                        id="confirm-modal-title"
                        class="text-lg font-semibold"
                    >
                        Confirmar ação
                    </h2>

                    <p
                        id="confirm-modal-message"
                        class="mt-2 text-sm
                               leading-relaxed
                               text-gray-400"
                    >
                        Tem certeza?
                    </p>

                </div>

                <div
                    class="mt-6 flex
                           flex-col-reverse
                           gap-3 sm:flex-row"
                >

                    <button
                        type="button"
                        id="confirm-modal-cancel"
                        class="flex-1 rounded-lg
                               bg-[#2A2A2A]
                               px-4 py-2.5
                               text-sm font-medium
                               text-gray-300
                               transition
                               hover:bg-[#363636]"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        id="confirm-modal-confirm"
                        class="flex flex-1
                               items-center justify-center
                               gap-2 rounded-lg
                               bg-purple-600
                               px-4 py-2.5
                               text-sm font-semibold
                               text-white transition
                               hover:bg-purple-700"
                    >
                        Confirmar
                    </button>

                </div>

            </div>

        </div>
    `;

    const modal =
        wrapper.firstElementChild;

    document.body.appendChild(modal);

    modalElements = {
        modal,
        panel:
            modal.querySelector(
                "#confirm-modal-panel"
            ),

        icon:
            modal.querySelector(
                "#confirm-modal-icon"
            ),

        title:
            modal.querySelector(
                "#confirm-modal-title"
            ),

        message:
            modal.querySelector(
                "#confirm-modal-message"
            ),

        cancelButton:
            modal.querySelector(
                "#confirm-modal-cancel"
            ),

        confirmButton:
            modal.querySelector(
                "#confirm-modal-confirm"
            )
    };

    bindConfirmModalEvents();

    return modalElements;

}

/**
 * Fecha o modal e resolve a Promise.
 */
function resolveConfirmation(result) {

    if (!modalElements) {
        return;
    }

    modalElements.modal.classList.add("hidden");
    modalElements.modal.classList.remove("flex");

    document.body.classList.remove("overflow-hidden");

    if (pendingResolver) {
        pendingResolver(result);
        pendingResolver = null;
    }

}

/**
 * Configura eventos do modal.
 */
function bindConfirmModalEvents() {

    modalElements.cancelButton.addEventListener(
        "click",
        () => {
            resolveConfirmation(false);
        }
    );

    modalElements.confirmButton.addEventListener(
        "click",
        () => {
            resolveConfirmation(true);
        }
    );

    modalElements.modal.addEventListener(
        "click",
        (event) => {

            if (event.target === modalElements.modal) {
                resolveConfirmation(false);
            }

        }
    );

    document.addEventListener(
        "keydown",
        (event) => {

            if (
                event.key === "Escape" &&
                !modalElements.modal.classList.contains("hidden")
            ) {
                resolveConfirmation(false);
            }

        }
    );

}

/**
 * Exibe um modal de confirmação.
 *
 * Retorna:
 * true  → confirmou
 * false → cancelou
 */
export function confirmAction({
    title = "Confirmar ação",
    message = "Tem certeza de que deseja continuar?",
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    icon = "info",
    variant = "primary"
} = {}) {

    const elements =
        ensureConfirmModal();

    elements.title.textContent = title;
    elements.message.textContent = message;

    elements.icon.classList.remove(
        "text-purple-400",
        "text-green-400",
        "text-red-400"
    );

    if (variant === "success") {

        elements.icon.classList.add(
            "text-green-400"
        );

    } else if (variant === "danger") {

        elements.icon.classList.add(
            "text-red-400"
        );

    } else {

        elements.icon.classList.add(
            "text-purple-400"
        );

    }
    elements.icon.innerHTML =
        renderIcon(
            renderIcon,
            "h-7 w-7"
        );

    elements.confirmButton.textContent =
        confirmText;

    elements.cancelButton.textContent =
        cancelText;

    /*
     * Remove estilos anteriores.
     */
    elements.confirmButton.classList.remove(
        "bg-purple-600",
        "hover:bg-purple-700",
        "bg-green-600",
        "hover:bg-green-700",
        "bg-red-600",
        "hover:bg-red-700"
    );

    if (variant === "success") {

        elements.confirmButton.classList.add(
            "bg-green-600",
            "hover:bg-green-700"
        );

    } else if (variant === "danger") {

        elements.confirmButton.classList.add(
            "bg-red-600",
            "hover:bg-red-700"
        );

    } else {

        elements.confirmButton.classList.add(
            "bg-purple-600",
            "hover:bg-purple-700"
        );

    }

    elements.modal.classList.remove("hidden");
    elements.modal.classList.add("flex");

    document.body.classList.add("overflow-hidden");

    window.setTimeout(() => {
        elements.confirmButton.focus();
    }, 0);

    return new Promise((resolve) => {

        /*
         * Se já houver uma confirmação pendente,
         * encerra a anterior como cancelada.
         */
        if (pendingResolver) {
            pendingResolver(false);
        }

        pendingResolver = resolve;

    });

}