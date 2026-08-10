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

import{
    icon
} from "../ui/icons.ui.js"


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
                    class="
                        mx-auto
                        mb-4
                        flex
                        h-14
                        w-14
                        items-center
                        justify-center
                        rounded-2xl
                        bg-yellow-500/10
                        text-yellow-400
                    "
                    aria-hidden="true"
                >
                    ${icon(
                        "alertTriangle",
                        "h-7 w-7"
                    )}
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
            <section
                data-onboarding-target="dashboard-welcome"
            >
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
                data-onboarding-target="dashboard-progression"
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
                    data-onboarding-target="dashboard-points"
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
                            class="
                                flex
                                items-center
                                justify-center
                                text-yellow-400
                            "
                            aria-hidden="true"
                        >
                            ${icon(
                                "points",
                                "h-8 w-8"
                            )}
                        </span>
                    </div>
                </article>

                <article
                    id="dashboard-streak-card"
                    data-onboarding-target="dashboard-streak"
                    class="
                        rounded-xl
                        border
                        border-[#2A2A2A]
                        bg-[#1E1E1E]
                        p-4
                    "
                >

                    <!-- Cabeçalho -->

                    <div
                        class="
                            flex
                            items-start
                            justify-between
                            gap-4
                        "
                    >

                        <div>

                            <div
                                class="
                                    flex
                                    items-center
                                    gap-2
                                "
                            >
                                <span
                                    class="
                                        flex
                                        items-center
                                        justify-center
                                        text-orange-400
                                    "
                                    aria-hidden="true"
                                >
                                    🔥
                                </span>

                                <p
                                    class="
                                        text-xs
                                        font-medium
                                        text-gray-400
                                    "
                                >
                                    Sequência
                                </p>
                            </div>

                            <div
                                class="
                                    mt-2
                                    flex
                                    items-baseline
                                    gap-2
                                "
                            >
                                <p
                                    id="dashboard-streak-current"
                                    class="
                                        text-3xl
                                        font-bold
                                        text-orange-400
                                    "
                                >
                                    —
                                </p>

                                <p
                                    id="dashboard-streak-unit"
                                    class="
                                        text-xs
                                        text-gray-500
                                    "
                                >
                                    dias
                                </p>
                            </div>

                        </div>


                        <div class="text-right">

                            <p class="text-[11px] text-gray-500">
                                Recorde
                            </p>

                            <p
                                id="dashboard-streak-longest"
                                class="
                                    mt-1
                                    text-lg
                                    font-semibold
                                    text-yellow-300
                                "
                            >
                                —
                            </p>

                        </div>

                    </div>


                    <!-- Últimos sete dias -->

                    <div
                        id="dashboard-streak-days"
                        class="
                            mt-4
                            grid
                            grid-cols-7
                            gap-1.5
                        "
                        aria-label="Atividade dos últimos sete dias"
                    >
                        ${
                            Array.from(
                                { length: 7 }
                            )
                                .map(
                                    () => `
                                        <div
                                            class="
                                                flex
                                                flex-col
                                                items-center
                                                gap-1.5
                                            "
                                        >
                                            <span
                                                class="
                                                    h-2
                                                    w-8
                                                    animate-pulse
                                                    rounded-full
                                                    bg-[#303030]
                                                "
                                            ></span>

                                            <span
                                                class="
                                                    h-3
                                                    w-3
                                                    animate-pulse
                                                    rounded-full
                                                    bg-[#303030]
                                                "
                                            ></span>
                                        </div>
                                    `
                                )
                                .join("")
                        }
                    </div>


                    <!-- Status de hoje -->

                    <div
                        id="dashboard-streak-status"
                        class="
                            mt-4
                            flex
                            items-center
                            gap-2
                            rounded-lg
                            border
                            border-[#2A2A2A]
                            bg-black/10
                            px-3
                            py-2.5
                        "
                    >

                        <span
                            id="dashboard-streak-status-icon"
                            class="
                                flex
                                items-center
                                justify-center
                                text-gray-500
                            "
                            aria-hidden="true"
                        >
                            ${icon(
                                "clock",
                                "h-4 w-4"
                            )}
                        </span>

                        <p
                            id="dashboard-streak-status-text"
                            class="
                                text-xs
                                leading-relaxed
                                text-gray-400
                            "
                        >
                            Verificando atividade de hoje...
                        </p>

                    </div>

                </article>

            </section>


            <!-- Resumo de atividade -->
            <section
                data-onboarding-target="dashboard-activity-summary"
            >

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
            <section
                data-onboarding-target="dashboard-quick-access"
            >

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
                                class="
                                    flex
                                    items-center
                                    justify-center
                                    text-purple-400
                                    group-hover:scale-110
                                    transition
                                "
                                aria-hidden="true"
                            >
                                ${icon(
                                    "tasks",
                                    "h-6 w-6"
                                )}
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
                                class="
                                    flex
                                    items-center
                                    justify-center
                                    text-purple-400
                                    group-hover:scale-110
                                    transition
                                "
                                aria-hidden="true"
                            >
                                ${icon(
                                    "gift",
                                    "h-6 w-6"
                                )}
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
                                class="
                                    flex
                                    items-center
                                    justify-center
                                    text-purple-400
                                    group-hover:scale-110
                                    transition
                                "
                                aria-hidden="true"
                            >
                                ${icon(
                                    "user",
                                    "h-6 w-6"
                                )}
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


    // Sequência
    renderDashboardStreak(
        data.streak
    );

    const currentStreak =
        Number(
            data.streak?.current_streak || 0
        );

    setText(
        "streak-display",
        `${currentStreak} ${
            currentStreak === 1
                ? "dia"
                : "dias"
        }`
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


function getDashboardStreakElements() {

    return {
        current:
            document.getElementById(
                "dashboard-streak-current"
            ),

        unit:
            document.getElementById(
                "dashboard-streak-unit"
            ),

        longest:
            document.getElementById(
                "dashboard-streak-longest"
            ),

        days:
            document.getElementById(
                "dashboard-streak-days"
            ),

        status:
            document.getElementById(
                "dashboard-streak-status"
            ),

        statusIcon:
            document.getElementById(
                "dashboard-streak-status-icon"
            ),

        statusText:
            document.getElementById(
                "dashboard-streak-status-text"
            )
    };

}


function formatStreakDayLabel(
    dateValue
) {

    if (!dateValue) {
        return "—";
    }

    const date =
        new Date(
            `${dateValue}T12:00:00`
        );

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat(
        "pt-BR",
        {
            weekday:
                "short"
        }
    )
        .format(date)
        .replace(".", "")
        .slice(0, 3);
}


function formatStreakDateTitle(
    dateValue
) {

    if (!dateValue) {
        return "";
    }

    const date =
        new Date(
            `${dateValue}T12:00:00`
        );

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat(
        "pt-BR",
        {
            weekday:
                "long",

            day:
                "2-digit",

            month:
                "2-digit",

            year:
                "numeric"
        }
    ).format(date);
}


function renderDashboardStreak(
    streak
) {

    const elements =
        getDashboardStreakElements();

    if (
        !elements.current ||
        !elements.longest ||
        !elements.days ||
        !elements.status ||
        !elements.statusIcon ||
        !elements.statusText
    ) {
        return;
    }

    const currentStreak =
        Number(
            streak?.current_streak || 0
        );

    const longestStreak =
        Number(
            streak?.longest_streak || 0
        );

    const qualifiedToday =
        streak?.qualified_today === true;

    const recentDays =
        Array.isArray(
            streak?.recent_days
        )
            ? streak.recent_days
            : [];

    elements.current.textContent =
        String(currentStreak);

    elements.unit.textContent =
        currentStreak === 1
            ? "dia"
            : "dias";

    elements.longest.textContent =
        `${longestStreak} ${
            longestStreak === 1
                ? "dia"
                : "dias"
        }`;

    elements.days.innerHTML =
        recentDays
            .map(
                (day) => {

                    const qualified =
                        day.qualified === true;

                    const isToday =
                        day.activity_date ===
                        new Date()
                            .toLocaleDateString(
                                "en-CA"
                            );

                    const indicatorClasses =
                        qualified
                            ? `
                                border-green-400/40
                                bg-green-500
                            `
                            : `
                                border-[#3A3A3A]
                                bg-[#2A2A2A]
                            `;

                    return `
                        <div
                            class="
                                flex
                                min-w-0
                                flex-col
                                items-center
                                gap-1.5
                            "
                            title="${formatStreakDateTitle(
                                day.activity_date
                            )}"
                        >

                            <span
                                class="
                                    text-[10px]
                                    font-medium
                                    uppercase
                                    ${
                                        isToday
                                            ? "text-purple-300"
                                            : "text-gray-500"
                                    }
                                "
                            >
                                ${formatStreakDayLabel(
                                    day.activity_date
                                )}
                            </span>

                            <span
                                class="
                                    h-3
                                    w-3
                                    rounded-full
                                    border
                                    ${indicatorClasses}
                                    ${
                                        isToday
                                            ? "ring-2 ring-purple-500/40 ring-offset-2 ring-offset-[#1E1E1E]"
                                            : ""
                                    }
                                "
                                aria-label="${
                                    qualified
                                        ? "Dia contabilizado"
                                        : "Dia sem atividade válida"
                                }"
                            ></span>

                        </div>
                    `;

                }
            )
            .join("");

    elements.status.classList.remove(
        "border-green-500/20",
        "bg-green-500/10",
        "border-orange-500/20",
        "bg-orange-500/10",
        "border-red-500/20",
        "bg-red-500/10"
    );

    elements.statusIcon.classList.remove(
        "text-green-400",
        "text-orange-400",
        "text-red-400",
        "text-gray-500"
    );

    if (qualifiedToday) {

        elements.status.classList.add(
            "border-green-500/20",
            "bg-green-500/10"
        );

        elements.statusIcon.classList.add(
            "text-green-400"
        );

        elements.statusIcon.innerHTML =
            icon(
                "checkCircle",
                "h-4 w-4"
            );

        elements.statusText.textContent =
            "Hoje já foi contabilizado na sua sequência.";

        return;
    }

    if (
        currentStreak > 0
    ) {

        elements.status.classList.add(
            "border-orange-500/20",
            "bg-orange-500/10"
        );

        elements.statusIcon.classList.add(
            "text-orange-400"
        );

        elements.statusIcon.innerHTML =
            icon(
                "clock",
                "h-4 w-4"
            );

        elements.statusText.textContent =
            "Conclua uma tarefa dentro do prazo hoje para manter a sequência.";

        return;
    }

    elements.status.classList.add(
        "border-red-500/20",
        "bg-red-500/10"
    );

    elements.statusIcon.classList.add(
        "text-red-400"
    );

    elements.statusIcon.innerHTML =
        icon(
            "fire",
            "h-4 w-4"
        );

    elements.statusText.textContent =
        longestStreak > 0
            ? "Sua sequência foi interrompida. Conclua uma tarefa válida para começar novamente."
            : "Conclua uma tarefa dentro do prazo para iniciar sua primeira sequência.";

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