/**
 * ============================================================
 * Daily Level Up
 * Página de Perfil
 * ============================================================
 */

import {
    initAchievementsPage
} from "./achievements.js";

import {
    refreshAchievementBadges
} from "../services/achievement-badges.service.js";

import {
    getConsistencyCalendar
} from "../services/consistency-calendar.service.js";

import {
    icon
} from "../ui/icons.ui.js";


/**
 * Aba ativa enquanto a rota Perfil estiver aberta.
 */
let activeProfileTab = "overview";

/**
 * Atividades do calendário indexadas pela data.
 */
let consistencyActivityByDate =
    new Map();


/**
 * Controla os eventos ativos do tooltip.
 */
let consistencyTooltipController =
    null;


/**
 * Botão que atualmente controla o tooltip.
 */
let activeConsistencyTooltipButton =
    null;


/**
 * Indica se o tooltip foi fixado por clique/toque.
 */
let consistencyTooltipPinned =
    false;


/**
 * Template externo da página Perfil.
 */
function getProfilePageTemplate() {

    return `
        <section class="space-y-5">

            <!-- Navegação interna -->
            <div
                class="flex gap-2 overflow-x-auto
                       rounded-xl border border-[#2A2A2A]
                       bg-[#1E1E1E] p-1"
                role="tablist"
                aria-label="Seções do perfil"
            >

                <button
                    type="button"
                    data-profile-tab="overview"
                    class="
                        profile-tab
                        inline-flex
                        flex-shrink-0
                        items-center
                        gap-2
                        rounded-lg
                        px-4
                        py-2
                        text-sm
                        font-medium
                        transition
                    "
                    role="tab"
                >
                    ${icon(
                        "user",
                        "h-4 w-4"
                    )}

                    <span>
                        Visão geral
                    </span>
                </button>

                <button
                type="button"
                data-profile-tab="achievements"
                class="profile-tab
                    relative flex-shrink-0
                    rounded-lg px-4 py-2
                    text-sm font-medium
                    transition"
                role="tab"
            >
                <span class="flex items-center gap-2">

                    <span
                        class="
                            inline-flex
                            items-center
                            gap-2
                        "
                    >
                        ${icon(
                            "award",
                            "h-4 w-4"
                        )}

                        <span>
                            Conquistas
                        </span>
                    </span>

                    <span
                        data-achievement-badge="profile-tab"
                        class="hidden h-2.5 w-2.5
                            rounded-full bg-red-500 animate-pulse"
                        aria-hidden="true" 
                    ></span>

                </span>
            </button>

            </div>

            <!-- Conteúdo da aba -->
            <div id="profile-tab-content"></div>

        </section>
    `;

}


/**
 * Template da visão geral.
 */

/**
 * Template da visão geral do perfil.
 */
function getProfileOverviewTemplate() {

    return `
        <section class="space-y-5">

            <article
                class="
                    rounded-2xl
                    border
                    border-[#2A2A2A]
                    bg-[#1E1E1E]
                    p-6
                "
            >
                <div
                    class="
                        flex
                        flex-col
                        gap-5
                        sm:flex-row
                        sm:items-center
                    "
                >

                    <div
                        class="
                            flex
                            h-20
                            w-20
                            items-center
                            justify-center
                            rounded-full
                            border
                            border-purple-500/30
                            bg-purple-500/10
                            text-purple-400
                        "
                        aria-hidden="true"
                    >
                        ${icon(
                            "user",
                            "h-10 w-10"
                        )}
                    </div>

                    <div>
                        <h2 class="text-xl font-bold">
                            Seu perfil
                        </h2>

                        <p class="mt-1 text-sm text-gray-400">
                            Acompanhe sua identidade e sua jornada
                            no Daily Level Up.
                        </p>
                    </div>

                </div>
            </article>

            <article
                class="
                    rounded-2xl
                    border
                    border-[#2A2A2A]
                    bg-[#1E1E1E]
                    p-5
                    sm:p-6
                "
            >
                <div
                    class="
                        flex
                        flex-col
                        gap-4
                        lg:flex-row
                        lg:items-start
                        lg:justify-between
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
                            ${icon(
                                "calendar",
                                "h-5 w-5 text-purple-400"
                            )}

                            <h2 class="font-semibold">
                                Calendário de consistência
                            </h2>
                        </div>

                        <p class="mt-1 text-sm text-gray-500">
                            Acompanhe sua atividade ao longo das
                            últimas 53 semanas.
                        </p>
                    </div>
                </div>

                <div
                    id="profile-consistency-loading"
                    class="
                        mt-6
                        flex
                        min-h-48
                        items-center
                        justify-center
                        rounded-xl
                        border
                        border-[#2A2A2A]
                        bg-[#191919]
                        text-sm
                        text-gray-500
                    "
                >
                    Carregando calendário...
                </div>

                <div
                    id="profile-consistency-error"
                    class="
                        mt-6
                        hidden
                        rounded-xl
                        border
                        border-red-500/20
                        bg-red-500/10
                        px-4
                        py-3
                        text-sm
                        text-red-300
                    "
                    role="alert"
                ></div>

                <div
                    id="profile-consistency-content"
                    class="mt-6 hidden"
                >
                    <div
                        id="profile-consistency-summary"
                        class="
                            mb-6
                            grid
                            grid-cols-2
                            gap-3
                            lg:grid-cols-4
                        "
                    ></div>

                    <div
                        id="profile-consistency-scroll"
                        class="
                            overflow-x-auto
                            pb-3
                        "
                    >
                        <div
                            id="profile-consistency-calendar"
                            class="min-w-max"
                        ></div>
                    </div>

                    <div
                        class="
                            mt-4
                            flex
                            items-center
                            justify-end
                            gap-2
                            text-xs
                            text-gray-500
                        "
                        aria-label="Legenda de intensidade"
                    >
                        <span>
                            Menos
                        </span>

                        ${getConsistencyLegendSquares()}

                        <span>
                            Mais
                        </span>
                    </div>
                </div>
            </article>

            <div
                id="profile-consistency-tooltip"
                class="
                    pointer-events-none
                    fixed
                    z-[100]
                    hidden
                    w-max
                    max-w-[calc(100vw-1rem)]
                    rounded-xl
                    border
                    border-[#3A3A3A]
                    bg-[#202020]
                    px-4
                    py-3
                    text-left
                    shadow-2xl
                    shadow-black/40
                "
                role="tooltip"
                aria-hidden="true"
            >
                <p
                    id="profile-consistency-tooltip-date"
                    class="
                        whitespace-nowrap
                        text-sm
                        font-semibold
                        text-white
                    "
                ></p>

                <div
                    class="
                        mt-2
                        space-y-1
                        text-xs
                        text-gray-300
                    "
                >
                    <p
                        class="
                            flex
                            items-center
                            gap-2
                        "
                    >
                        <span aria-hidden="true">
                            ✅
                        </span>

                        <span
                            id="profile-consistency-tooltip-tasks"
                        ></span>
                    </p>

                    <p
                        class="
                            flex
                            items-center
                            gap-2
                        "
                    >
                        <span aria-hidden="true">
                            ⭐
                        </span>

                        <span
                            id="profile-consistency-tooltip-xp"
                        ></span>
                    </p>

                    <p
                        class="
                            flex
                            items-center
                            gap-2
                        "
                    >
                        <span aria-hidden="true">
                            🔥
                        </span>

                        <span
                            id="profile-consistency-tooltip-streak"
                        ></span>
                    </p>
                </div>
            </div>

        </section>
    `;

}

/**
 * Retorna os quadrados da legenda de intensidade.
 */
function getConsistencyLegendSquares() {

    return [0, 1, 2, 3, 4]
        .map((intensity) => {

            return `
                <span
                    class="
                        h-3
                        w-3
                        rounded-sm
                        ${getConsistencyIntensityClass(
                            intensity
                        )}
                    "
                    aria-hidden="true"
                ></span>
            `;

        })
        .join("");

}

/**
 * Retorna a classe visual de uma intensidade.
 */
function getConsistencyIntensityClass(
    intensity
) {

    const normalizedIntensity =
        Number(intensity);

    switch (normalizedIntensity) {

        case 1:
            return `
                border
                border-purple-900
                bg-purple-950
            `;

        case 2:
            return `
                border
                border-purple-700
                bg-purple-800
            `;

        case 3:
            return `
                border
                border-purple-500
                bg-purple-600
            `;

        case 4:
            return `
                border
                border-purple-300
                bg-purple-400
            `;

        default:
            return `
                border
                border-[#333333]
                bg-[#252525]
            `;

    }

}

/**
 * Converte uma data YYYY-MM-DD em Date local.
 */
function parseLocalDate(dateString) {

    const parts =
        String(dateString)
            .split("-")
            .map(Number);

    if (
        parts.length !== 3 ||
        parts.some((part) => !Number.isInteger(part))
    ) {
        return null;
    }

    return new Date(
        parts[0],
        parts[1] - 1,
        parts[2]
    );

}

/**
 * Formata uma data para exibição.
 */
function formatConsistencyDate(
    dateString
) {

    const date =
        parseLocalDate(dateString);

    if (!date) {
        return dateString;
    }

    return new Intl.DateTimeFormat(
        "pt-BR",
        {
            day: "2-digit",
            month: "long",
            year: "numeric"
        }
    ).format(date);

}

/**
 * Formata a quantidade de tarefas.
 */
function formatTasksCompleted(
    quantity
) {

    const normalizedQuantity =
        Number(quantity) || 0;

    if (normalizedQuantity === 0) {
        return "Nenhuma tarefa concluída";
    }

    if (normalizedQuantity === 1) {
        return "1 tarefa concluída";
    }

    return `${normalizedQuantity} tarefas concluídas`;

}

/**
 * Renderiza os indicadores do calendário.
 */
function renderConsistencySummary(
    calendar
) {

    const container =
        document.getElementById(
            "profile-consistency-summary"
        );

    if (!container) {
        return;
    }

    const cards = [
        {
            label: "Sequência atual",
            value:
                Number(calendar.current_streak) || 0,
            suffix: "dias",
            iconName: "fire"
        },
        {
            label: "Maior sequência",
            value:
                Number(calendar.longest_streak) || 0,
            suffix: "dias",
            iconName: "trophy"
        },
        {
            label: "Dias ativos",
            value:
                Number(calendar.active_days) || 0,
            suffix: "dias",
            iconName: "calendar"
        },
        {
            label: "Tarefas concluídas",
            value:
                Number(
                    calendar.total_tasks_completed
                ) || 0,
            suffix: "",
            iconName: "checkCircle"
        }
    ];

    container.innerHTML =
        cards
            .map((card) => {

                return `
                    <div
                        class="
                            rounded-xl
                            border
                            border-[#2A2A2A]
                            bg-[#191919]
                            p-4
                        "
                    >
                        <div
                            class="
                                flex
                                items-center
                                gap-2
                                text-gray-500
                            "
                        >
                            ${icon(
                                card.iconName,
                                "h-4 w-4"
                            )}

                            <span class="text-xs">
                                ${card.label}
                            </span>
                        </div>

                        <p
                            class="
                                mt-2
                                text-xl
                                font-bold
                                text-white
                            "
                        >
                            ${card.value}

                            ${
                                card.suffix
                                    ? `
                                        <span
                                            class="
                                                text-xs
                                                font-normal
                                                text-gray-500
                                            "
                                        >
                                            ${card.suffix}
                                        </span>
                                    `
                                    : ""
                            }
                        </p>
                    </div>
                `;

            })
            .join("");

}

/**
 * Retorna a segunda-feira da semana de uma data.
 */
function getMondayFromDate(date) {

    const result =
        new Date(date);

    const day =
        result.getDay();

    const difference =
        day === 0
            ? -6
            : 1 - day;

    result.setDate(
        result.getDate() + difference
    );

    result.setHours(
        0,
        0,
        0,
        0
    );

    return result;

}


/**
 * Retorna o domingo da semana de uma data.
 */
function getSundayFromDate(date) {

    const monday =
        getMondayFromDate(date);

    const sunday =
        new Date(monday);

    sunday.setDate(
        monday.getDate() + 6
    );

    return sunday;

}


/**
 * Formata uma data como YYYY-MM-DD.
 */
function formatDateKey(date) {

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );

    return `${year}-${month}-${day}`;

}


/**
 * Organiza o período do calendário em semanas.
 */
function buildConsistencyWeeks(
    calendar
) {

    const startDate =
        parseLocalDate(
            calendar.start_date
        );

    const endDate =
        parseLocalDate(
            calendar.end_date
        );

    if (
        !startDate ||
        !endDate
    ) {
        return [];
    }

    const firstMonday =
        getMondayFromDate(
            startDate
        );

    const lastSunday =
        getSundayFromDate(
            endDate
        );

    const activityByDate =
        new Map(
            calendar.days.map((day) => [
                day.activity_date,
                day
            ])
        );

    const weeks = [];

    const cursor =
        new Date(firstMonday);

    while (cursor <= lastSunday) {

        const week = [];

        for (
            let weekdayIndex = 0;
            weekdayIndex < 7;
            weekdayIndex += 1
        ) {

            const date =
                new Date(cursor);

            date.setDate(
                cursor.getDate() +
                weekdayIndex
            );

            const dateKey =
                formatDateKey(date);

            const isInsidePeriod =
                date >= startDate &&
                date <= endDate;

            week.push({
                date,
                dateKey,
                isInsidePeriod,
                activity:
                    activityByDate.get(
                        dateKey
                    ) || null
            });

        }

        weeks.push(week);

        cursor.setDate(
            cursor.getDate() + 7
        );

    }

    return weeks;

}

/**
 * Retorna as abreviações dos meses.
 */
function getMonthLabel(
    date
) {

    const month =
        new Intl.DateTimeFormat(
            "pt-BR",
            {
                month: "short"
            }
        )
            .format(date)
            .replace(".", "");

    return month.charAt(0).toUpperCase() +
        month.slice(1);

}


/**
 * Renderiza os meses acima das semanas.
 */
function renderConsistencyMonthHeader(
    weeks
) {

    let previousMonth = null;

    return weeks
        .map((week) => {

            const firstVisibleDay =
                week.find(
                    (day) =>
                        day.isInsidePeriod
                );

            if (!firstVisibleDay) {
                return "<span></span>";
            }

            const currentMonth =
                firstVisibleDay.date
                    .getMonth();

            if (
                currentMonth ===
                previousMonth
            ) {
                return "<span></span>";
            }

            previousMonth =
                currentMonth;

            return `
                <span
                    class="
                        overflow-visible
                        whitespace-nowrap
                        text-[11px]
                        text-gray-500
                    "
                >
                    ${getMonthLabel(
                        firstVisibleDay.date
                    )}
                </span>
            `;

        })
        .join("");

}

/**
 * Cria o texto acessível de um dia.
 */
function getConsistencyDayLabel(
    day
) {

    const activity =
        day.activity;

    if (!activity) {

        return `${formatConsistencyDate(
            day.dateKey
        )}: nenhuma atividade registrada.`;

    }

    const tasksCompleted =
        Number(
            activity.tasks_completed
        ) || 0;

    const taskXp =
        Number(
            activity.task_xp
        ) || 0;

    const streakText =
        activity.qualified
            ? "Dia válido para a sequência."
            : "Dia não qualificado para a sequência.";

    return [
        formatConsistencyDate(
            activity.activity_date
        ),
        `${formatTasksCompleted(
            tasksCompleted
        )}.`,
        `${taskXp} XP obtidos em tarefas.`,
        streakText
    ].join(" ");

}


/**
 * Renderiza um quadrado diário.
 */
function renderConsistencyDay(
    day
) {

    if (!day.isInsidePeriod) {

        return `
            <span
                class="
                    block
                    h-3
                    w-3
                    rounded-sm
                    opacity-0
                "
                aria-hidden="true"
            ></span>
        `;

    }

    const intensity =
        Number(
            day.activity?.intensity
        ) || 0;

    const label =
        getConsistencyDayLabel(
            day
        );

    const isToday =
        day.dateKey ===
        formatDateKey(
            new Date()
        );

    return `
        <button
            type="button"
            class="
                block
                h-3
                w-3
                rounded-sm
                transition
                hover:scale-125
                hover:ring-2
                hover:ring-purple-400/40
                focus:outline-none
                focus:ring-2
                focus:ring-purple-400
                ${getConsistencyIntensityClass(
                    intensity
                )}
                ${
                    isToday
                        ? "ring-1 ring-white/70"
                        : ""
                }
            "
            aria-label="${label}"
            data-consistency-date="${day.dateKey}"
        ></button>
    `;

}

/**
 * Renderiza o calendário de consistência.
 */
function renderConsistencyCalendar(
    calendar
) {

    const container =
        document.getElementById(
            "profile-consistency-calendar"
        );

    if (!container) {
        return;
    }

    consistencyActivityByDate =
    new Map(
        calendar.days.map((day) => [
            day.activity_date,
            day
        ])
    );

    const weeks =
        buildConsistencyWeeks(
            calendar
        );

    if (weeks.length === 0) {

        container.innerHTML = `
            <p class="text-sm text-gray-500">
                Não foi possível organizar o período do calendário.
            </p>
        `;

        return;

    }

    const weekdayLabels = [
        "",
        "Seg",
        "",
        "Qua",
        "",
        "Sex",
        "",
        "Dom"
    ];

    const monthHeader =
        renderConsistencyMonthHeader(
            weeks
        );

    const weekColumns =
        weeks
            .map((week) => {

                return `
                    <div
                        class="
                            flex
                            flex-col
                            gap-[3px]
                        "
                    >
                        ${week
                            .map(
                                renderConsistencyDay
                            )
                            .join("")}
                    </div>
                `;

            })
            .join("");

    container.innerHTML = `
        <div
            class="
                grid
                grid-cols-[30px_auto]
                gap-2
            "
        >
            <div></div>

            <div
                class="grid gap-[3px]"
                style="
                    grid-template-columns:
                        repeat(
                            ${weeks.length},
                            12px
                        );
                "
                aria-hidden="true"
            >
                ${monthHeader}
            </div>

            <div
                class="
                    flex
                    flex-col
                    gap-[3px]
                    text-[10px]
                    leading-3
                    text-gray-600
                "
                aria-hidden="true"
            >
                ${weekdayLabels
                    .slice(1)
                    .map((label) => {

                        return `
                            <span
                                class="
                                    flex
                                    h-3
                                    items-center
                                    justify-end
                                "
                            >
                                ${label}
                            </span>
                        `;

                    })
                    .join("")}
            </div>

            <div
                class="
                    flex
                    gap-[3px]
                "
                role="grid"
                aria-label="
                    Calendário de consistência
                    de ${formatConsistencyDate(
                        calendar.start_date
                    )}
                    até ${formatConsistencyDate(
                        calendar.end_date
                    )}
                "
            >
                ${weekColumns}
            </div>
        </div>
    `;

}

/**
 * Extrai uma mensagem de erro da resposta da API.
 */
function getConsistencyErrorMessage(
    response
) {

    if (
        response?.data &&
        typeof response.data.message === "string"
    ) {
        return response.data.message;
    }

    return "Não foi possível carregar o calendário de consistência.";

}


/**
 * Carrega e renderiza o calendário.
 */
async function loadConsistencyCalendar() {

    const loading =
        document.getElementById(
            "profile-consistency-loading"
        );

    const content =
        document.getElementById(
            "profile-consistency-content"
        );

    const error =
        document.getElementById(
            "profile-consistency-error"
        );

    if (
        !loading ||
        !content ||
        !error
    ) {
        return;
    }

    loading.classList.remove(
        "hidden"
    );

    content.classList.add(
        "hidden"
    );

    error.classList.add(
        "hidden"
    );

    error.textContent = "";

    try {

        const response =
            await getConsistencyCalendar(
                371
            );

        if (!response.success) {

            throw new Error(
                getConsistencyErrorMessage(
                    response
                )
            );

        }

        renderConsistencySummary(
            response.data
        );

        renderConsistencyCalendar(
            response.data
        );

        setupConsistencyTooltips();

        const scrollContainer =
            document.getElementById(
                "profile-consistency-scroll"
            );

        if (scrollContainer) {

            requestAnimationFrame(() => {

                scrollContainer.scrollLeft =
                    scrollContainer.scrollWidth;

            });

        }

        loading.classList.add(
            "hidden"
        );

        content.classList.remove(
            "hidden"
        );

    } catch (caughtError) {

        console.error(
            "Erro ao carregar calendário de consistência:",
            caughtError
        );

        loading.classList.add(
            "hidden"
        );

        error.textContent =
            caughtError instanceof Error
                ? caughtError.message
                : "Não foi possível carregar o calendário de consistência.";

        error.classList.remove(
            "hidden"
        );

    }

}

/**
 * Retorna os elementos que compõem o tooltip.
 */
function getConsistencyTooltipElements() {

    return {
        tooltip:
            document.getElementById(
                "profile-consistency-tooltip"
            ),

        date:
            document.getElementById(
                "profile-consistency-tooltip-date"
            ),

        tasks:
            document.getElementById(
                "profile-consistency-tooltip-tasks"
            ),

        xp:
            document.getElementById(
                "profile-consistency-tooltip-xp"
            ),

        streak:
            document.getElementById(
                "profile-consistency-tooltip-streak"
            )
    };

}

/**
 * Posiciona o tooltip próximo ao quadrado selecionado.
 */
function positionConsistencyTooltip(
    button,
    tooltip
) {

    const spacing = 10;
    const viewportMargin = 8;

    const buttonRect =
        button.getBoundingClientRect();

    /*
     * O tooltip precisa estar visível para que suas
     * dimensões possam ser calculadas corretamente.
     */
    const tooltipRect =
        tooltip.getBoundingClientRect();

    let left =
        buttonRect.left +
        (
            buttonRect.width -
            tooltipRect.width
        ) / 2;

    /*
     * Por padrão, o tooltip aparece acima do dia.
     */
    let top =
        buttonRect.top -
        tooltipRect.height -
        spacing;

    /*
     * Caso não exista espaço acima, aparece abaixo.
     */
    if (top < viewportMargin) {

        top =
            buttonRect.bottom +
            spacing;

    }

    /*
     * Impede que saia pela lateral esquerda.
     */
    left =
        Math.max(
            viewportMargin,
            left
        );

    /*
     * Impede que saia pela lateral direita.
     */
    left =
        Math.min(
            left,
            window.innerWidth -
            tooltipRect.width -
            viewportMargin
        );

    /*
     * Proteção adicional para telas muito pequenas.
     */
    top =
        Math.min(
            top,
            window.innerHeight -
            tooltipRect.height -
            viewportMargin
        );

    tooltip.style.left =
        `${Math.round(left)}px`;

    tooltip.style.top =
        `${Math.round(top)}px`;

}

/**
 * Exibe o tooltip de um dia do calendário.
 */
function showConsistencyTooltip(
    button,
    {
        pinned = false
    } = {}
) {

    const dateKey =
        button.dataset.consistencyDate;

    if (!dateKey) {
        return;
    }

    const elements =
        getConsistencyTooltipElements();

    if (
        !elements.tooltip ||
        !elements.date ||
        !elements.tasks ||
        !elements.xp ||
        !elements.streak
    ) {
        return;
    }

    const activity =
        consistencyActivityByDate.get(
            dateKey
        );

    const tasksCompleted =
        Number(
            activity?.tasks_completed
        ) || 0;

    const taskXp =
        Number(
            activity?.task_xp
        ) || 0;

    const qualified =
        activity?.qualified === true;

    elements.date.textContent =
        formatConsistencyDate(
            dateKey
        );

    elements.tasks.textContent =
        formatTasksCompleted(
            tasksCompleted
        );

    elements.xp.textContent =
        taskXp === 1
            ? "1 XP obtido em tarefas"
            : `${taskXp} XP obtidos em tarefas`;

    elements.streak.textContent =
        qualified
            ? "Dia válido para a sequência"
            : "Dia não qualificado para a sequência";

    elements.streak.classList.toggle(
        "text-orange-300",
        qualified
    );

    elements.streak.classList.toggle(
        "text-gray-500",
        !qualified
    );

    /*
     * Remove a associação do botão anterior.
     */
    if (
        activeConsistencyTooltipButton &&
        activeConsistencyTooltipButton !== button
    ) {

        activeConsistencyTooltipButton
            .removeAttribute(
                "aria-describedby"
            );

    }

    activeConsistencyTooltipButton =
        button;

    consistencyTooltipPinned =
        pinned;

    button.setAttribute(
        "aria-describedby",
        "profile-consistency-tooltip"
    );

    elements.tooltip.classList.remove(
        "hidden"
    );

    elements.tooltip.setAttribute(
        "aria-hidden",
        "false"
    );

    /*
     * Posicionamento feito após tornar o elemento
     * mensurável.
     */
    positionConsistencyTooltip(
        button,
        elements.tooltip
    );

}

/**
 * Esconde o tooltip do calendário.
 */
function hideConsistencyTooltip({
    force = false
} = {}) {

    if (
        consistencyTooltipPinned &&
        !force
    ) {
        return;
    }

    const {
        tooltip
    } =
        getConsistencyTooltipElements();

    if (!tooltip) {
        return;
    }

    tooltip.classList.add(
        "hidden"
    );

    tooltip.setAttribute(
        "aria-hidden",
        "true"
    );

    if (activeConsistencyTooltipButton) {

        activeConsistencyTooltipButton
            .removeAttribute(
                "aria-describedby"
            );

    }

    activeConsistencyTooltipButton =
        null;

    consistencyTooltipPinned =
        false;

}

/**
 * Configura os eventos dos tooltips do calendário.
 */
function setupConsistencyTooltips() {

    /*
     * Remove listeners de uma renderização anterior.
     */
    if (consistencyTooltipController) {

        consistencyTooltipController.abort();

    }

    consistencyTooltipController =
        new AbortController();

    const {
        signal
    } =
        consistencyTooltipController;

    const buttons =
        document.querySelectorAll(
            "[data-consistency-date]"
        );

    const scrollContainer =
        document.getElementById(
            "profile-consistency-scroll"
        );

    buttons.forEach((button) => {

        /*
         * Mouse e caneta.
         */
        button.addEventListener(
            "pointerenter",
            (event) => {

                if (
                    event.pointerType === "touch"
                ) {
                    return;
                }

                if (
                    consistencyTooltipPinned
                ) {
                    return;
                }

                showConsistencyTooltip(
                    button
                );

            },
            {
                signal
            }
        );

        button.addEventListener(
            "pointerleave",
            (event) => {

                if (
                    event.pointerType === "touch"
                ) {
                    return;
                }

                hideConsistencyTooltip();

            },
            {
                signal
            }
        );

        /*
         * Navegação por teclado.
         */
        button.addEventListener(
            "focus",
            () => {

                if (
                    consistencyTooltipPinned
                ) {
                    return;
                }

                showConsistencyTooltip(
                    button
                );

            },
            {
                signal
            }
        );

        button.addEventListener(
            "blur",
            () => {

                hideConsistencyTooltip();

            },
            {
                signal
            }
        );

        /*
         * Clique ou toque fixa o tooltip.
         */
        button.addEventListener(
            "click",
            (event) => {

                event.stopPropagation();

                const isSameButton =
                    activeConsistencyTooltipButton ===
                    button;

                if (
                    isSameButton &&
                    consistencyTooltipPinned
                ) {

                    hideConsistencyTooltip({
                        force: true
                    });

                    return;

                }

                showConsistencyTooltip(
                    button,
                    {
                        pinned: true
                    }
                );

            },
            {
                signal
            }
        );

        button.addEventListener(
            "keydown",
            (event) => {

                if (
                    event.key !== "Escape"
                ) {
                    return;
                }

                hideConsistencyTooltip({
                    force: true
                });

                button.blur();

            },
            {
                signal
            }
        );

    });

    /*
     * Fecha ao tocar ou clicar fora.
     */
    document.addEventListener(
        "click",
        (event) => {

            const clickedDay =
                event.target.closest(
                    "[data-consistency-date]"
                );

            if (clickedDay) {
                return;
            }

            hideConsistencyTooltip({
                force: true
            });

        },
        {
            signal
        }
    );

    /*
     * Fecha durante a rolagem do calendário.
     */
    scrollContainer?.addEventListener(
        "scroll",
        () => {

            hideConsistencyTooltip({
                force: true
            });

        },
        {
            signal,
            passive: true
        }
    );

    /*
     * Fecha caso a página inteira seja rolada.
     */
    window.addEventListener(
        "scroll",
        () => {

            hideConsistencyTooltip({
                force: true
            });

        },
        {
            signal,
            passive: true
        }
    );

    /*
     * Fecha caso o tamanho da tela seja alterado.
     */
    window.addEventListener(
        "resize",
        () => {

            hideConsistencyTooltip({
                force: true
            });

        },
        {
            signal,
            passive: true
        }
    );

}


/**
 * Atualiza o estado visual das abas.
 */
function updateProfileTabs(activeTab) {

    document
        .querySelectorAll("[data-profile-tab]")
        .forEach((button) => {

            const isActive =
                button.dataset.profileTab === activeTab;

            button.classList.toggle(
                "bg-purple-600",
                isActive
            );

            button.classList.toggle(
                "text-white",
                isActive
            );

            button.classList.toggle(
                "text-gray-400",
                !isActive
            );

            button.classList.toggle(
                "hover:bg-[#2A2A2A]",
                !isActive
            );

            button.setAttribute(
                "aria-selected",
                String(isActive)
            );

        });

}


/**
 * Renderiza uma aba interna.
 */
async function renderProfileTab(tabName) {

    const content =
        document.getElementById(
            "profile-tab-content"
        );

    if (!content) {
        return;
    }

    if (consistencyTooltipController) {

        consistencyTooltipController.abort();

        consistencyTooltipController =
            null;

    }

    hideConsistencyTooltip({
        force: true
    });

    const resolvedTab =
        tabName === "achievements"
            ? "achievements"
            : "overview";

    activeProfileTab = resolvedTab;

    updateProfileTabs(
        resolvedTab
    );

    if (resolvedTab === "achievements") {

        /*
         * Reutilizamos a página de conquistas dentro
         * do container interno do Perfil.
         */
        await initAchievementsPage(
            content
        );

        return;

    }

    content.innerHTML =
        getProfileOverviewTemplate();

    await loadConsistencyCalendar();

}


/**
 * Configura as abas internas.
 */
function setupProfileTabs() {

    document
        .querySelectorAll("[data-profile-tab]")
        .forEach((button) => {

            button.addEventListener(
                "click",
                async () => {

                    await renderProfileTab(
                        button.dataset.profileTab
                    );

                }
            );

        });

}


/**
 * Inicializa a rota Perfil.
 */
export async function initProfilePage(
    container
) {

    if (!container) {

        throw new Error(
            "O container da página de Perfil não foi informado."
        );

    }

    container.innerHTML =
        getProfilePageTemplate();

    setupProfileTabs();

    await renderProfileTab(
        activeProfileTab
    );
    /*
    * Atualiza também a bolinha da aba interna,
    * que acabou de ser criada no DOM.
    */
    await refreshAchievementBadges();

}