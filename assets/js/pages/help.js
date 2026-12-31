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
 * estáticos no frontend. Ao mudar uma regra do jogo, atualize o artigo correspondente.
 */
const HELP_SECTIONS = Object.freeze([
    Object.freeze({
        id: "getting-started",
        icon: "star",
        title: "Primeiros passos",
        description: "O caminho básico, do personagem à primeira tarefa.",
        articles: Object.freeze([
            Object.freeze({ title: "Como começar", content: "No primeiro acesso você cria o seu personagem: nome, aparência e 1 ou 2 áreas de foco, que ganham +10% de XP nas 4 primeiras semanas. Depois é só cadastrar tarefas dos hábitos que quer construir e concluí-las." }),
            Object.freeze({ title: "Tela Hoje", content: "É a página inicial: seu personagem, a meta do dia, as missões com o baú, o chefão do time, a expedição e as tarefas que vencem hoje (e as atrasadas), com o botão Concluir direto." }),
            Object.freeze({ title: "Tarefas e recorrentes", content: "Cada tarefa tem dificuldade (Simples 10 XP, Moderada 25 XP, Complexa 50 XP, além de pontos), prazo e área. Recorrentes geram as tarefas sozinhas no dia certo (diária, semanal, mensal…) e as tarefas geradas herdam a área." }),
            Object.freeze({ title: "Navegação", content: "No computador, o menu lateral leva a todas as telas. No celular, a barra de baixo tem Hoje, Tarefas, Recompensas e Perfil, e o botão Mais abre Habilidades, Arsenal, Times, Jornada, Estatísticas, Ajuda e Sair." }),
        ])
    }),
    Object.freeze({
        id: "character",
        icon: "user",
        title: "Personagem",
        description: "Atributos, patentes, títulos e como o herói cresce.",
        articles: Object.freeze([
            Object.freeze({ title: "Áreas e atributos", content: "Toda tarefa treina um atributo: Vigor (corpo e saúde), Intelecto (estudo e trabalho), Espírito (mente e bem-estar), Carisma (relações) ou Disciplina (rotina; é a área de quem não escolhe outra). O atributo ganha o mesmo XP da tarefa e sobe de nível com curva própria. O radar no Perfil compara com o seu dia 1." }),
            Object.freeze({ title: "Patentes", content: "Vêm do nível geral: Novato, Aprendiz (5), Aventureiro (10), Veterano (20), Mestre (35) e Lenda (50). A moldura do retrato muda a cada patente, e algumas liberam itens do Arsenal." }),
            Object.freeze({ title: "Títulos", content: "Conquistas grandes dão um título. Escolha qual usar e ele aparece sob o nome do personagem para você, seus amigos e o time." }),
            Object.freeze({ title: "Editar o personagem", content: "Em Perfil › Visão geral › Editar personagem. Nome e aparência mudam; atributos, nível e o retrato do dia 1 ficam como estão." }),
        ])
    }),
    Object.freeze({
        id: "progression",
        icon: "analytics",
        title: "XP, níveis e moedas",
        description: "O que cada número do topo significa.",
        articles: Object.freeze([
            Object.freeze({ title: "Experiência e níveis", content: "O XP das tarefas faz o nível geral subir; a barra do topo mostra quanto falta para o próximo. Só tarefas dão XP geral: expedição, loja e baú nunca dão." }),
            Object.freeze({ title: "Limite diário de XP", content: "O XP de tarefas tem um limite por dia, conforme o seu nível, e cada atributo ganha no máximo 150 XP por dia. Recompensas de conquistas não contam para o limite." }),
            Object.freeze({ title: "Pontos ⭐ e ouro 🪙", content: "Pontos vêm só de tarefas (e conquistas) e compram recompensas da vida real. Ouro é a moeda do jogo: vem de missões, baú, expedição, chefões e desafios, e compra itens do Arsenal, refaz a árvore e recupera a sequência." }),
            Object.freeze({ title: "Tarefa relâmpago", content: "Tarefa avulsa criada e concluída em menos de 5 minutos dá metade do XP e não conta para o time nem para desafios." }),
        ])
    }),
    Object.freeze({
        id: "daily",
        icon: "calendar",
        title: "Meta, missões e expedição",
        description: "O que há para ganhar todo dia.",
        articles: Object.freeze([
            Object.freeze({ title: "Meta diária", content: "Leve (10 XP), Regular (25 XP) ou Intensa (50 XP), escolhida na tela Hoje. Cumprir a meta é o que faz o dia contar na sequência." }),
            Object.freeze({ title: "Missões e baú", content: "São 3 missões por dia, que pagam ouro e renovam à meia-noite; a primeira é sempre no seu atributo mais fraco. Dá para trocar a 2ª ou a 3ª uma vez por dia. Cumprindo as 3, o baú do dia abre: ouro, um escudo ou, às vezes, um item do Arsenal." }),
            Object.freeze({ title: "Expedição", content: "Seu personagem junta ouro enquanto você está fora, até 12 horas. Quanto mais consistente você está, mais ouro por hora. Colete na tela Hoje." }),
            Object.freeze({ title: "Volta por cima", content: "No primeiro dia depois de 3 dias ou mais fora, o XP de atributo vale em dobro e as missões pagam o dobro de ouro." }),
        ])
    }),
    Object.freeze({
        id: "consistency",
        icon: "fire",
        title: "Sequência e escudos",
        description: "Proteja os seus dias seguidos.",
        articles: Object.freeze([
            Object.freeze({ title: "Como a sequência funciona", content: "Cada dia em que você cumpre a meta diária soma 1 à sequência. Faltar custa só a sequência: nunca nível nem itens." }),
            Object.freeze({ title: "Escudos", content: "Você guarda até 3 escudos. Se um dia passa sem a meta, um escudo é usado sozinho para manter a sequência. Escudos vêm do baú e de conquistas; o que passar de 3 se perde." }),
            Object.freeze({ title: "Recuperar a sequência", content: "Se a sequência quebrar, dá para recuperá-la no dia seguinte, uma vez por mês, por 300 de ouro (menos com o ramo Espírito da árvore)." }),
            Object.freeze({ title: "Marcos", content: "7, 30, 100 e 365 dias dão 1 ponto de habilidade (pelo seu recorde), uma conquista e um contorno no retrato enquanto a sequência atual passar do marco." }),
        ])
    }),
    Object.freeze({
        id: "skills",
        icon: "skillTree",
        title: "Habilidades",
        description: "A árvore de bônus permanentes.",
        articles: Object.freeze([
            Object.freeze({ title: "Pontos de habilidade (PH)", content: "Você ganha 1 PH por nível geral, 1 a cada 5 níveis de atributo, 1 por marco de sequência e 1 por conquista épica ou lendária. Os PH livres aparecem no menu, em Habilidades." }),
            Object.freeze({ title: "A árvore", content: "São 5 ramos, um por atributo, com 12 nós cada. Cada nó exige o anterior e um nível mínimo no atributo. Os bônus valem para o XP dos atributos, o ouro, as missões, o baú, a recuperação e os escudos, com teto por tipo. O nível geral continua só pelas tarefas." }),
            Object.freeze({ title: "Refazer a árvore", content: "Por 300 de ouro, todos os PH voltam para você distribuir de novo." }),
        ])
    }),
    Object.freeze({
        id: "armory",
        icon: "sword",
        title: "Arsenal",
        description: "Loja, equipamentos e a mochila.",
        articles: Object.freeze([
            Object.freeze({ title: "Equipamentos", content: "São 6 espaços: elmo, peitoral, capa, arma, escudo e aura. O que você equipa aparece no personagem em todas as telas, inclusive para amigos e time. Toque num item para ver a prévia antes de comprar ou equipar." }),
            Object.freeze({ title: "Como se ganha", content: "Na loja (com ouro), ao subir de patente, no nível 10 de cada atributo (as auras), no baú do dia, derrotando chefões com o time e em algumas conquistas." }),
            Object.freeze({ title: "Bônus", content: "A maioria dos itens dá um pequeno bônus de XP de atributo ou de ouro. Itens iguais somam até +10% por efeito." }),
        ])
    }),
    Object.freeze({
        id: "journey",
        icon: "map",
        title: "Jornada",
        description: "A história da sua evolução.",
        articles: Object.freeze([
            Object.freeze({ title: "Antes × hoje", content: "O retrato do dia 1 ao lado do personagem atual, com o radar dos atributos sobreposto e os seus números." }),
            Object.freeze({ title: "Retratos e retrospectiva", content: "Um retrato é guardado no primeiro acesso de cada mês, e a retrospectiva resume o seu ano." }),
            Object.freeze({ title: "Diário do herói", content: "Linha do tempo automática dos seus marcos: níveis, patentes, sequências, conquistas, itens, desafios e voltas." }),
        ])
    }),
    Object.freeze({
        id: "achievements",
        icon: "award",
        title: "Conquistas",
        description: "Marcos, títulos e itens exclusivos.",
        articles: Object.freeze([
            Object.freeze({ title: "Desbloqueio", content: "As conquistas liberam sozinhas quando você cumpre o requisito: tarefas, níveis, atributos, sequência, árvore, arsenal, desafios e liga. As secretas aparecem como ??? com uma dica." }),
            Object.freeze({ title: "Resgate", content: "Depois de liberar, resgate a recompensa em Perfil › Conquistas. Um ponto vermelho no Perfil avisa quando há algo para resgatar." }),
            Object.freeze({ title: "O que dão", content: "XP, pontos e, em algumas, escudos, um título ou um item exclusivo do Arsenal." }),
        ])
    }),
    Object.freeze({
        id: "rewards",
        icon: "gift",
        title: "Recompensas",
        description: "Troque pontos por algo da vida real.",
        articles: Object.freeze([
            Object.freeze({ title: "Como funcionam", content: "Cadastre recompensas que façam sentido para você (um café especial, um filme) com um custo em pontos e resgate quando tiver pontos suficientes." }),
            Object.freeze({ title: "Requisitos", content: "Uma recompensa pode exigir um nível geral mínimo ou um nível de atributo (por exemplo, Vigor 15). Até lá, ela aparece com um cadeado e o seu nível atual." }),
            Object.freeze({ title: "Recompensas ocultas", content: "As recompensas do catálogo que não servem para você podem ser ocultadas; elas ficam em Recompensas ocultas e voltam quando você quiser." }),
        ])
    }),
    Object.freeze({
        id: "social",
        icon: "users",
        title: "Times e amigos",
        description: "Jogue junto, se quiser.",
        articles: Object.freeze([
            Object.freeze({ title: "Times e chefão", content: "Times de até 10 pessoas, com entrada por código de convite. Toda semana há um chefão (o XP das tarefas é o dano) e uma missão coletiva. Derrotar o chefão dá ouro e um item exclusivo a quem ajudou." }),
            Object.freeze({ title: "Amigos e desafios", content: "Adicione amigos pelo nome de usuário e mande parabéns uma vez por dia. Desafie um amigo: quem concluir mais tarefas em 7 dias leva a aposta de ouro dos dois, e o empate devolve." }),
            Object.freeze({ title: "Liga e rankings", content: "A liga semanal é opcional: grupos da mesma divisão (Bronze, Prata, Ouro, Diamante) disputam o XP da semana, os melhores sobem e o pódio ganha ouro. Os rankings comparam você com amigos e time, ou com todos da liga." }),
            Object.freeze({ title: "Privacidade", content: "Amigos e colegas de time veem personagem, patente, nível, sequência e conquistas. Na liga, desconhecidos veem só o nome do personagem, a patente e o XP da semana. Tarefas e recompensas nunca aparecem para ninguém." }),
        ])
    }),
    Object.freeze({
        id: "app",
        icon: "settings",
        title: "App e conta",
        description: "Instalação, avisos e conexões.",
        articles: Object.freeze([
            Object.freeze({ title: "Instalar no celular", content: "Quando o navegador permite, aparece o botão 📲 Instalar no topo: o app passa a abrir como um aplicativo." }),
            Object.freeze({ title: "Notificações", content: "Em Perfil › Conta: lembrete no horário escolhido se a meta não foi cumprida, aviso às 21 h quando a sequência está em risco e resumo semanal no domingo. Tudo desligável." }),
            Object.freeze({ title: "Conectar ao Claude", content: "Em Perfil › Conta você gera uma chave para o Claude ver o seu dia e criar ou concluir tarefas por você. A chave pode ser revogada a qualquer momento." }),
            Object.freeze({ title: "Som", content: "O botão 🔊 no topo liga e desliga os efeitos sonoros." }),
        ])
    }),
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