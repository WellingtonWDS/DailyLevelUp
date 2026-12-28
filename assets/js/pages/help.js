/**
 * ============================================================
 * Daily Level Up
 * Manual da Guilda
 * ============================================================
 */

import {
    icon
} from "../ui/icons.ui.js";

import {
    confirmAction
} from "../ui/confirm.ui.js";

import {
    restartAndOpenInitialGuide
} from "../onboarding/onboarding.controller.js";


/**
 * Conteúdo inicial do Manual da Guilda.
 *
 * Nesta primeira versão, os artigos permanecem
 * estáticos no frontend. Futuramente poderão ser
 * migrados para o banco.
 */
const HELP_SECTIONS =
    Object.freeze([

        Object.freeze({
            id:
                "getting-started",

            icon:
                "star",

            title:
                "Primeiros passos",

            description:
                "Entenda o fluxo básico da sua jornada.",

            articles: Object.freeze([
                Object.freeze({
                    title:
                        "Como começar",

                    content:
                        "Crie tarefas relacionadas aos hábitos, responsabilidades " +
                        "e objetivos que deseja desenvolver. Ao concluir uma tarefa, " +
                        "você poderá receber XP e pontos."
                }),

                Object.freeze({
                    title:
                        "Tarefas e prazos",

                    content:
                        "As tarefas organizam sua rotina. Para que uma conclusão seja " +
                        "considerada em determinadas mecânicas, como a sequência, ela " +
                        "precisa atender às regras e aos prazos definidos pelo sistema."
                }),

                Object.freeze({
                    title:
                        "Dashboard",

                    content:
                        "O Dashboard reúne seu nível, experiência, pontos, sequência, " +
                        "indicadores de atividade e atalhos para as principais áreas."
                })
            ])
        }),

        Object.freeze({
            id:
                "progression",

            icon:
                "analytics",

            title:
                "Progressão",

            description:
                "Aprenda como seu personagem evolui.",

            articles: Object.freeze([
                Object.freeze({
                    title:
                        "Experiência e níveis",

                    content:
                        "O XP representa sua evolução acumulada. Ao alcançar o requisito " +
                        "do próximo nível, seu nível atual é atualizado automaticamente."
                }),

                Object.freeze({
                    title:
                        "Limite diário de XP",

                    content:
                        "Tarefas podem estar sujeitas ao limite diário de XP. Recompensas " +
                        "de conquistas são concedidas integralmente e não são reduzidas " +
                        "por esse limite."
                }),

                Object.freeze({
                    title:
                        "Pontos",

                    content:
                        "Pontos constituem a economia do Daily Level Up. Eles podem ser " +
                        "recebidos por tarefas e conquistas e utilizados na área de recompensas."
                })
            ])
        }),

        Object.freeze({
            id:
                "consistency",

            icon:
                "fire",

            title:
                "Consistência e escudos",

            description:
                "Proteja e desenvolva sua sequência diária.",

            articles: Object.freeze([
                Object.freeze({
                    title:
                        "Como a sequência funciona",

                    content:
                        "A sequência aumenta quando você conclui pelo menos uma tarefa " +
                        "qualificada dentro do prazo em dias consecutivos."
                }),

                Object.freeze({
                    title:
                        "Escudos de Sequência",

                    content:
                        "Você pode possuir até três escudos. Quando existem dias faltantes, " +
                        "os escudos disponíveis são consumidos automaticamente para tentar " +
                        "preservar a sequência."
                }),

                Object.freeze({
                    title:
                        "Quando os escudos não são suficientes",

                    content:
                        "Se a quantidade de dias perdidos for superior ao saldo disponível, " +
                        "os escudos existentes são consumidos e a sequência é interrompida."
                })
            ])
        }),

        Object.freeze({
            id:
                "achievements",

            icon:
                "award",

            title:
                "Conquistas",

            description:
                "Desbloqueie marcos e colete recompensas.",

            articles: Object.freeze([
                Object.freeze({
                    title:
                        "Desbloqueio",

                    content:
                        "As conquistas são liberadas quando você alcança seus requisitos. " +
                        "Algumas acompanham tarefas, XP, pontos, níveis ou dias de sequência."
                }),

                Object.freeze({
                    title:
                        "Coleta de recompensas",

                    content:
                        "Após desbloquear uma conquista, abra a área de Conquistas no Perfil " +
                        "e resgate suas recompensas."
                }),

                Object.freeze({
                    title:
                        "Escudos como recompensa",

                    content:
                        "Algumas conquistas também concedem Escudos de Sequência. Caso seu " +
                        "saldo já esteja no limite, a quantidade excedente não é armazenada."
                })
            ])
        }),

        Object.freeze({
            id:
                "rewards",

            icon:
                "gift",

            title:
                "Recompensas",

            description:
                "Transforme seu progresso em benefícios pessoais.",

            articles: Object.freeze([
                Object.freeze({
                    title:
                        "Como funcionam",

                    content:
                        "As recompensas permitem trocar os pontos acumulados por benefícios " +
                        "cadastrados no sistema."
                }),

                Object.freeze({
                    title:
                        "Recompensas personalizadas",

                    content:
                        "Você pode organizar recompensas coerentes com seus objetivos, como " +
                        "momentos de lazer, compras planejadas ou experiências."
                })
            ])
        })

    ]);


/**
 * Gera os artigos de uma seção.
 */
function getHelpArticlesTemplate(
    articles
) {

    return articles
        .map(
            (article) => `
                <details
                    class="
                        group
                        border-t
                        border-game-edge
                        py-4
                        first:border-t-0
                        first:pt-0
                        last:pb-0
                    "
                >
                    <summary
                        class="
                            flex
                            cursor-pointer
                            list-none
                            items-center
                            justify-between
                            gap-4
                            font-medium
                            text-gray-200
                        "
                    >
                        <span>
                            ${article.title}
                        </span>

                        <span
                            class="
                                flex
                                items-center
                                justify-center
                                text-gray-500
                                transition
                                group-open:rotate-180
                            "
                            aria-hidden="true"
                        >
                            ${icon(
                                "chevronDown",
                                "h-4 w-4"
                            )}
                        </span>
                    </summary>

                    <p
                        class="
                            mt-3
                            text-sm
                            leading-relaxed
                            text-gray-400
                        "
                    >
                        ${article.content}
                    </p>
                </details>
            `
        )
        .join("");

}


/**
 * Gera uma seção do manual.
 */
function getHelpSectionTemplate(
    section
) {

    return `
        <article
            id="help-${section.id}"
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
                <span
                    class="
                        flex
                        h-11
                        w-11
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
                        section.icon,
                        "h-5 w-5"
                    )}
                </span>

                <div>
                    <h2
                        class="
                            text-lg
                            font-semibold
                            text-white
                        "
                    >
                        ${section.title}
                    </h2>

                    <p
                        class="
                            mt-1
                            text-sm
                            text-gray-500
                        "
                    >
                        ${section.description}
                    </p>
                </div>
            </div>

            <div class="mt-6">
                ${getHelpArticlesTemplate(
                    section.articles
                )}
            </div>
        </article>
    `;

}


/**
 * Retorna o template completo do Manual.
 */
function getHelpPageTemplate() {

    return `
        <section
            class="
                mx-auto
                max-w-5xl
                space-y-5
            "
        >
            <article
                class="
                    overflow-hidden
                    rounded-2xl
                    border
                    border-purple-500/20
                    bg-gradient-to-br
                    from-game-high
                    to-game-panel
                    p-5
                    sm:p-6
                "
            >
                <div
                    class="
                        flex
                        flex-col
                        gap-5
                        sm:flex-row
                        sm:items-center
                        sm:justify-between
                    "
                >
                    <div
                        class="
                            flex
                            items-start
                            gap-4
                        "
                    >
                        <span
                            class="
                                flex
                                h-14
                                w-14
                                flex-shrink-0
                                items-center
                                justify-center
                                rounded-2xl
                                border
                                border-purple-500/30
                                bg-purple-500/10
                                text-purple-400
                            "
                            aria-hidden="true"
                        >
                            ${icon(
                                "bookOpen",
                                "h-7 w-7"
                            )}
                        </span>

                        <div>
                            <p
                                class="
                                    text-xs
                                    font-medium
                                    uppercase
                                    tracking-wide
                                    text-purple-400
                                "
                            >
                                Central de conhecimento
                            </p>

                            <h2
                                class="
                                    mt-1
                                    text-xl
                                    font-bold
                                    text-white
                                "
                            >
                                Manual da Guilda
                            </h2>

                            <p
                                class="
                                    mt-2
                                    max-w-2xl
                                    text-sm
                                    leading-relaxed
                                    text-gray-400
                                "
                            >
                                Consulte as regras dos sistemas,
                                revise conceitos importantes e
                                reinicie o Guia Inicial quando precisar.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        id="help-restart-guide"
                        class="
                            inline-flex
                            w-full
                            flex-shrink-0
                            items-center
                            justify-center
                            gap-2
                            rounded-xl
                            border
                            border-purple-500/30
                            bg-purple-500/10
                            px-4
                            py-3
                            text-sm
                            font-semibold
                            text-purple-300
                            transition
                            hover:bg-purple-500/20
                            sm:w-auto
                        "
                    >
                        ${icon(
                            "rotateCcw",
                            "h-4 w-4"
                        )}

                        Reiniciar Guia Inicial
                    </button>
                </div>
            </article>

            <nav
                class="
                    flex
                    gap-2
                    overflow-x-auto
                    rounded-xl
                    border
                    border-game-edge
                    bg-game-panel
                    p-2
                "
                aria-label="Seções do Manual da Guilda"
            >
                ${
                    HELP_SECTIONS
                        .map(
                            (section) => `
                                <a
                                    href="#help-${section.id}"
                                    class="
                                        inline-flex
                                        flex-shrink-0
                                        items-center
                                        gap-2
                                        rounded-lg
                                        px-3
                                        py-2
                                        text-sm
                                        text-gray-400
                                        transition
                                        hover:bg-game-raise
                                        hover:text-white
                                    "
                                >
                                    ${icon(
                                        section.icon,
                                        "h-4 w-4"
                                    )}

                                    ${section.title}
                                </a>
                            `
                        )
                        .join("")
                }
            </nav>

            ${
                HELP_SECTIONS
                    .map(
                        getHelpSectionTemplate
                    )
                    .join("")
            }
        </section>
    `;

}


/**
 * Configura o reinício do Guia Inicial.
 */
function setupRestartGuide() {

    const button =
        document.getElementById(
            "help-restart-guide"
        );

    if (!button) {
        return;
    }

    button.addEventListener(
        "click",
        async () => {

            const confirmed =
                await confirmAction({
                    title:
                        "Reiniciar o Guia Inicial?",

                    message:
                        "O tutorial voltará à primeira etapa e será aberto no Dashboard.",

                    confirmText:
                        "Reiniciar guia",

                    cancelText:
                        "Cancelar",

                    icon:
                        "rotateCcw",

                    variant:
                        "primary"
                });

            if (!confirmed) {
                return;
            }

            button.disabled =
                true;

            try {

                const response =
                    await restartAndOpenInitialGuide();

                if (!response.success) {

                    throw new Error(
                        response.data?.message ||
                        "Não foi possível reiniciar o Guia Inicial."
                    );

                }

            } catch (error) {

                console.error(
                    "Erro ao reiniciar o Guia Inicial pelo Manual:",
                    error
                );

                button.disabled =
                    false;

            }

        }
    );

}


/**
 * Inicializa a página de Ajuda.
 */
export function initHelpPage(
    container
) {

    if (!container) {

        throw new Error(
            "O container do Manual da Guilda não foi informado."
        );

    }

    container.innerHTML =
        getHelpPageTemplate();

    setupRestartGuide();

}