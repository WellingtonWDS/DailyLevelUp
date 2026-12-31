import {
    icon
} from "../../ui/icons.ui.js";

import { getUser } from "../../auth.js";
import { escapeHtml } from "../../shared/format.js";

import {
    setupLogout
} from "../../ui/logout.ui.js";

import {
    connectorSectionTemplate,
    initConnectorSection
} from "../../ui/connector.ui.js";
import { notificationsSectionTemplate, initNotificationsSection } from "../../ui/notifications.ui.js";


/**
 * Retorna o template da aba Conta.
 */
function getProfileAccountTemplate() {

    const user = getUser();

    return `
        <section class="space-y-5">

            <article
                class="
                    rounded-2xl
                    border
                    border-game-edge
                    bg-game-panel
                    p-5
                    sm:p-6
                "
            >
                <div
                    class="
                        flex
                        items-start
                        gap-4
                    "
                >
                    <div
                        class="
                            flex
                            h-12
                            w-12
                            flex-shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-purple-500/30
                            bg-purple-500/10
                            text-purple-400
                        "
                        aria-hidden="true"
                    >
                        ${icon(
                            "settings",
                            "h-6 w-6"
                        )}
                    </div>

                    <div>
                        <h2
                            class="
                                text-lg
                                font-semibold
                                text-white
                            "
                        >
                            Conta
                        </h2>

                        <p
                            class="
                                mt-1
                                text-sm
                                text-gray-400
                            "
                        >
                            Gerencie seus dados pessoais,
                            credenciais e sua sessão.
                        </p>
                    </div>
                </div>
            </article>

            <article
                class="
                    rounded-2xl
                    border
                    border-game-edge
                    bg-game-panel
                    p-5
                    sm:p-6
                "
            >
                <div>
                    <h3 class="font-semibold text-white">
                        Dados da conta
                    </h3>

                    <p class="mt-1 text-sm text-gray-500">
                        O nome de usuário é como seus amigos te encontram.
                    </p>
                </div>

                <div
                    class="
                        mt-6
                        grid
                        gap-4
                        sm:grid-cols-2
                    "
                >
                    <div
                        class="
                            rounded-xl
                            border
                            border-game-edge
                            bg-game-deep
                            p-4
                        "
                    >
                        <p class="text-xs text-gray-500">
                            Nome de usuário
                        </p>

                        <p class="mt-1 text-sm text-gray-300">
                            ${user?.username ? `@${escapeHtml(user.username)}` : "—"}
                        </p>
                    </div>

                    <div
                        class="
                            rounded-xl
                            border
                            border-game-edge
                            bg-game-deep
                            p-4
                        "
                    >
                        <p class="text-xs text-gray-500">
                            E-mail
                        </p>

                        <p class="mt-1 break-all text-sm text-gray-300">
                            ${escapeHtml(user?.email || "—")}
                        </p>
                    </div>
                </div>
            </article>

            ${notificationsSectionTemplate()}

            ${connectorSectionTemplate()}

            <article
                class="
                    rounded-2xl
                    border
                    border-red-500/20
                    bg-game-panel
                    p-5
                    sm:p-6
                "
            >
                <div>
                    <h3 class="font-semibold text-white">
                        Sessão
                    </h3>

                    <p class="mt-1 text-sm text-gray-500">
                        Encerre sua sessão neste dispositivo.
                    </p>
                </div>

                <div
                    class="
                        mt-5
                        border-t
                        border-game-edge
                        pt-5
                    "
                >
                    <button
                        type="button"
                        data-action="logout"
                        class="
                            inline-flex
                            w-full
                            items-center
                            justify-center
                            gap-2
                            rounded-xl
                            border
                            border-red-500/30
                            bg-red-500/10
                            px-4
                            py-3
                            font-medium
                            text-red-400
                            transition
                            hover:bg-red-500/20
                            focus:outline-none
                            focus:ring-2
                            focus:ring-red-500/50
                            sm:w-auto
                        "
                    >
                        ${icon(
                            "logout",
                            "h-5 w-5"
                        )}

                        <span>
                            Sair da conta
                        </span>
                    </button>
                </div>
            </article>

        </section>
    `;

}


/**
 * Inicializa a aba Conta.
 */
export function initAccountTab(
    container
) {

    if (!container) {

        throw new Error(
            "O container da aba Conta não foi informado."
        );

    }

    container.innerHTML =
        getProfileAccountTemplate();

    setupLogout();

    initConnectorSection(container);
    initNotificationsSection(container);

}