/**
 * ============================================================
 * Daily Level Up
 * App instalável: registra o service worker e mostra "Instalar" quando o navegador oferece
 * ============================================================
 */

let installPrompt = null;

export function registerPwa() {
    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Service worker não registrado:", error));
    }

    window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        installPrompt = event;
        document.querySelectorAll("[data-install-app]").forEach((b) => b.classList.remove("hidden"));
    });

    window.addEventListener("appinstalled", () => {
        installPrompt = null;
        document.querySelectorAll("[data-install-app]").forEach((b) => b.classList.add("hidden"));
    });

    document.addEventListener("click", async (event) => {
        const button = event.target.closest?.("[data-install-app]");
        if (!button || !installPrompt) return;
        installPrompt.prompt();
        await installPrompt.userChoice.catch(() => null);
        installPrompt = null;
        button.classList.add("hidden");
    });
}
