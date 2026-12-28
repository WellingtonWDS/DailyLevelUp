import {
    icon
} from "../../ui/icons.ui.js";


/**
 * Retorna o template da aba Progressão.
 */
function getProfileProgressionTemplate() {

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
                            "award",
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
                            Progressão
                        </h2>

                        <p
                            class="
                                mt-1
                                text-sm
                                text-gray-400
                            "
                        >
                            Evolua seus atributos, distribua pontos
                            e desenvolva novas habilidades.
                        </p>
                    </div>
                </div>

                <div
                    class="
                        mt-6
                        rounded-xl
                        border
                        border-dashed
                        border-game-edge2
                        bg-game-deep
                        p-6
                        text-center
                    "
                >
                    <p
                        class="
                            font-medium
                            text-gray-300
                        "
                    >
                        Sistema de progressão em desenvolvimento
                    </p>

                    <p
                        class="
                            mt-2
                            text-sm
                            text-gray-500
                        "
                    >
                        Esta área receberá atributos, pontos de
                        habilidade e a árvore de habilidades.
                    </p>
                </div>
            </article>

        </section>
    `;

}


/**
 * Inicializa a aba Progressão.
 */
export function initProgressionTab(
    container
) {

    if (!container) {

        throw new Error(
            "O container da aba Progressão não foi informado."
        );

    }

    container.innerHTML =
        getProfileProgressionTemplate();

}