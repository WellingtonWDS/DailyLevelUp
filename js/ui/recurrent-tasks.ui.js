/**
 * ============================================================
 * Daily Level Up
 * Recurrent Tasks UI
 * ============================================================
 */


/**
 * ============================================================
 * HELPERS GERAIS
 * ============================================================
 */

import {
    icon
} from "../ui/icons.ui.js";

function getElement(id) {

    return document.getElementById(id);

}


function escapeHtml(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


function formatNumber(value) {

    return new Intl.NumberFormat(
        "pt-BR"
    ).format(
        Number(value || 0)
    );

}


function formatDate(value) {

    if (!value) {
        return "—";
    }

    const dateParts =
        String(value)
            .slice(0, 10)
            .split("-");

    if (dateParts.length !== 3) {
        return "Data inválida";
    }

    const [
        year,
        month,
        day
    ] = dateParts;

    return `${day}/${month}/${year}`;

}


function formatTime(value) {

    if (!value) {
        return "—";
    }

    return String(value)
        .slice(0, 5);

}


function formatDateTime(value) {

    if (!value) {
        return "—";
    }

    const date =
        new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Data inválida";
    }

    return new Intl.DateTimeFormat(
        "pt-BR",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    ).format(date);

}


const WEEK_DAYS = [
    {
        value: 1,
        shortLabel: "Seg",
        fullLabel: "Segunda-feira"
    },
    {
        value: 2,
        shortLabel: "Ter",
        fullLabel: "Terça-feira"
    },
    {
        value: 3,
        shortLabel: "Qua",
        fullLabel: "Quarta-feira"
    },
    {
        value: 4,
        shortLabel: "Qui",
        fullLabel: "Quinta-feira"
    },
    {
        value: 5,
        shortLabel: "Sex",
        fullLabel: "Sexta-feira"
    },
    {
        value: 6,
        shortLabel: "Sáb",
        fullLabel: "Sábado"
    },
    {
        value: 7,
        shortLabel: "Dom",
        fullLabel: "Domingo"
    }
];


const MONTHS = [
    {
        value: 1,
        label: "Janeiro"
    },
    {
        value: 2,
        label: "Fevereiro"
    },
    {
        value: 3,
        label: "Março"
    },
    {
        value: 4,
        label: "Abril"
    },
    {
        value: 5,
        label: "Maio"
    },
    {
        value: 6,
        label: "Junho"
    },
    {
        value: 7,
        label: "Julho"
    },
    {
        value: 8,
        label: "Agosto"
    },
    {
        value: 9,
        label: "Setembro"
    },
    {
        value: 10,
        label: "Outubro"
    },
    {
        value: 11,
        label: "Novembro"
    },
    {
        value: 12,
        label: "Dezembro"
    }
];


function getFrequencyIcon(
    frequency
) {

    const icons = {
        DAILY:
            "calendar",

        WEEKLY:
            "calendarDays",

        BIWEEKLY:
            "repeat",

        MONTHLY:
            "calendarDays",

        YEARLY:
            "star"
    };

    return icon(
        icons[frequency] || "repeat",
        "h-6 w-6"
    );

}


function getWeightClasses(weightName) {

    const classes = {
        SIMPLE:
            "border-green-500/20 bg-green-500/10 text-green-300",

        MODERATE:
            "border-yellow-500/20 bg-yellow-500/10 text-yellow-300",

        COMPLEX:
            "border-red-500/20 bg-red-500/10 text-red-300"
    };

    return classes[weightName] ||
        "border-gray-500/20 bg-gray-500/10 text-gray-300";

}


function getWeightLabel(weightName) {

    const labels = {
        SIMPLE:
            "Simples",

        MODERATE:
            "Moderada",

        COMPLEX:
            "Complexa"
    };

    return labels[weightName] || weightName || "—";

}


function getDaysOfWeekLabel(daysOfWeek) {

    if (
        !Array.isArray(daysOfWeek) ||
        daysOfWeek.length === 0
    ) {
        return "";
    }

    return daysOfWeek
        .map((dayNumber) => {

            const day =
                WEEK_DAYS.find(
                    (item) =>
                        item.value ===
                        Number(dayNumber)
                );

            return day?.shortLabel || "";

        })
        .filter(Boolean)
        .join(", ");

}


/**
 * ============================================================
 * ELEMENTOS DA PÁGINA
 * ============================================================
 */

export function getRecurrentTasksElements() {

    const elements = {
        loading:
            getElement(
                "recurrent-tasks-loading"
            ),

        error:
            getElement(
                "recurrent-tasks-error"
            ),

        errorMessage:
            getElement(
                "recurrent-tasks-error-message"
            ),

        retryButton:
            getElement(
                "recurrent-tasks-retry-btn"
            ),

        content:
            getElement(
                "recurrent-tasks-content"
            ),

        list:
            getElement(
                "recurrent-tasks-list"
            ),

        empty:
            getElement(
                "recurrent-tasks-empty"
            ),

        filter:
            getElement(
                "recurrent-tasks-filter"
            ),

        totalCount:
            getElement(
                "recurrent-tasks-total-count"
            ),

        activeCount:
            getElement(
                "recurrent-tasks-active-count"
            ),

        pausedCount:
            getElement(
                "recurrent-tasks-paused-count"
            ),

        generatedCount:
            getElement(
                "recurrent-tasks-generated-count"
            ),

        newButtons:
            [
                getElement(
                    "new-recurrent-task-btn"
                )
            ].filter(Boolean)
    };

    const requiredElements = [
        "loading",
        "error",
        "errorMessage",
        "content",
        "list",
        "empty"
    ];

    const missingElements =
        requiredElements.filter(
            (elementName) =>
                !elements[elementName]
        );

    if (missingElements.length > 0) {

        throw new Error(
            `Elementos obrigatórios da página de tarefas recorrentes não encontrados: ${missingElements.join(", ")}`
        );

    }

    return elements;

}


/**
 * ============================================================
 * ESTADOS DA PÁGINA
 * ============================================================
 */

export function showRecurrentTasksLoading(
    elements
) {

    elements.loading.classList.remove(
        "hidden"
    );

    elements.error.classList.add(
        "hidden"
    );

    elements.error.classList.remove(
        "flex"
    );

    elements.content.classList.add(
        "hidden"
    );

}


export function showRecurrentTasksError(
    elements,
    message
) {

    elements.loading.classList.add(
        "hidden"
    );

    elements.content.classList.add(
        "hidden"
    );

    elements.errorMessage.textContent =
        message ||
        "Não foi possível carregar as tarefas recorrentes.";

    elements.error.classList.remove(
        "hidden"
    );

    elements.error.classList.add(
        "flex"
    );

}


export function showRecurrentTasksContent(
    elements
) {

    elements.loading.classList.add(
        "hidden"
    );

    elements.error.classList.add(
        "hidden"
    );

    elements.error.classList.remove(
        "flex"
    );

    elements.content.classList.remove(
        "hidden"
    );

}


/**
 * ============================================================
 * FILTROS E RESUMO
 * ============================================================
 */

export function getSelectedRecurrentTaskFilter(
    elements
) {

    return elements.filter?.value || "ALL";

}


export function filterRecurrentTasks(
    recurrentTasks,
    selectedFilter
) {

    switch (selectedFilter) {

        case "ACTIVE":

            return recurrentTasks.filter(
                (task) =>
                    task.is_active === true
            );

        case "PAUSED":

            return recurrentTasks.filter(
                (task) =>
                    task.is_active !== true
            );

        case "DAILY":

            return recurrentTasks.filter(
                (task) =>
                    task.frequency === "DAILY"
            );

        case "WEEKLY":

            return recurrentTasks.filter(
                (task) =>
                    task.frequency === "WEEKLY" ||
                    task.frequency === "BIWEEKLY"
            );

        case "MONTHLY":

            return recurrentTasks.filter(
                (task) =>
                    task.frequency === "MONTHLY" ||
                    task.frequency === "YEARLY"
            );

        default:

            return recurrentTasks;

    }

}


export function updateRecurrentTasksSummary(
    elements,
    recurrentTasks
) {

    const activeCount =
        recurrentTasks.filter(
            (task) =>
                task.is_active === true
        ).length;

    const pausedCount =
        recurrentTasks.length -
        activeCount;

    const generatedCount =
        recurrentTasks.reduce(
            (
                total,
                task
            ) =>
                total +
                Number(
                    task.generated_tasks_count || 0
                ),
            0
        );

    if (elements.totalCount) {

        elements.totalCount.textContent =
            formatNumber(
                recurrentTasks.length
            );

    }

    if (elements.activeCount) {

        elements.activeCount.textContent =
            formatNumber(
                activeCount
            );

    }

    if (elements.pausedCount) {

        elements.pausedCount.textContent =
            formatNumber(
                pausedCount
            );

    }

    if (elements.generatedCount) {

        elements.generatedCount.textContent =
            formatNumber(
                generatedCount
            );

    }

}


/**
 * ============================================================
 * CARDS DAS RECORRÊNCIAS
 * ============================================================
 */

function createRecurrentTaskCard(
    recurrentTask
) {

    const isActive =
        recurrentTask.is_active === true;

    const statusClasses =
        isActive
            ? "border-green-500/20 bg-green-500/10 text-green-300"
            : "border-gray-500/20 bg-gray-500/10 text-gray-400";

    const statusLabel =
        isActive
            ? "Ativa"
            : "Pausada";

    const toggleLabel =
        isActive
            ? "Pausar"
            : "Reativar";

    const toggleIcon =
        icon(
            isActive
                ? "pause"
                : "play",
            "h-4 w-4"
        );

    const frequencyIcon =
        getFrequencyIcon(
            recurrentTask.frequency
        );

    const weightClasses =
        getWeightClasses(
            recurrentTask.weight_name
        );

    const daysLabel =
        getDaysOfWeekLabel(
            recurrentTask.days_of_week
        );

    return `
        <article
            class="
                rounded-2xl
                border border-[#2A2A2A]
                bg-[#1E1E1E]
                p-5
                transition
                hover:border-purple-500/30
                ${isActive ? "" : "opacity-75"}
            "
            data-recurrent-task-card="${recurrentTask.recurrent_task_id}"
        >

            <div
                class="
                    flex
                    items-start
                    justify-between
                    gap-4
                "
            >

                <div
                    class="
                        flex
                        min-w-0
                        gap-3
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
                            bg-purple-500/10
                            text-2xl
                        "
                        aria-hidden="true"
                    >
                        ${frequencyIcon}
                    </div>

                    <div class="min-w-0">

                        <h3
                            class="
                                break-words
                                text-base
                                font-semibold
                                text-white
                            "
                        >
                            ${escapeHtml(recurrentTask.title)}
                        </h3>

                        <p
                            class="
                                mt-1
                                text-xs
                                leading-relaxed
                                text-gray-400
                            "
                        >
                            ${
                                recurrentTask.description
                                    ? escapeHtml(
                                        recurrentTask.description
                                    )
                                    : "Sem descrição."
                            }
                        </p>

                    </div>

                </div>

                <span
                    class="
                        flex-shrink-0
                        rounded-full
                        border
                        px-2
                        py-1
                        text-[11px]
                        font-medium
                        ${statusClasses}
                    "
                >
                    ${statusLabel}
                </span>

            </div>

            <div
                class="
                    mt-4
                    flex
                    flex-wrap
                    gap-2
                "
            >

                <span
                    class="
                        rounded-full
                        border border-purple-500/20
                        bg-purple-500/10
                        px-2
                        py-1
                        text-xs
                        text-purple-300
                    "
                >
                    ${escapeHtml(
                        recurrentTask.frequency_label
                    )}
                </span>

                ${
                    daysLabel
                        ? `
                            <span
                                class="
                                    rounded-full
                                    border border-[#3A3A3A]
                                    bg-[#252525]
                                    px-2
                                    py-1
                                    text-xs
                                    text-gray-400
                                "
                            >
                                ${escapeHtml(daysLabel)}
                            </span>
                        `
                        : ""
                }

                <span
                    class="
                        rounded-full
                        border border-[#3A3A3A]
                        bg-[#252525]
                        px-2
                        py-1
                        text-xs
                        text-gray-400
                    "
                >
                    <span
                        class="
                            inline-flex
                            items-center
                            gap-1.5
                        "
                    >
                        ${icon("clock", "h-3.5 w-3.5")}
                        <span>
                            ${formatTime(
                                recurrentTask.scheduled_time
                            )}
                        </span>
                    </span>
                </span>

                <span
                    class="
                        rounded-full
                        border
                        px-2
                        py-1
                        text-xs
                        ${weightClasses}
                    "
                >
                    ${getWeightLabel(
                        recurrentTask.weight_name
                    )}
                </span>

            </div>

            <div
                class="
                    mt-4
                    grid
                    grid-cols-2
                    gap-3
                    rounded-xl
                    bg-black/10
                    p-3
                    sm:grid-cols-4
                "
            >

                <div>
                    <p class="text-[10px] uppercase text-gray-600">
                        XP
                    </p>

                    <p class="mt-1 text-sm font-semibold text-purple-300">
                        +${formatNumber(
                            recurrentTask.xp_reward
                        )}
                    </p>
                </div>

                <div>
                    <p class="text-[10px] uppercase text-gray-600">
                        Pontos
                    </p>

                    <p class="mt-1 text-sm font-semibold text-yellow-300">
                        +${formatNumber(
                            recurrentTask.points_reward
                        )}
                    </p>
                </div>

                <div>
                    <p class="text-[10px] uppercase text-gray-600">
                        Geradas
                    </p>

                    <p class="mt-1 text-sm font-semibold text-gray-300">
                        ${formatNumber(
                            recurrentTask.generated_tasks_count
                        )}
                    </p>
                </div>

                <div>
                    <p class="text-[10px] uppercase text-gray-600">
                        Início
                    </p>

                    <p class="mt-1 text-sm font-semibold text-gray-300">
                        ${formatDate(
                            recurrentTask.start_date
                        )}
                    </p>
                </div>

            </div>

            <div
                class="
                    mt-4
                    rounded-xl
                    border border-[#2A2A2A]
                    bg-[#181818]
                    px-3
                    py-3
                "
            >

                ${
                    isActive
                        ? `
                            <p class="text-xs text-gray-500">
                                Próxima ocorrência
                            </p>

                            <p class="mt-1 text-sm font-medium text-white">
                                ${
                                    recurrentTask.next_due_date
                                        ? formatDateTime(
                                            recurrentTask.next_due_date
                                        )
                                        : "Nenhuma ocorrência encontrada"
                                }
                            </p>
                        `
                        : `
                            <p class="text-xs text-gray-500">
                                Recorrência pausada
                            </p>

                            <p class="mt-1 text-sm text-gray-400">
                                Nenhuma nova tarefa será gerada enquanto estiver pausada.
                            </p>
                        `
                }

            </div>

            <div
                class="
                    mt-5
                    grid
                    grid-cols-3
                    gap-2
                "
            >

                <button
                    type="button"
                    data-action="edit-recurrent-task"
                    data-recurrent-task-id="${recurrentTask.recurrent_task_id}"
                    class="
                        rounded-lg
                        bg-[#2A2A2A]
                        px-3
                        py-2.5
                        text-sm
                        text-gray-300
                        transition
                        hover:bg-[#363636]
                    "
                >
                    <span
                        class="
                            flex
                            items-center
                            justify-center
                            gap-2
                        "
                    >
                        ${icon("edit", "h-4 w-4")}
                        <span>Editar</span>
                    </span>
                </button>

                <button
                    type="button"
                    data-action="toggle-recurrent-task"
                    data-recurrent-task-id="${recurrentTask.recurrent_task_id}"
                    data-next-active="${String(!isActive)}"
                    class="
                        rounded-lg
                        bg-purple-500/10
                        px-3
                        py-2.5
                        text-sm
                        text-purple-300
                        transition
                        hover:bg-purple-500/20
                    "
                >
                    <span
                        class="
                            flex
                            items-center
                            justify-center
                            gap-2
                        "
                    >
                        ${toggleIcon}
                        <span>${toggleLabel}</span>
                    </span>
                </button>

                <button
                    type="button"
                    data-action="delete-recurrent-task"
                    data-recurrent-task-id="${recurrentTask.recurrent_task_id}"
                    class="
                        rounded-lg
                        bg-red-500/10
                        px-3
                        py-2.5
                        text-sm
                        text-red-400
                        transition
                        hover:bg-red-500/20
                    "
                >
                    <span
                        class="
                            flex
                            items-center
                            justify-center
                            gap-2
                        "
                    >
                        ${toggleIcon}
                        <span>${toggleLabel}</span>
                    </span>
                </button>

            </div>

        </article>
    `;

}


export function renderRecurrentTasks(
    elements,
    recurrentTasks,
    fullRecurrentTasks = recurrentTasks
) {

    showRecurrentTasksContent(
        elements
    );

    updateRecurrentTasksSummary(
        elements,
        fullRecurrentTasks
    );

    if (
        !Array.isArray(recurrentTasks) ||
        recurrentTasks.length === 0
    ) {

        elements.list.innerHTML = "";

        elements.list.classList.add(
            "hidden"
        );

        elements.empty.classList.remove(
            "hidden"
        );

        return;

    }

    elements.empty.classList.add(
        "hidden"
    );

    elements.list.classList.remove(
        "hidden"
    );

    elements.list.innerHTML =
        recurrentTasks
            .map(
                createRecurrentTaskCard
            )
            .join("");

}


/**
 * ============================================================
 * TEMPLATE DO MODAL
 * ============================================================
 */

function getWeekDayButtonsTemplate() {

    return WEEK_DAYS
        .map(
            (day) => `
                <label
                    class="
                        cursor-pointer
                        select-none
                    "
                >
                    <input
                        type="checkbox"
                        value="${day.value}"
                        data-recurrent-week-day
                        class="peer sr-only"
                    >

                    <span
                        class="
                            flex
                            h-10
                            items-center
                            justify-center
                            rounded-lg
                            border border-[#3A3A3A]
                            bg-[#2A2A2A]
                            px-2
                            text-xs
                            text-gray-400
                            transition
                            peer-checked:border-purple-500
                            peer-checked:bg-purple-500/20
                            peer-checked:text-purple-200
                        "
                        title="${day.fullLabel}"
                    >
                        ${day.shortLabel}
                    </span>
                </label>
            `
        )
        .join("");

}


function getMonthOptionsTemplate() {

    return MONTHS
        .map(
            (month) => `
                <option value="${month.value}">
                    ${month.label}
                </option>
            `
        )
        .join("");

}


export function getRecurrentTaskModalTemplate() {

    return `
        <div
            id="recurrent-task-modal"
            class="
                hidden
                fixed
                inset-0
                z-50
                items-end
                justify-center
                bg-black/70
                px-4
                sm:items-center
            "
            role="dialog"
            aria-modal="true"
            aria-labelledby="recurrent-task-modal-title"
        >

            <div
                class="
                    max-h-[92vh]
                    w-full
                    max-w-2xl
                    overflow-y-auto
                    rounded-t-2xl
                    border border-[#2A2A2A]
                    bg-[#1E1E1E]
                    p-5
                    sm:rounded-2xl
                    sm:p-6
                "
            >

                <div
                    class="
                        flex
                        items-start
                        justify-between
                        gap-4
                    "
                >

                    <div>
                        <h2
                            id="recurrent-task-modal-title"
                            class="text-lg font-semibold"
                        >
                            Nova tarefa recorrente
                        </h2>

                        <p class="mt-1 text-xs text-gray-500">
                            Configure uma rotina para gerar tarefas automaticamente.
                        </p>
                    </div>

                    <button
                        type="button"
                        id="recurrent-task-modal-close"
                        class="
                            flex
                            h-9
                            w-9
                            items-center
                            justify-center
                            rounded-full
                            bg-[#2A2A2A]
                            text-gray-400
                            transition
                            hover:bg-[#363636]
                            hover:text-white
                        "
                        aria-label="Fechar modal"
                    >
                        ${icon(
                            "close",
                            "h-4 w-4"
                        )}
                    </button>

                </div>

                <div
                    id="recurrent-task-form-error"
                    class="
                        hidden
                        mt-4
                        rounded-lg
                        border border-red-500/30
                        bg-red-500/10
                        px-3
                        py-2
                        text-sm
                        text-red-400
                    "
                ></div>

                <form
                    id="recurrent-task-form"
                    class="mt-5 space-y-5"
                    novalidate
                >

                    <input
                        type="hidden"
                        id="recurrent-task-form-id"
                    >

                    <div>
                        <label
                            for="recurrent-task-form-title"
                            class="
                                mb-1
                                block
                                text-xs
                                text-gray-400
                            "
                        >
                            Título
                        </label>

                        <input
                            type="text"
                            id="recurrent-task-form-title"
                            minlength="3"
                            maxlength="100"
                            required
                            class="
                                w-full
                                rounded-lg
                                border border-[#3A3A3A]
                                bg-[#2A2A2A]
                                px-3
                                py-2.5
                                text-sm
                                text-white
                                focus:border-purple-500
                                focus:outline-none
                            "
                            placeholder="Ex.: Estudar inglês"
                        >
                    </div>

                    <div>
                        <label
                            for="recurrent-task-form-description"
                            class="
                                mb-1
                                block
                                text-xs
                                text-gray-400
                            "
                        >
                            Descrição
                        </label>

                        <textarea
                            id="recurrent-task-form-description"
                            rows="3"
                            class="
                                w-full
                                resize-none
                                rounded-lg
                                border border-[#3A3A3A]
                                bg-[#2A2A2A]
                                px-3
                                py-2.5
                                text-sm
                                text-white
                                focus:border-purple-500
                                focus:outline-none
                            "
                            placeholder="Detalhes opcionais da rotina"
                        ></textarea>
                    </div>

                    <div
                        class="
                            grid
                            grid-cols-1
                            gap-3
                            sm:grid-cols-2
                        "
                    >

                        <div>
                            <label
                                for="recurrent-task-form-frequency"
                                class="
                                    mb-1
                                    block
                                    text-xs
                                    text-gray-400
                                "
                            >
                                Frequência
                            </label>

                            <select
                                id="recurrent-task-form-frequency"
                                required
                                class="
                                    w-full
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >
                                <option value="DAILY">
                                    Diária
                                </option>

                                <option value="WEEKLY">
                                    Semanal
                                </option>

                                <option value="BIWEEKLY">
                                    Quinzenal
                                </option>

                                <option value="MONTHLY">
                                    Mensal
                                </option>

                                <option value="YEARLY">
                                    Anual
                                </option>
                            </select>
                        </div>

                        <div>
                            <label
                                for="recurrent-task-form-weight"
                                class="
                                    mb-1
                                    block
                                    text-xs
                                    text-gray-400
                                "
                            >
                                Dificuldade
                            </label>

                            <select
                                id="recurrent-task-form-weight"
                                required
                                class="
                                    w-full
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >
                                <option value="1">
                                    Simples — 10 XP / 5 pontos
                                </option>

                                <option value="2">
                                    Moderada — 25 XP / 15 pontos
                                </option>

                                <option value="3">
                                    Complexa — 50 XP / 30 pontos
                                </option>
                            </select>
                        </div>

                    </div>

                    <div
                        id="recurrent-task-daily-fields"
                        class="space-y-2"
                    >
                        <label
                            for="recurrent-task-form-interval"
                            class="
                                block
                                text-xs
                                text-gray-400
                            "
                        >
                            Repetir a cada
                        </label>

                        <div
                            class="
                                flex
                                items-center
                                gap-3
                            "
                        >
                            <input
                                type="number"
                                id="recurrent-task-form-interval"
                                min="1"
                                max="365"
                                value="1"
                                class="
                                    w-24
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >

                            <span class="text-sm text-gray-400">
                                dia(s)
                            </span>
                        </div>
                    </div>

                    <div
                        id="recurrent-task-weekly-fields"
                        class="hidden space-y-2"
                    >

                        <p class="text-xs text-gray-400">
                            Dias da semana
                        </p>

                        <div
                            class="
                                grid
                                grid-cols-4
                                gap-2
                                sm:grid-cols-7
                            "
                        >
                            ${getWeekDayButtonsTemplate()}
                        </div>

                    </div>

                    <div
                        id="recurrent-task-monthly-fields"
                        class="hidden"
                    >
                        <label
                            for="recurrent-task-form-day-of-month"
                            class="
                                mb-1
                                block
                                text-xs
                                text-gray-400
                            "
                        >
                            Dia do mês
                        </label>

                        <input
                            type="number"
                            id="recurrent-task-form-day-of-month"
                            min="1"
                            max="31"
                            value="1"
                            class="
                                w-full
                                rounded-lg
                                border border-[#3A3A3A]
                                bg-[#2A2A2A]
                                px-3
                                py-2.5
                                text-sm
                                text-white
                            "
                        >

                        <p class="mt-1 text-[11px] text-gray-600">
                            Em meses menores, será utilizado o último dia disponível.
                        </p>
                    </div>

                    <div
                        id="recurrent-task-yearly-fields"
                        class="
                            hidden
                            grid-cols-1
                            gap-3
                            sm:grid-cols-2
                        "
                    >

                        <div>
                            <label
                                for="recurrent-task-form-month-of-year"
                                class="
                                    mb-1
                                    block
                                    text-xs
                                    text-gray-400
                                "
                            >
                                Mês
                            </label>

                            <select
                                id="recurrent-task-form-month-of-year"
                                class="
                                    w-full
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >
                                ${getMonthOptionsTemplate()}
                            </select>
                        </div>

                        <div>
                            <label
                                for="recurrent-task-form-yearly-day"
                                class="
                                    mb-1
                                    block
                                    text-xs
                                    text-gray-400
                                "
                            >
                                Dia
                            </label>

                            <input
                                type="number"
                                id="recurrent-task-form-yearly-day"
                                min="1"
                                max="31"
                                value="1"
                                class="
                                    w-full
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >
                        </div>

                    </div>

                    <div
                        class="
                            grid
                            grid-cols-1
                            gap-3
                            sm:grid-cols-2
                        "
                    >

                        <div>
                            <label
                                for="recurrent-task-form-time"
                                class="
                                    mb-1
                                    block
                                    text-xs
                                    text-gray-400
                                "
                            >
                                Horário limite
                            </label>

                            <input
                                type="time"
                                id="recurrent-task-form-time"
                                value="23:59"
                                required
                                class="
                                    w-full
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >
                        </div>

                        <div>
                            <label
                                for="recurrent-task-form-start-date"
                                class="
                                    mb-1
                                    block
                                    text-xs
                                    text-gray-400
                                "
                            >
                                Data de início
                            </label>

                            <input
                                type="date"
                                id="recurrent-task-form-start-date"
                                required
                                class="
                                    w-full
                                    rounded-lg
                                    border border-[#3A3A3A]
                                    bg-[#2A2A2A]
                                    px-3
                                    py-2.5
                                    text-sm
                                    text-white
                                "
                            >
                        </div>

                    </div>

                    <div
                        class="
                            flex
                            flex-col-reverse
                            gap-3
                            pt-2
                            sm:flex-row
                        "
                    >

                        <button
                            type="button"
                            id="recurrent-task-form-cancel"
                            class="
                                flex-1
                                rounded-lg
                                bg-[#2A2A2A]
                                px-4
                                py-2.5
                                text-sm
                                text-gray-300
                                transition
                                hover:bg-[#363636]
                            "
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            id="recurrent-task-form-submit"
                            class="
                                flex
                                flex-1
                                items-center
                                justify-center
                                gap-2
                                rounded-lg
                                bg-purple-600
                                px-4
                                py-2.5
                                text-sm
                                font-semibold
                                text-white
                                transition
                                hover:bg-purple-700
                                disabled:cursor-not-allowed
                                disabled:opacity-60
                            "
                        >
                            Salvar recorrência
                        </button>

                    </div>

                </form>

            </div>

        </div>
    `;

}


/**
 * ============================================================
 * ELEMENTOS DO MODAL
 * ============================================================
 */

export function getRecurrentTaskModalElements() {

    const elements = {
        modal:
            getElement(
                "recurrent-task-modal"
            ),

        modalTitle:
            getElement(
                "recurrent-task-modal-title"
            ),

        closeButton:
            getElement(
                "recurrent-task-modal-close"
            ),

        cancelButton:
            getElement(
                "recurrent-task-form-cancel"
            ),

        form:
            getElement(
                "recurrent-task-form"
            ),

        error:
            getElement(
                "recurrent-task-form-error"
            ),

        recurrentTaskId:
            getElement(
                "recurrent-task-form-id"
            ),

        title:
            getElement(
                "recurrent-task-form-title"
            ),

        description:
            getElement(
                "recurrent-task-form-description"
            ),

        frequency:
            getElement(
                "recurrent-task-form-frequency"
            ),

        weightId:
            getElement(
                "recurrent-task-form-weight"
            ),

        intervalValue:
            getElement(
                "recurrent-task-form-interval"
            ),

        dayOfMonth:
            getElement(
                "recurrent-task-form-day-of-month"
            ),

        yearlyDay:
            getElement(
                "recurrent-task-form-yearly-day"
            ),

        monthOfYear:
            getElement(
                "recurrent-task-form-month-of-year"
            ),

        scheduledTime:
            getElement(
                "recurrent-task-form-time"
            ),

        startDate:
            getElement(
                "recurrent-task-form-start-date"
            ),

        dailyFields:
            getElement(
                "recurrent-task-daily-fields"
            ),

        weeklyFields:
            getElement(
                "recurrent-task-weekly-fields"
            ),

        monthlyFields:
            getElement(
                "recurrent-task-monthly-fields"
            ),

        yearlyFields:
            getElement(
                "recurrent-task-yearly-fields"
            ),

        weekDayInputs:
            Array.from(
                document.querySelectorAll(
                    "[data-recurrent-week-day]"
                )
            ),

        submitButton:
            getElement(
                "recurrent-task-form-submit"
            )
    };

    const requiredElements = [
        "modal",
        "modalTitle",
        "closeButton",
        "cancelButton",
        "form",
        "error",
        "title",
        "frequency",
        "weightId",
        "scheduledTime",
        "startDate",
        "submitButton"
    ];

    const missingElements =
        requiredElements.filter(
            (elementName) =>
                !elements[elementName]
        );

    if (missingElements.length > 0) {

        throw new Error(
            `Elementos obrigatórios do modal de recorrência não encontrados: ${missingElements.join(", ")}`
        );

    }

    return elements;

}


/**
 * ============================================================
 * CAMPOS DINÂMICOS
 * ============================================================
 */

export function updateRecurrentTaskFrequencyFields(
    elements
) {

    const frequency =
        elements.frequency.value;

    elements.dailyFields.classList.add(
        "hidden"
    );

    elements.weeklyFields.classList.add(
        "hidden"
    );

    elements.monthlyFields.classList.add(
        "hidden"
    );

    elements.yearlyFields.classList.add(
        "hidden"
    );

    elements.yearlyFields.classList.remove(
        "grid"
    );

    switch (frequency) {

        case "DAILY":

            elements.dailyFields.classList.remove(
                "hidden"
            );

            break;

        case "WEEKLY":
        case "BIWEEKLY":

            elements.weeklyFields.classList.remove(
                "hidden"
            );

            break;

        case "MONTHLY":

            elements.monthlyFields.classList.remove(
                "hidden"
            );

            break;

        case "YEARLY":

            elements.yearlyFields.classList.remove(
                "hidden"
            );

            elements.yearlyFields.classList.add(
                "grid"
            );

            break;

    }

}


/**
 * ============================================================
 * ABRIR E FECHAR MODAL
 * ============================================================
 */

function getTodayInputValue() {

    const now =
        new Date();

    const timezoneOffset =
        now.getTimezoneOffset() * 60000;

    return new Date(
        now.getTime() - timezoneOffset
    )
        .toISOString()
        .slice(0, 10);

}


export function openRecurrentTaskModal(
    elements,
    recurrentTask = null
) {

    elements.form.reset();

    elements.error.classList.add(
        "hidden"
    );

    elements.error.textContent = "";

    elements.recurrentTaskId.value = "";

    elements.intervalValue.value = 1;
    elements.dayOfMonth.value = 1;
    elements.yearlyDay.value = 1;
    elements.monthOfYear.value = 1;
    elements.scheduledTime.value = "23:59";
    elements.startDate.value =
        getTodayInputValue();

    elements.weekDayInputs.forEach(
        (input) => {
            input.checked = false;
        }
    );

    if (recurrentTask) {

        elements.modalTitle.textContent =
            "Editar tarefa recorrente";

        elements.recurrentTaskId.value =
            recurrentTask.recurrent_task_id;

        elements.title.value =
            recurrentTask.title || "";

        elements.description.value =
            recurrentTask.description || "";

        elements.frequency.value =
            recurrentTask.frequency || "DAILY";

        elements.weightId.value =
            recurrentTask.weight_id || 1;

        elements.intervalValue.value =
            recurrentTask.interval_value || 1;

        elements.dayOfMonth.value =
            recurrentTask.day_of_month || 1;

        elements.yearlyDay.value =
            recurrentTask.day_of_month || 1;

        elements.monthOfYear.value =
            recurrentTask.month_of_year || 1;

        elements.scheduledTime.value =
            formatTime(
                recurrentTask.scheduled_time
            );

        elements.startDate.value =
            String(
                recurrentTask.start_date || ""
            ).slice(0, 10);

        const selectedDays =
            Array.isArray(
                recurrentTask.days_of_week
            )
                ? recurrentTask.days_of_week
                    .map(Number)
                : [];

        elements.weekDayInputs.forEach(
            (input) => {

                input.checked =
                    selectedDays.includes(
                        Number(input.value)
                    );

            }
        );

    } else {

        elements.modalTitle.textContent =
            "Nova tarefa recorrente";

        elements.frequency.value =
            "DAILY";

        elements.weightId.value =
            "1";

    }

    updateRecurrentTaskFrequencyFields(
        elements
    );

    elements.modal.classList.remove(
        "hidden"
    );

    elements.modal.classList.add(
        "flex"
    );

    document.body.classList.add(
        "overflow-hidden"
    );

    requestAnimationFrame(
        () => {
            elements.title.focus();
        }
    );

}


export function closeRecurrentTaskModal(
    elements
) {

    elements.modal.classList.add(
        "hidden"
    );

    elements.modal.classList.remove(
        "flex"
    );

    document.body.classList.remove(
        "overflow-hidden"
    );

}


/**
 * ============================================================
 * DADOS E VALIDAÇÃO DO FORMULÁRIO
 * ============================================================
 */

export function getRecurrentTaskFormData(
    elements
) {

    const frequency =
        elements.frequency.value;

    const selectedDays =
        elements.weekDayInputs
            .filter(
                (input) =>
                    input.checked
            )
            .map(
                (input) =>
                    Number(input.value)
            );

    let dayOfMonth = null;
    let monthOfYear = null;

    if (frequency === "MONTHLY") {

        dayOfMonth =
            Number(
                elements.dayOfMonth.value
            );

    }

    if (frequency === "YEARLY") {

        dayOfMonth =
            Number(
                elements.yearlyDay.value
            );

        monthOfYear =
            Number(
                elements.monthOfYear.value
            );

    }

    return {
        recurrentTaskId:
            elements.recurrentTaskId.value
                ? Number(
                    elements.recurrentTaskId.value
                )
                : null,

        title:
            elements.title.value.trim(),

        description:
            elements.description.value.trim(),

        frequency,

        weightId:
            Number(
                elements.weightId.value
            ),

        intervalValue:
            frequency === "DAILY"
                ? Number(
                    elements.intervalValue.value
                )
                : 1,

        daysOfWeek:
            (
                frequency === "WEEKLY" ||
                frequency === "BIWEEKLY"
            )
                ? selectedDays
                : null,

        dayOfMonth,

        monthOfYear,

        scheduledTime:
            elements.scheduledTime.value,

        startDate:
            elements.startDate.value
    };

}


export function validateRecurrentTaskFormData(
    data
) {

    if (!data.title) {
        return "Informe o título da tarefa recorrente.";
    }

    if (
        data.title.length < 3 ||
        data.title.length > 100
    ) {
        return "O título deve ter entre 3 e 100 caracteres.";
    }

    if (
        ![
            "DAILY",
            "WEEKLY",
            "BIWEEKLY",
            "MONTHLY",
            "YEARLY"
        ].includes(data.frequency)
    ) {
        return "Selecione uma frequência válida.";
    }

    if (
        !Number.isInteger(data.weightId) ||
        data.weightId < 1 ||
        data.weightId > 3
    ) {
        return "Selecione uma dificuldade válida.";
    }

    if (
        data.frequency === "DAILY" &&
        (
            !Number.isInteger(
                data.intervalValue
            ) ||
            data.intervalValue < 1 ||
            data.intervalValue > 365
        )
    ) {
        return "O intervalo diário deve estar entre 1 e 365 dias.";
    }

    if (
        (
            data.frequency === "WEEKLY" ||
            data.frequency === "BIWEEKLY"
        ) &&
        (
            !Array.isArray(
                data.daysOfWeek
            ) ||
            data.daysOfWeek.length === 0
        )
    ) {
        return "Selecione pelo menos um dia da semana.";
    }

    if (
        data.frequency === "MONTHLY" &&
        (
            !Number.isInteger(
                data.dayOfMonth
            ) ||
            data.dayOfMonth < 1 ||
            data.dayOfMonth > 31
        )
    ) {
        return "O dia do mês deve estar entre 1 e 31.";
    }

    if (
        data.frequency === "YEARLY" &&
        (
            !Number.isInteger(
                data.dayOfMonth
            ) ||
            data.dayOfMonth < 1 ||
            data.dayOfMonth > 31
        )
    ) {
        return "O dia do ano deve estar entre 1 e 31.";
    }

    if (
        data.frequency === "YEARLY" &&
        (
            !Number.isInteger(
                data.monthOfYear
            ) ||
            data.monthOfYear < 1 ||
            data.monthOfYear > 12
        )
    ) {
        return "Selecione um mês válido.";
    }

    if (!data.scheduledTime) {
        return "Informe o horário limite.";
    }

    if (!data.startDate) {
        return "Informe a data de início.";
    }

    return null;

}


export function showRecurrentTaskFormError(
    elements,
    message
) {

    elements.error.textContent =
        message ||
        "Não foi possível salvar a tarefa recorrente.";

    elements.error.classList.remove(
        "hidden"
    );

}


export function setRecurrentTaskFormSubmitting(
    elements,
    isSubmitting
) {

    elements.submitButton.disabled =
        isSubmitting;

    elements.closeButton.disabled =
        isSubmitting;

    elements.cancelButton.disabled =
        isSubmitting;

    elements.submitButton.innerHTML =
        isSubmitting
            ? `
                <div
                    class="
                        h-4
                        w-4
                        animate-spin
                        rounded-full
                        border-2
                        border-white/20
                        border-t-white
                    "
                ></div>

                <span>Salvando...</span>
            `
            : "<span>Salvar recorrência</span>";

}


/**
 * ============================================================
 * EVENTOS
 * ============================================================
 */

export function bindRecurrentTaskActions(
    elements,
    handlers = {}
) {

    elements.list.addEventListener(
        "click",
        (event) => {

            const actionButton =
                event.target.closest(
                    "[data-action][data-recurrent-task-id]"
                );

            if (!actionButton) {
                return;
            }

            const recurrentTaskId =
                Number(
                    actionButton.dataset
                        .recurrentTaskId
                );

            if (
                !Number.isInteger(
                    recurrentTaskId
                ) ||
                recurrentTaskId <= 0
            ) {
                return;
            }

            const action =
                actionButton.dataset.action;

            const callbacks = {
                "edit-recurrent-task":
                    handlers.onEdit,

                "toggle-recurrent-task":
                    handlers.onToggle,

                "delete-recurrent-task":
                    handlers.onDelete
            };

            const callback =
                callbacks[action];

            if (
                typeof callback !== "function"
            ) {
                return;
            }

            if (
                action ===
                "toggle-recurrent-task"
            ) {

                callback(
                    recurrentTaskId,
                    actionButton.dataset
                        .nextActive === "true",
                    actionButton
                );

                return;

            }

            callback(
                recurrentTaskId,
                actionButton
            );

        }
    );

}


export function bindRecurrentTaskModal(
    elements,
    handlers = {}
) {

    elements.closeButton.addEventListener(
        "click",
        () => {

            closeRecurrentTaskModal(
                elements
            );

        }
    );

    elements.cancelButton.addEventListener(
        "click",
        () => {

            closeRecurrentTaskModal(
                elements
            );

        }
    );

    elements.modal.addEventListener(
        "click",
        (event) => {

            if (
                event.target ===
                elements.modal
            ) {

                closeRecurrentTaskModal(
                    elements
                );

            }

        }
    );

    elements.frequency.addEventListener(
        "change",
        () => {

            updateRecurrentTaskFrequencyFields(
                elements
            );

        }
    );

    elements.form.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const formData =
                getRecurrentTaskFormData(
                    elements
                );

            const validationError =
                validateRecurrentTaskFormData(
                    formData
                );

            if (validationError) {

                showRecurrentTaskFormError(
                    elements,
                    validationError
                );

                return;

            }

            if (
                typeof handlers.onSubmit ===
                "function"
            ) {

                await handlers.onSubmit(
                    formData
                );

            }

        }
    );

}