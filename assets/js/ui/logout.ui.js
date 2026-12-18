import { logout } from "../auth.js";
import { confirmAction } from "./confirm.ui.js";

/**
 * Pergunta antes de sair: um toque errado no menu não derruba a sessão.
 */
export async function confirmLogout() {
    const confirmed = await confirmAction({
        title: "Sair da conta",
        message: "Deseja realmente sair? Você precisará entrar de novo com e-mail e senha.",
        confirmText: "Sair",
        cancelText: "Cancelar",
        icon: "logout",
        variant: "danger"
    });

    if (confirmed) {
        logout();
    }
}

/**
 * Liga os botões [data-action="logout"] presentes no DOM (uma vez por botão).
 */
export function setupLogout() {
    document.querySelectorAll("[data-action='logout']").forEach((button) => {
        if (button.dataset.logoutInitialized === "true") {
            return;
        }

        button.dataset.logoutInitialized = "true";
        button.addEventListener("click", confirmLogout);
    });
}
