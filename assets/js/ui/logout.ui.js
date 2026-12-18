import {
    logout
} from "../auth.js";


/**
 * Registra o comportamento dos botões de logout
 * presentes atualmente no DOM.
 */
export function setupLogout() {

    document
        .querySelectorAll(
            "[data-action='logout']"
        )
        .forEach((button) => {

            if (
                button.dataset.logoutInitialized === "true"
            ) {
                return;
            }

            button.dataset.logoutInitialized =
                "true";

            button.addEventListener(
                "click",
                logout
            );

        });

}