/**
 * ============================================================
 * Daily Level Up
 * Controlador da página Dashboard
 * ============================================================
 */

import {
    updateUser
} from "../auth.js";

import {
    getDashboard
} from "../services/dashboard.service.js";


/**
 * ============================================================
 * TEMPLATE DA PÁGINA
 * ============================================================
 *
 * O shell da aplicação permanece no dashboard.html.
 * Apenas este conteúdo é inserido dentro de #page-content.
 */
function getDashboardPageTemplate() {

    return `
        <!-- =================================================
             ESTADO: CARREGANDO
        ================================================== -->
        <section
            id="dashboard-loading"
            class="min-h-[60vh] flex flex-col
                   items-center justify-center gap-4"
        >
            <div
                class="spinner"
                aria-hidden="true"
            ></div>

            <p class="text-sm text-gray-500">
                Carregando seu progresso...
            </p>
        </section>


        <!-- =================================================
             ESTADO: ERRO
        ================================================== -->
        <section
            id="dashboard-error"
            class="hidden min-h-[60vh]
                   items-center justify-center"
        >
            <div
                class="w-full max-w-md
                       bg-[#1E1E1E]
                       border border-red-500/20
                       rounded-2xl p-6 text-center"
            >
                <div
                    class="text-4xl mb-3"
                    aria-hidden="true"
                >
                    ⚠️
                </div>

                <h2 class="text-lg font-semibold mb-2">
                    Não foi possível carregar o dashboard
                </h2>

                <p
                    id="dashboard-error-message"
                    class="text-sm text-gray-400 mb-5"
                >
                    Ocorreu um erro ao consultar seus dados.
                </p>

                <button
                    type="button"
                    id="dashboard-retry-btn"
                    class="bg-purple-600
                           hover:bg-purple-700
                           transition rounded-lg
                           px-5 py-2.5
                           text-sm font-semibold"
                >
                    Tentar novamente
                </button>
            </div>
        </section>


        <!-- =================================================
             CONTEÚDO PRINCIPAL
        ================================================== -->
        <div
            id="dashboard-content"
            class="hidden space-y-5 max-w-6xl"
        >

            <!-- Saudação -->
            <section>
                <p class="text-gray-400 text-sm">
                    Bem-vindo de volta,
                </p>

                <div class="flex flex-wrap items-center gap-2">

                    <h2
                        id="username-display"
                        class="text-2xl font-bold"
                    >
                        —
                    </h2>

                    <span
                        id="title-display"
                        class="inline-flex items-center
                               rounded-full
                               bg-purple-500/10
                               border border-purple-500/20
                               px-2.5 py-1
                               text-xs text-purple-300"
                    >
                        —
                    </span>

                </div>
            </section>


            <!-- Progressão -->
            <section
                class="bg-gradient-to-br
                       from-[#2A1A3A]
                       to-[#1E1E1E]
                       rounded-2xl p-5 md:p-6
                       border border-[#3A2A4A]"
            >

                <div
                    class="flex justify-between
                           items-start gap-4 mb-5"
                >

                    <div>
                        <p class="text-gray-400 text-xs">
                            Nível atual
                        </p>

                        <div class="flex items-end gap-2">
                            <p
                                id="level-display"
                                class="text-4xl font-bold"
                            >
                                —
                            </p>

                            <p class="text-sm text-gray-500 mb-1">
                                nível
                            </p>
                        </div>
                    </div>

                    <div
                        class="bg-orange-500/15
                               px-3 py-1.5
                               rounded-full
                               flex items-center gap-1.5"
                    >
                        <span aria-hidden="true">
                            🔥
                        </span>

                        <span
                            id="streak-display"
                            class="text-sm font-medium"
                        >
                            —
                        </span>
                    </div>

                </div>


                <!-- Barra de XP -->
                <div
                    class="w-full bg-[#2A2A2A]
                           rounded-full h-3 overflow-hidden"
                    role="progressbar"
                    aria-label="Progresso de experiência"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow="0"
                >
                    <div
                        id="xp-progress-bar"
                        class="bg-gradient-to-r
                               from-purple-600
                               to-purple-400
                               h-full rounded-full
                               transition-all duration-500"
                        style="width: 0%"
                    ></div>
                </div>

                <div
                    class="flex justify-between
                           gap-3 mt-2"
                >
                    <p
                        id="xp-label"
                        class="text-xs text-gray-400"
                    >
                        0 / 0 XP
                    </p>

                    <p
                        id="xp-remaining-label"
                        class="text-xs
                               text-purple-300
                               text-right"
                    >
                        —
                    </p>
                </div>


                <!-- Indicadores de XP -->
                <div
                    class="grid grid-cols-2
                           md:grid-cols-4
                           gap-3 mt-5"
                >

                    <article
                        class="bg-black/15 rounded-xl p-3"
                    >
                        <p class="text-[11px] text-gray-500">
                            XP atual
                        </p>

                        <p
                            id="current-xp-display"
                            class="text-sm font-semibold mt-1"
                        >
                            —
                        </p>
                    </article>

                    <article
                        class="bg-black/15 rounded-xl p-3"
                    >
                        <p class="text-[11px] text-gray-500">
                            Próximo nível
                        </p>

                        <p
                            id="next-level-xp-display"
                            class="text-sm font-semibold mt-1"
                        >
                            —
                        </p>
                    </article>

                    <article
                        class="bg-black/15 rounded-xl p-3"
                    >
                        <p class="text-[11px] text-gray-500">
                            XP restante
                        </p>

                        <p
                            id="xp-remaining-display"
                            class="text-sm font-semibold mt-1"
                        >
                            —
                        </p>
                    </article>

                    <article
                        class="bg-black/15 rounded-xl p-3"
                    >
                        <p class="text-[11px] text-gray-500">
                            Progresso
                        </p>

                        <p
                            id="xp-percent-display"
                            class="text-sm font-semibold mt-1"
                        >
                            —
                        </p>
                    </article>

                </div>

            </section>


            <!-- Economia -->
            <section
                class="grid grid-cols-1
                       sm:grid-cols-2 gap-3"
            >

                <article
                    class="bg-[#1E1E1E]
                           rounded-xl p-4
                           border border-[#2A2A2A]"
                >
                    <div
                        class="flex items-center
                               justify-between"
                    >
                        <div>
                            <p class="text-gray-400 text-xs mb-1">
                                Pontos disponíveis
                            </p>

                            <p
                                id="points-display"
                                class="text-2xl font-bold
                                       text-yellow-400"
                            >
                                —
                            </p>
                        </div>

                        <span
                            class="text-3xl"
                            aria-hidden="true"
                        >
                            💰
                        </span>
                    </div>
                </article>

                <article
                    class="bg-[#1E1E1E]
                           rounded-xl p-4
                           border border-[#2A2A2A]"
                >
                    <div
                        class="flex items-center
                               justify-between"
                    >
                        <div>
                            <p class="text-gray-400 text-xs mb-1">
                                Orçamento
                            </p>

                            <p
                                id="budget-display"
                                class="text-2xl font-bold
                                       text-green-400"
                            >
                                —
                            </p>
                        </div>

                        <span
                            class="text-3xl"
                            aria-hidden="true"
                        >
                            📊
                        </span>
                    </div>
                </article>

            </section>


            <!-- Resumo de atividade -->
            <section>

                <div class="mb-3">
                    <h2 class="text-base font-semibold">
                        Resumo de atividade
                    </h2>

                    <p class="text-xs text-gray-500 mt-0.5">
                        Seus principais indicadores
                    </p>
                </div>

                <div
                    class="grid grid-cols-2
                           lg:grid-cols-4 gap-3"
                >

                    <article
                        class="bg-[#1E1E1E]
                               rounded-xl p-4
                               border border-[#2A2A2A]"
                    >
                        <p class="text-gray-400 text-xs mb-1">
                            Tarefas pendentes
                        </p>

                        <p
                            id="pending-count-display"
                            class="text-2xl font-bold
                                   text-orange-400"
                        >
                            —
                        </p>
                    </article>

                    <article
                        class="bg-[#1E1E1E]
                               rounded-xl p-4
                               border border-[#2A2A2A]"
                    >
                        <p class="text-gray-400 text-xs mb-1">
                            Concluídas hoje
                        </p>

                        <p
                            id="completed-today-display"
                            class="text-2xl font-bold
                                   text-green-400"
                        >
                            —
                        </p>
                    </article>

                    <article
                        class="bg-[#1E1E1E]
                               rounded-xl p-4
                               border border-[#2A2A2A]"
                    >
                        <p class="text-gray-400 text-xs mb-1">
                            Tarefas atrasadas
                        </p>

                        <p
                            id="overdue-count-display"
                            class="text-2xl font-bold
                                   text-red-400"
                        >
                            —
                        </p>
                    </article>

                    <article
                        class="bg-[#1E1E1E]
                               rounded-xl p-4
                               border border-[#2A2A2A]"
                    >
                        <p class="text-gray-400 text-xs mb-1">
                            Conquistas
                        </p>

                        <p
                            id="achievements-display"
                            class="text-2xl font-bold
                                   text-purple-400"
                        >
                            —
                        </p>
                    </article>

                </div>

            </section>


            <!-- Acesso rápido -->
            <section>

                <h2 class="text-base font-semibold mb-3">
                    Acesso rápido
                </h2>

                <div
                    class="grid grid-cols-1
                           sm:grid-cols-2
                           lg:grid-cols-3 gap-3"
                >

                    <button
                        type="button"
                        data-page="tasks"
                        class="text-left
                               bg-[#1E1E1E]
                               border border-[#2A2A2A]
                               hover:border-purple-500/40
                               rounded-xl p-4
                               transition group"
                    >
                        <div
                            class="flex items-center
                                   justify-between"
                        >
                            <div>
                                <p class="font-medium text-sm">
                                    Minhas tarefas
                                </p>

                                <p class="text-xs
                                          text-gray-500 mt-1"
                                >
                                    Visualize e gerencie sua rotina
                                </p>
                            </div>

                            <span
                                class="text-2xl
                                       group-hover:scale-110
                                       transition"
                                aria-hidden="true"
                            >
                                📋
                            </span>
                        </div>
                    </button>

                    <button
                        type="button"
                        data-page="rewards"
                        class="text-left
                               bg-[#1E1E1E]
                               border border-[#2A2A2A]
                               hover:border-purple-500/40
                               rounded-xl p-4
                               transition group"
                    >
                        <div
                            class="flex items-center
                                   justify-between"
                        >
                            <div>
                                <p class="font-medium text-sm">
                                    Recompensas
                                </p>

                                <p class="text-xs
                                          text-gray-500 mt-1"
                                >
                                    Troque seus pontos
                                </p>
                            </div>

                            <span
                                class="text-2xl
                                       group-hover:scale-110
                                       transition"
                                aria-hidden="true"
                            >
                                🎁
                            </span>
                        </div>
                    </button>

                    <button
                        type="button"
                        data-page="profile"
                        class="text-left
                               bg-[#1E1E1E]
                               border border-[#2A2A2A]
                               hover:border-purple-500/40
                               rounded-xl p-4
                               transition group
                               sm:col-span-2
                               lg:col-span-1"
                    >
                        <div
                            class="flex items-center
                                   justify-between"
                        >
                            <div>
                                <p class="font-medium text-sm">
                                    Perfil
                                </p>

                                <p class="text-xs
                                          text-gray-500 mt-1"
                                >
                                    Consulte sua jornada
                                </p>
                            </div>

                            <span
                                class="text-2xl
                                       group-hover:scale-110
                                       transition"
                                aria-hidden="true"
                            >
                                👤
                            </span>
                        </div>
                    </button>

                </div>

            </section>

        </div>
    `;

}


/**
 * ============================================================
 * HELPERS
 * ============================================================
 */

function getElement(id) {
    return document.getElementById(id);
}


function setText(id, value, fallback = "—") {

    const element = getElement(id);

    if (!element) {
        return;
    }

    const hasValue =
        value !== null &&
        value !== undefined &&
        value !== "";

    element.textContent =
        hasValue
            ? value
            : fallback;

}


function formatNumber(value) {

    return new Intl.NumberFormat(
        "pt-BR"
    ).format(
        Number(value || 0)
    );

}


function formatCurrency(value) {

    return new Intl.NumberFormat(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    ).format(
        Number(value || 0)
    );

}


function normalizePercentage(value) {

    const number = Number(value || 0);

    return Math.min(
        Math.max(number, 0),
        100
    );

}


/**
 * ============================================================
 * ESTADOS DA INTERFACE
 * ============================================================
 */

function showLoading() {

    const loading =
        getElement("dashboard-loading");

    const content =
        getElement("dashboard-content");

    const error =
        getElement("dashboard-error");

    loading?.classList.remove("hidden");

    content?.classList.add("hidden");

    error?.classList.add("hidden");

}


function hideLoading() {

    getElement(
        "dashboard-loading"
    )?.classList.add("hidden");

}


function showDashboardError(message) {

    hideLoading();

    const content =
        getElement("dashboard-content");

    const error =
        getElement("dashboard-error");

    const errorMessage =
        getElement("dashboard-error-message");

    content?.classList.add("hidden");

    if (errorMessage) {
        errorMessage.textContent =
            message ||
            "Não foi possível carregar o dashboard.";
    }

    if (error) {
        error.classList.remove("hidden");
        error.classList.add("flex");
    }

}


/**
 * ============================================================
 * RENDERIZAÇÃO
 * ============================================================
 */

function renderDashboard(data) {

    hideLoading();

    const error =
        getElement("dashboard-error");

    if (error) {
        error.classList.add("hidden");
        error.classList.remove("flex");
    }

    getElement(
        "dashboard-content"
    )?.classList.remove("hidden");


    // Identidade
    setText(
        "username-display",
        data.username
    );

    setText(
        "title-display",
        data.title_name,
        "Sem título equipado"
    );


    // Progressão
    setText(
        "level-display",
        data.current_level
    );

    setText(
        "current-xp-display",
        formatNumber(data.current_xp)
    );

    setText(
        "next-level-xp-display",
        formatNumber(data.next_level_xp)
    );

    setText(
        "xp-remaining-display",
        formatNumber(data.xp_remaining)
    );


    const xpPercent =
        normalizePercentage(
            data.xp_percent
        );

    setText(
        "xp-percent-display",
        `${xpPercent.toFixed(2)}%`
    );


    const progressBar =
        getElement("xp-progress-bar");

    if (progressBar) {

        progressBar.style.width =
            `${xpPercent}%`;

        progressBar
            .parentElement
            ?.setAttribute(
                "aria-valuenow",
                String(xpPercent)
            );

    }


    setText(
        "xp-label",
        `${formatNumber(data.current_xp)} / ` +
        `${formatNumber(data.next_level_xp)} XP`
    );


    const remaining =
        Number(data.xp_remaining || 0);

    setText(
        "xp-remaining-label",
        remaining > 0
            ? `Faltam ${formatNumber(remaining)} XP`
            : "Pronto para evoluir"
    );


    // Economia
    setText(
        "points-display",
        formatNumber(data.total_points)
    );

    setText(
        "budget-display",
        formatCurrency(data.budget)
    );


    // Sequência
    const streak =
        Number(data.streak_count || 0);

    setText(
        "streak-display",
        `${streak} ${streak === 1 ? "dia" : "dias"}`
    );


    // Estatísticas
    setText(
        "pending-count-display",
        formatNumber(data.pending_tasks)
    );

    setText(
        "completed-today-display",
        formatNumber(data.completed_today)
    );

    setText(
        "overdue-count-display",
        formatNumber(data.overdue_tasks)
    );

    setText(
        "achievements-display",
        formatNumber(data.achievements)
    );

}


/**
 * Atualiza os dados locais utilizados por outros módulos.
 */
function updateStoredUser(dashboard) {

    updateUser({
        user_id: dashboard.user_id,
        username: dashboard.username,
        current_level: dashboard.current_level,
        current_xp: dashboard.current_xp,
        total_points: dashboard.total_points,
        streak_count: dashboard.streak_count,
        current_title: dashboard.title_name
    });

}


/**
 * ============================================================
 * NAVEGAÇÃO INTERNA DO TEMPLATE
 * ============================================================
 *
 * Como os botões data-page foram criados depois que o router
 * iniciou, precisamos associar os eventos manualmente.
 */
function setupDashboardNavigation() {

    document
        .querySelectorAll(
            "#dashboard-content [data-page]"
        )
        .forEach((button) => {

            button.addEventListener(
                "click",
                () => {

                    const page =
                        button.dataset.page;

                    if (page) {
                        window.location.hash = page;
                    }

                }
            );

        });

}


/**
 * ============================================================
 * CARREGAMENTO
 * ============================================================
 */

async function loadDashboard() {

    showLoading();

    try {

        const response =
            await getDashboard();

        if (!response.success) {

            showDashboardError(
                response.data?.message ||
                "Não foi possível carregar seu progresso."
            );

            return;

        }

        updateStoredUser(
            response.data
        );

        renderDashboard(
            response.data
        );

    } catch (error) {

        console.error(
            "Erro inesperado ao carregar o dashboard:",
            error
        );

        showDashboardError(
            "Ocorreu um erro inesperado ao carregar o dashboard."
        );

    }

}


/**
 * ============================================================
 * INICIALIZAÇÃO DA ROTA
 * ============================================================
 */

export async function initDashboardPage(
    container
) {

    if (!container) {

        throw new Error(
            "O container do Dashboard não foi informado."
        );

    }

    /*
     * Insere novamente o HTML toda vez que a rota
     * Dashboard é acessada.
     */
    container.innerHTML =
        getDashboardPageTemplate();


    /*
     * O botão de retry pertence ao template recém-inserido,
     * portanto o evento precisa ser registrado após innerHTML.
     */
    const retryButton =
        getElement("dashboard-retry-btn");

    retryButton?.addEventListener(
        "click",
        loadDashboard
    );


    /*
     * Atalhos internos:
     * Dashboard → Tarefas
     * Dashboard → Recompensas
     * Dashboard → Perfil
     */
    setupDashboardNavigation();


    /*
     * Consulta a RPC e preenche os elementos.
     */
    await loadDashboard();

}