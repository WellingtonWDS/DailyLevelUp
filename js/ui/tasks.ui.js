/**
 * ============================================================
 * Daily Level Up
 * Tasks UI
 * ============================================================
 */

/**
 * Cores visuais por peso da tarefa.
 */

import{
    icon
} from "../ui/icons.ui.js"

const WEIGHT_STYLES = {
    SIMPLE: {
        bar: "bg-green-500",
        badge: "bg-green-500/10 text-green-400 border-green-500/20",
        label: "Simples"
    },

    MODERATE: {
        bar: "bg-orange-500",
        badge: "bg-orange-500/10 text-orange-400 border-orange-500/20",
        label: "Moderada"
    },

    COMPLEX: {
        bar: "bg-red-500",
        badge: "bg-red-500/10 text-red-400 border-red-500/20",
        label: "Complexa"
    }
};

/**
 * Estilos visuais por status.
 */
const STATUS_STYLES = {
    PENDING: {
        badge: "bg-orange-500/10 text-orange-400 border-orange-500/20",
        label: "Pendente"
    },

    COMPLETED: {
        badge: "bg-green-500/10 text-green-400 border-green-500/20",
        label: "Concluída"
    },

    FAILED: {
        badge: "bg-red-500/10 text-red-400 border-red-500/20",
        label: "Falhada"
    }
};

/**
 * Retorna um elemento pelo ID.
 */
function getElement(id) {
    return document.getElementById(id);
}

/**
 * Escapa HTML para evitar injeção de conteúdo.
 */
function escapeHtml(value) {

    const text = String(value ?? "");

    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}

/**
 * Formata números no padrão brasileiro.
 */
function formatNumber(value) {

    return new Intl.NumberFormat("pt-BR").format(
        Number(value || 0)
    );

}

/**
 * Formata data e hora.
 */
function formatDateTime(value) {

    if (!value) {
        return "Sem prazo";
    }

    const date = new Date(value);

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

/**
 * Retorna a configuração visual do peso.
 */
function getWeightStyle(weightName) {

    return (
        WEIGHT_STYLES[weightName] ||
        {
            bar: "bg-gray-500",
            badge:
                "bg-gray-500/10 text-gray-400 border-gray-500/20",
            label: weightName || "Sem peso"
        }
    );

}

/**
 * Retorna a configuração visual do status.
 */
function getStatusStyle(status) {

    return (
        STATUS_STYLES[status] ||
        {
            badge:
                "bg-gray-500/10 text-gray-400 border-gray-500/20",
            label: status || "Desconhecido"
        }
    );

}

/**
 * Obtém os elementos principais da tela de tarefas.
 */
export function getTasksElements() {

    const elements = {
        loading: getElement("tasks-loading"),
        error: getElement("tasks-error"),
        errorMessage: getElement("tasks-error-message"),
        retryButton: getElement("tasks-retry-btn"),

        content: getElement("tasks-content"),
        list: getElement("tasks-list"),
        empty: getElement("tasks-empty"),

        filterStatus: getElement("tasks-status-filter"),
        pendingCount: getElement("tasks-pending-count"),
        completedCount: getElement("tasks-completed-count"),
        overdueCount: getElement("tasks-overdue-count"),

        newTaskButtons: [
            getElement("new-task-btn"),
            getElement("new-task-btn-mobile")
        ].filter(Boolean),

        emptyIcon: getElement("tasks-empty-icon"),
        emptyTitle: getElement("tasks-empty-title"),
        emptyDescription: getElement("tasks-empty-description")
    };

    const required = [
        "loading",
        "error",
        "errorMessage",
        "content",
        "list",
        "empty"
    ];

    const missing = required.filter(
        (key) => !elements[key]
    );

    if (missing.length > 0) {
        throw new Error(
            `Elementos obrigatórios de tarefas não encontrados: ${missing.join(", ")}`
        );
    }

    return elements;

}

/**
 * Exibe o estado de carregamento.
 */
export function showTasksLoading(elements) {

    elements.loading.classList.remove("hidden");
    elements.error.classList.add("hidden");
    elements.content.classList.add("hidden");

}

/**
 * Exibe uma mensagem de erro.
 */
export function showTasksError(
    elements,
    message = "Não foi possível carregar as tarefas."
) {

    elements.loading.classList.add("hidden");
    elements.content.classList.add("hidden");

    elements.errorMessage.textContent = message;
    elements.error.classList.remove("hidden");

}

/**
 * Exibe o conteúdo normal.
 */
export function showTasksContent(elements) {

    elements.loading.classList.add("hidden");
    elements.error.classList.add("hidden");
    elements.content.classList.remove("hidden");

}

/**
 * Exibe ou oculta a mensagem de lista vazia.
 */
export function setTasksEmptyState(elements, isEmpty) {

    elements.empty.classList.toggle("hidden", !isEmpty);
    elements.list.classList.toggle("hidden", isEmpty);

}

/**
 * Atualiza os indicadores resumidos.
 */
export function updateTasksSummary(elements, tasks) {

    const pending = tasks.filter(
        (task) => task.status === "PENDING"
    ).length;

    const completed = tasks.filter(
        (task) => task.status === "COMPLETED"
    ).length;

    const overdue = tasks.filter(
        (task) => task.is_overdue === true
    ).length;

    if (elements.pendingCount) {
        elements.pendingCount.textContent =
            formatNumber(pending);
    }

    if (elements.completedCount) {
        elements.completedCount.textContent =
            formatNumber(completed);
    }

    if (elements.overdueCount) {
        elements.overdueCount.textContent =
            formatNumber(overdue);
    }

}

/**
 * Retorna o status selecionado no filtro.
 */
export function getSelectedTaskStatus(elements) {

    return elements.filterStatus?.value || "ALL";

}

/**
 * Filtra as tarefas pelo status selecionado.
 */
export function filterTasksByStatus(
    tasks,
    selectedStatus
) {

    if (!selectedStatus || selectedStatus === "ALL") {
        return tasks;
    }

    return tasks.filter(
        (task) => task.status === selectedStatus
    );

}

/**
 * Cria o HTML de um card de tarefa.
 */
function createTaskCard(task) {

    const weight = getWeightStyle(task.weight_name);
    const status = getStatusStyle(task.status);

    const title = escapeHtml(task.title);
    const description = escapeHtml(task.description);
    const dueDate = formatDateTime(task.due_date);

    const overdueBadge = task.is_overdue
        ? `
            <span
                class="inline-flex items-center rounded-full
                       border border-red-500/20
                       bg-red-500/10 px-2 py-1
                       text-[11px] font-medium text-red-400"
            >
                Atrasada
            </span>
        `
        : "";

    const recurrentBadge = task.is_recurrent
        ? `
            <span
                class="inline-flex items-center rounded-full
                       border border-blue-500/20
                       bg-blue-500/10 px-2 py-1
                       text-[11px] font-medium text-blue-400"
            >
                Recorrente
            </span>
        `
        : "";

    const actions =
        task.status === "PENDING"
            ? `
                <div class="flex flex-wrap gap-2 pt-2">

                    <button
                        type="button"
                        data-action="complete-task"
                        data-task-id="${task.task_id}"
                        class="flex-1 min-w-[110px]
                               rounded-lg bg-green-500/10
                               px-3 py-2 text-xs font-medium
                               text-green-400 transition
                               hover:bg-green-500/20"
                    >
                        Concluir
                    </button>

                    <button
                        type="button"
                        data-action="edit-task"
                        data-task-id="${task.task_id}"
                        class="rounded-lg bg-[#2A2A2A]
                               px-3 py-2 text-xs font-medium
                               text-gray-300 transition
                               hover:bg-[#343434]"
                    >
                        Editar
                    </button>

                    <button
                        type="button"
                        data-action="delete-task"
                        data-task-id="${task.task_id}"
                        class="rounded-lg bg-red-500/10
                               px-3 py-2 text-xs font-medium
                               text-red-400 transition
                               hover:bg-red-500/20"
                    >
                        Excluir
                    </button>

                </div>
            `
            : "";

    return `
        <article
            class="relative overflow-hidden rounded-xl
                   border border-[#2A2A2A]
                   bg-[#1E1E1E] p-4"
            data-task-card="${task.task_id}"
        >

            <div
                class="absolute left-0 top-0 h-full w-1
                       ${weight.bar}"
                aria-hidden="true"
            ></div>

            <div class="pl-2">

                <div
                    class="flex items-start
                           justify-between gap-3"
                >

                    <div class="min-w-0 flex-1">

                        <h3
                            class="text-sm font-semibold
                                   text-white"
                        >
                            ${title}
                        </h3>

                        ${
                            description
                                ? `
                                    <p
                                        class="mt-1 text-xs
                                               leading-relaxed
                                               text-gray-500"
                                    >
                                        ${description}
                                    </p>
                                `
                                : ""
                        }

                    </div>

                    <span
                        class="inline-flex flex-shrink-0
                               items-center rounded-full
                               border px-2 py-1 text-[11px]
                               font-medium ${status.badge}"
                    >
                        ${status.label}
                    </span>

                </div>

                <div
                    class="mt-3 flex flex-wrap
                           items-center gap-2"
                >

                    <span
                        class="inline-flex items-center
                               rounded-full border px-2 py-1
                               text-[11px] font-medium
                               ${weight.badge}"
                    >
                        ${weight.label}
                    </span>

                    ${overdueBadge}
                    ${recurrentBadge}

                </div>

                <div
                    class="mt-4 grid grid-cols-2
                           gap-2 sm:grid-cols-4"
                >

                    <div
                        class="rounded-lg bg-black/15
                               px-3 py-2"
                    >
                        <p class="text-[10px] text-gray-500">
                            Prazo
                        </p>

                        <p
                            class="mt-1 text-xs
                                   font-medium text-gray-300"
                        >
                            ${dueDate}
                        </p>
                    </div>

                    <div
                        class="rounded-lg bg-black/15
                               px-3 py-2"
                    >
                        <p class="text-[10px] text-gray-500">
                            XP
                        </p>

                        <p
                            class="mt-1 text-xs
                                   font-semibold text-purple-400"
                        >
                            +${formatNumber(task.xp_reward)}
                        </p>
                    </div>

                    <div
                        class="rounded-lg bg-black/15
                               px-3 py-2"
                    >
                        <p class="text-[10px] text-gray-500">
                            Pontos
                        </p>

                        <p
                            class="mt-1 text-xs
                                   font-semibold text-yellow-400"
                        >
                            +${formatNumber(task.points_reward)}
                        </p>
                    </div>

                    <div
                        class="rounded-lg bg-black/15
                               px-3 py-2"
                    >
                        <p class="text-[10px] text-gray-500">
                            Penalidade
                        </p>

                        <p
                            class="mt-1 text-xs
                                   font-semibold text-red-400"
                        >
                            -${formatNumber(task.penalty_value)}
                        </p>
                    </div>

                </div>

                ${actions}

            </div>

        </article>
    `;

}

/**
 * ============================================================
 * ESTADO VAZIO DAS TAREFAS
 * ============================================================
 */

const EMPTY_STATE_ICONS = {

    noTasks: `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-7 w-7"
        >
            <path d="M9 11l3 3L22 4"></path>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
        </svg>
    `,

    pending: `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-7 w-7"
        >
            <circle cx="12" cy="12" r="9"></circle>
            <path d="M8 12l2.5 2.5L16 9"></path>
        </svg>
    `,

    completed: `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-7 w-7"
        >
            <path d="M9 3h6"></path>
            <path d="M10 7h4"></path>
            <rect
                x="5"
                y="5"
                width="14"
                height="16"
                rx="2"
            ></rect>
            <path d="M9 13h6"></path>
            <path d="M9 17h4"></path>
        </svg>
    `,

    failed: `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-7 w-7"
        >
            <path d="M12 3l9 16H3L12 3z"></path>
            <path d="M12 9v4"></path>
            <path d="M12 17h.01"></path>
        </svg>
    `,

    filtered: `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-7 w-7"
        >
            <path d="M4 5h16"></path>
            <path d="M7 12h10"></path>
            <path d="M10 19h4"></path>
        </svg>
    `

};


function updateTasksEmptyMessage(
    elements,
    allTasks
) {

    const hasAnyTasks =
        Array.isArray(allTasks) &&
        allTasks.length > 0;

    const selectedStatus =
        getSelectedTaskStatus(
            elements
        );

    let icon =
        EMPTY_STATE_ICONS.filtered;

    let title =
        "Nenhuma tarefa encontrada";

    let description =
        "Tente selecionar outro filtro.";

    /*
     * O usuário ainda não cadastrou nenhuma tarefa.
     */
    if (!hasAnyTasks) {

        icon =
            EMPTY_STATE_ICONS.noTasks;

        title =
            "Nenhuma tarefa cadastrada";

        description =
            "Crie sua primeira tarefa para começar sua jornada.";

    /*
     * Existem tarefas, mas nenhuma está pendente.
     */
    } else if (
        selectedStatus === "PENDING"
    ) {

        icon =
            EMPTY_STATE_ICONS.pending;

        title =
            "Nenhuma tarefa pendente";

        description =
            "Você concluiu tudo o que estava pendente. Quer adicionar uma nova tarefa?";

    /*
     * Existem tarefas, mas nenhuma foi concluída.
     */
    } else if (
        selectedStatus === "COMPLETED"
    ) {

        icon =
            EMPTY_STATE_ICONS.completed;

        title =
            "Nenhuma tarefa concluída";

        description =
            "As tarefas concluídas aparecerão aqui.";

    /*
     * Existem tarefas, mas nenhuma falhou.
     */
    } else if (
        selectedStatus === "FAILED"
    ) {

        icon =
            EMPTY_STATE_ICONS.failed;

        title =
            "Nenhuma tarefa falhada";

        description =
            "Nenhuma tarefa foi registrada como falhada.";

    /*
     * Filtro “Todas”, mas sem resultado.
     * É um cenário defensivo.
     */
    } else if (
        selectedStatus === "ALL"
    ) {

        icon =
            EMPTY_STATE_ICONS.noTasks;

        title =
            "Nenhuma tarefa encontrada";

        description =
            "Não existem tarefas disponíveis para exibição.";

    }

    if (elements.emptyIcon) {
        elements.emptyIcon.innerHTML =
            icon;
    }

    if (elements.emptyTitle) {
        elements.emptyTitle.textContent =
            title;
    }

    if (elements.emptyDescription) {
        elements.emptyDescription.textContent =
            description;
    }

}

/**
 * Renderiza a lista completa de tarefas.
 */
export function renderTasks(
    elements,
    tasks,
    allTasks = tasks
) {

    showTasksContent(
        elements
    );

    /*
     * Os indicadores devem considerar todas as tarefas,
     * não somente o resultado do filtro.
     */
    updateTasksSummary(
        elements,
        allTasks
    );

    const filteredTasks =
        Array.isArray(tasks)
            ? tasks
            : [];

    const completeTaskList =
        Array.isArray(allTasks)
            ? allTasks
            : [];

    if (filteredTasks.length === 0) {

        elements.list.innerHTML = "";

        updateTasksEmptyMessage(
            elements,
            completeTaskList
        );

        setTasksEmptyState(
            elements,
            true
        );

        return;

    }

    setTasksEmptyState(
        elements,
        false
    );

    elements.list.innerHTML =
        filteredTasks
            .map(createTaskCard)
            .join("");

}

/**
 * Vincula os eventos dos botões internos dos cards.
 *
 * handlers pode conter:
 * {
 *   onComplete(taskId),
 *   onEdit(taskId),
 *   onDelete(taskId)
 * }
 */
export function bindTaskCardActions(
    elements,
    handlers = {}
) {

    elements.list.addEventListener(
        "click",
        (event) => {

            const button = event.target.closest(
                "[data-action][data-task-id]"
            );

            if (!button) {
                return;
            }

            const taskId = Number(
                button.dataset.taskId
            );

            if (!Number.isInteger(taskId)) {
                return;
            }

            const action = button.dataset.action;

            if (
                action === "complete-task" &&
                typeof handlers.onComplete === "function"
            ) {
                handlers.onComplete(taskId);
                return;
            }

            if (
                action === "edit-task" &&
                typeof handlers.onEdit === "function"
            ) {
                handlers.onEdit(taskId);
                return;
            }

            if (
                action === "delete-task" &&
                typeof handlers.onDelete === "function"
            ) {
                handlers.onDelete(taskId);
            }

        }
    );

}

/**
 * Vincula o filtro de status.
 */
export function bindTaskStatusFilter(
    elements,
    callback
) {

    if (
        !elements.filterStatus ||
        typeof callback !== "function"
    ) {
        return;
    }

    elements.filterStatus.addEventListener(
        "change",
        () => {
            callback(
                elements.filterStatus.value
            );
        }
    );

}

/**
 * Vincula o botão de tentar novamente.
 */
export function bindTasksRetry(
    elements,
    callback
) {

    if (
        !elements.retryButton ||
        typeof callback !== "function"
    ) {
        return;
    }

    elements.retryButton.addEventListener(
        "click",
        callback
    );

}

/**
 * Vincula o botão de nova tarefa.
 */
export function bindNewTaskButton(
    elements,
    callback
) {

    if (
        !Array.isArray(elements.newTaskButtons) ||
        typeof callback !== "function"
    ) {
        return;
    }

    elements.newTaskButtons.forEach(
        (button) => {

            button.addEventListener(
                "click",
                callback
            );

        }
    );

}

/**
 * ============================================================
 * MODAL DE NOVA TAREFA
 * ============================================================
 */

/**
 * Retorna o HTML do modal de criação de tarefa.
 *
 * Esse template será inserido dentro da rota de Tarefas.
 */
export function getNewTaskModalTemplate() {

    return `
        <div
            id="new-task-modal"
            class="hidden fixed inset-0 z-50
                   bg-black/70 px-4
                   items-end sm:items-center
                   justify-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-task-modal-title"
        >

            <div
                id="new-task-modal-panel"
                class="w-full max-w-lg
                       rounded-t-2xl sm:rounded-2xl
                       border border-[#2A2A2A]
                       bg-[#1E1E1E]
                       p-5 sm:p-6
                       shadow-2xl"
            >

                <!-- Cabeçalho -->
                <div
                    class="mb-5 flex
                           items-start justify-between gap-4"
                >

                    <div>

                        <h2
                            id="new-task-modal-title"
                            class="text-lg font-semibold"
                        >
                            Nova tarefa
                        </h2>

                        <p class="mt-1 text-xs text-gray-500">
                            Defina o desafio e a recompensa pelo esforço.
                        </p>

                    </div>

                    <button
                        type="button"
                        id="new-task-modal-close"
                        class="flex h-9 w-9
                               items-center justify-center
                               rounded-full bg-[#2A2A2A]
                               text-gray-400 transition
                               hover:bg-[#363636]
                               hover:text-white"
                        aria-label="Fechar modal"
                    >
                        ${icon(
                            "close",
                            "h-4 w-4"
                        )}
                    </button>

                </div>

                <!-- Erro do formulário -->
                <div
                    id="new-task-form-error"
                    class="hidden mb-4
                           rounded-lg border border-red-500/30
                           bg-red-500/10
                           px-3 py-2
                           text-sm text-red-400"
                    role="alert"
                ></div>

                <!-- Formulário -->
                <form
                    id="new-task-form"
                    class="space-y-4"
                    novalidate
                >
                    <input
                        type="hidden"
                        id="new-task-id"
                    >

                    <!-- Título -->
                    <div>

                        <label
                            for="new-task-title"
                            class="mb-1 block
                                   text-xs text-gray-400"
                        >
                            Título
                        </label>

                        <input
                            type="text"
                            id="new-task-title"
                            required
                            minlength="3"
                            maxlength="100"
                            placeholder="Ex.: Finalizar relatório mensal"
                            autocomplete="off"
                            class="w-full rounded-lg
                                   border border-[#3A3A3A]
                                   bg-[#2A2A2A]
                                   px-3 py-2.5
                                   text-sm text-white
                                   placeholder:text-gray-600
                                   focus:border-purple-500
                                   focus:outline-none"
                        >

                        <div
                            class="mt-1 flex
                                   justify-between gap-3"
                        >
                            <p class="text-[11px] text-gray-600">
                                Entre 3 e 100 caracteres.
                            </p>

                            <p
                                id="new-task-title-counter"
                                class="text-[11px] text-gray-600"
                            >
                                0/100
                            </p>
                        </div>

                    </div>

                    <!-- Descrição -->
                    <div>

                        <label
                            for="new-task-description"
                            class="mb-1 block
                                   text-xs text-gray-400"
                        >
                            Descrição
                            <span class="text-gray-600">
                                (opcional)
                            </span>
                        </label>

                        <textarea
                            id="new-task-description"
                            rows="3"
                            placeholder="Adicione detalhes importantes..."
                            class="w-full resize-none
                                   rounded-lg
                                   border border-[#3A3A3A]
                                   bg-[#2A2A2A]
                                   px-3 py-2.5
                                   text-sm text-white
                                   placeholder:text-gray-600
                                   focus:border-purple-500
                                   focus:outline-none"
                        ></textarea>

                    </div>

                    <!-- Peso -->
                    <fieldset>

                        <legend
                            class="mb-2 block
                                   text-xs text-gray-400"
                        >
                            Dificuldade
                        </legend>

                        <div
                            class="grid grid-cols-1
                                   gap-2 sm:grid-cols-3"
                        >

                            <label
                                class="cursor-pointer
                                       rounded-xl
                                       border border-[#3A3A3A]
                                       bg-[#252525]
                                       p-3 transition
                                       has-[:checked]:border-green-500
                                       has-[:checked]:bg-green-500/10"
                            >

                                <input
                                    type="radio"
                                    name="new-task-weight"
                                    value="1"
                                    class="sr-only"
                                >

                                <span
                                    class="block text-sm
                                           font-medium text-green-400"
                                >
                                    Simples
                                </span>

                                <span
                                    class="mt-1 block
                                           text-[11px] text-gray-500"
                                >
                                    +10 XP · +5 pontos
                                </span>

                            </label>

                            <label
                                class="cursor-pointer
                                       rounded-xl
                                       border border-[#3A3A3A]
                                       bg-[#252525]
                                       p-3 transition
                                       has-[:checked]:border-orange-500
                                       has-[:checked]:bg-orange-500/10"
                            >

                                <input
                                    type="radio"
                                    name="new-task-weight"
                                    value="2"
                                    class="sr-only"
                                    checked
                                >

                                <span
                                    class="block text-sm
                                           font-medium text-orange-400"
                                >
                                    Moderada
                                </span>

                                <span
                                    class="mt-1 block
                                           text-[11px] text-gray-500"
                                >
                                    +25 XP · +15 pontos
                                </span>

                            </label>

                            <label
                                class="cursor-pointer
                                       rounded-xl
                                       border border-[#3A3A3A]
                                       bg-[#252525]
                                       p-3 transition
                                       has-[:checked]:border-red-500
                                       has-[:checked]:bg-red-500/10"
                            >

                                <input
                                    type="radio"
                                    name="new-task-weight"
                                    value="3"
                                    class="sr-only"
                                >

                                <span
                                    class="block text-sm
                                           font-medium text-red-400"
                                >
                                    Complexa
                                </span>

                                <span
                                    class="mt-1 block
                                           text-[11px] text-gray-500"
                                >
                                    +50 XP · +30 pontos
                                </span>

                            </label>

                        </div>

                    </fieldset>

                    <!-- Prazo -->
                    <div>

                        <label
                            for="new-task-due-date"
                            class="mb-1 block
                                   text-xs text-gray-400"
                        >
                            Data e hora do prazo
                        </label>

                        <input
                            type="datetime-local"
                            id="new-task-due-date"
                            required
                            class="w-full rounded-lg
                                   border border-[#3A3A3A]
                                   bg-[#2A2A2A]
                                   px-3 py-2.5
                                   text-sm text-white
                                   focus:border-purple-500
                                   focus:outline-none"
                        >

                        <p class="mt-1 text-[11px] text-gray-600">
                            É permitido registrar tarefas com prazos anteriores.
                        </p>

                    </div>

                    <!-- Ações -->
                    <div
                        class="flex flex-col-reverse
                               gap-3 pt-2 sm:flex-row"
                    >

                        <button
                            type="button"
                            id="new-task-cancel-btn"
                            class="flex-1 rounded-lg
                                   bg-[#2A2A2A]
                                   px-4 py-2.5
                                   text-sm font-medium
                                   text-gray-300 transition
                                   hover:bg-[#363636]"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            id="new-task-submit-btn"
                            class="flex flex-1
                                   items-center justify-center gap-2
                                   rounded-lg bg-purple-600
                                   px-4 py-2.5
                                   text-sm font-semibold
                                   text-white transition
                                   hover:bg-purple-700
                                   disabled:cursor-not-allowed
                                   disabled:opacity-60"
                        >
                            <span>Criar tarefa</span>
                        </button>

                    </div>

                </form>

            </div>

        </div>
    `;

}


/**
 * Obtém os elementos do modal de nova tarefa.
 */
export function getNewTaskModalElements() {

    const elements = {
        modal: getElement("new-task-modal"),
        panel: getElement("new-task-modal-panel"),

        closeButton:
            getElement("new-task-modal-close"),

        cancelButton:
            getElement("new-task-cancel-btn"),

        form:
            getElement("new-task-form"),

        error:
            getElement("new-task-form-error"),

        title:
            getElement("new-task-title"),

        titleCounter:
            getElement("new-task-title-counter"),

        description:
            getElement("new-task-description"),

        dueDate:
            getElement("new-task-due-date"),

        submitButton:
            getElement("new-task-submit-btn"),
        taskId:
            getElement("new-task-id"),

        modalTitle:
            getElement("new-task-modal-title")
    };

    const required = [
        "modal",
        "panel",
        "closeButton",
        "cancelButton",
        "form",
        "error",
        "title",
        "description",
        "dueDate",
        "submitButton"
    ];

    const missing = required.filter(
        (key) => !elements[key]
    );

    if (missing.length > 0) {

        throw new Error(
            `Elementos obrigatórios do modal de tarefa não encontrados: ${missing.join(", ")}`
        );

    }

    return elements;

}


/**
 * Define um prazo padrão: uma hora à frente.
 */
function getDefaultDueDate() {

    const date = new Date();

    date.setHours(
        date.getHours() + 1
    );

    /*
     * datetime-local trabalha com horário local e não aceita
     * uma string ISO terminada em Z.
     */
    const timezoneOffset =
        date.getTimezoneOffset() * 60000;

    return new Date(
        date.getTime() - timezoneOffset
    )
        .toISOString()
        .slice(0, 16);

}


/**
 * Limpa os dados do modal.
 */
export function resetNewTaskForm(elements) {

    elements.form.reset();

    /*
     * O reset restaura o radio marcado originalmente,
     * que é a dificuldade MODERATE.
     */
    elements.dueDate.value =
        getDefaultDueDate();

    elements.error.textContent = "";
    elements.error.classList.add("hidden");

    if (elements.titleCounter) {
        elements.titleCounter.textContent = "0/100";
    }

}

function formatDateTimeLocalInput(
    value
) {

    if (!value) {
        return "";
    }

    /*
     * O PostgREST devolve:
     * 2026-07-30T18:30:00
     *
     * O input datetime-local espera:
     * 2026-07-30T18:30
     */
    return String(value)
        .slice(0, 16);

}

/**
 * Abre o modal.
 */
export function openNewTaskModal(
    elements,
    task = null
) {

    resetNewTaskForm(
        elements
    );

    if (task) {

        /*
         * Modo edição.
         */
        elements.taskId.value =
            task.task_id;

        elements.modalTitle.textContent =
            "Editar tarefa";

        elements.title.value =
            task.title || "";

        elements.description.value =
            task.description || "";

        elements.dueDate.value =
            formatDateTimeLocalInput(
                task.due_date
            );

        const weightInput =
            elements.form.querySelector(
                `input[name="new-task-weight"][value="${task.weight_id}"]`
            );

        if (weightInput) {
            weightInput.checked = true;
        }

        if (elements.titleCounter) {

            elements.titleCounter.textContent =
                `${elements.title.value.length}/100`;

        }

        elements.submitButton.innerHTML =
            "<span>Salvar alterações</span>";

    } else {

        /*
         * Modo criação.
         */
        elements.taskId.value = "";

        elements.modalTitle.textContent =
            "Nova tarefa";

        elements.submitButton.innerHTML =
            "<span>Criar tarefa</span>";

    }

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


/**
 * Fecha o modal.
 */
export function closeNewTaskModal(elements) {

    elements.modal.classList.add("hidden");
    elements.modal.classList.remove("flex");

    document.body.classList.remove("overflow-hidden");

    elements.error.textContent = "";
    elements.error.classList.add("hidden");

}


/**
 * Mostra um erro dentro do formulário.
 */
export function showNewTaskFormError(
    elements,
    message
) {

    elements.error.textContent =
        message ||
        "Não foi possível criar a tarefa.";

    elements.error.classList.remove("hidden");

}


/**
 * Limpa o erro do formulário.
 */
export function clearNewTaskFormError(elements) {

    elements.error.textContent = "";
    elements.error.classList.add("hidden");

}


/**
 * Retorna os dados preenchidos no modal.
 */
export function getNewTaskFormData(elements) {

    const selectedWeight =
        elements.form.querySelector(
            'input[name="new-task-weight"]:checked'
        );

    return {
        taskId:
            elements.taskId.value
                ? Number(
                    elements.taskId.value
                )
                : null,

        title:
            elements.title.value.trim(),

        description:
            elements.description.value.trim(),

        weightId:
            selectedWeight
                ? Number(selectedWeight.value)
                : null,

        dueDate:
            elements.dueDate.value
    };

}


/**
 * Valida os dados preenchidos.
 *
 * Retorna uma mensagem de erro ou null.
 */
export function validateNewTaskFormData(data) {

    if (!data.title) {
        return "Informe o título da tarefa.";
    }

    if (data.title.length < 3) {
        return "O título deve ter pelo menos 3 caracteres.";
    }

    if (data.title.length > 100) {
        return "O título deve ter no máximo 100 caracteres.";
    }

    if (![1, 2, 3].includes(data.weightId)) {
        return "Selecione uma dificuldade válida.";
    }

    if (!data.dueDate) {
        return "Informe a data e a hora do prazo.";
    }

    const dueDate = new Date(data.dueDate);

    if (Number.isNaN(dueDate.getTime())) {
        return "A data e a hora informadas são inválidas.";
    }

    return null;

}


/**
 * Controla o estado de carregamento do botão.
 */
export function setNewTaskSubmitting(
    elements,
    isSubmitting
) {

    elements.submitButton.disabled =
        isSubmitting;

    elements.closeButton.disabled =
        isSubmitting;

    elements.cancelButton.disabled =
        isSubmitting;

    const controls =
        elements.form.querySelectorAll(
            "input, textarea"
        );

    controls.forEach((control) => {
        control.disabled = isSubmitting;
    });

    if (isSubmitting) {

        elements.submitButton.innerHTML = `
            <div
                class="h-4 w-4 animate-spin
                       rounded-full
                       border-2 border-white/20
                       border-t-white"
            ></div>

            <span>Criando...</span>
        `;

        return;

    }

    const isEditing =
        Boolean(
            elements.taskId?.value
        );

    elements.submitButton.innerHTML =
        isSubmitting
            ? `
                <div
                    class="h-4 w-4 animate-spin
                        rounded-full
                        border-2 border-white/20
                        border-t-white"
                ></div>

                <span>
                    ${isEditing ? "Salvando..." : "Criando..."}
                </span>
            `
            : `
                <span>
                    ${isEditing ? "Salvar alterações" : "Criar tarefa"}
                </span>
            `;

}


/**
 * Configura os eventos internos do modal.
 *
 * handlers:
 * {
 *   onSubmit(formData)
 * }
 */
export function bindNewTaskModal(
    elements,
    handlers = {}
) {

    elements.closeButton.addEventListener(
        "click",
        () => {
            closeNewTaskModal(elements);
        }
    );

    elements.cancelButton.addEventListener(
        "click",
        () => {
            closeNewTaskModal(elements);
        }
    );

    /*
     * Fecha ao clicar no fundo escuro,
     * mas não ao clicar no painel.
     */
    elements.modal.addEventListener(
        "click",
        (event) => {

            if (event.target === elements.modal) {
                closeNewTaskModal(elements);
            }

        }
    );

    /*
     * Fecha com Escape.
     */
    document.addEventListener(
        "keydown",
        (event) => {

            if (
                event.key === "Escape" &&
                !elements.modal.classList.contains("hidden")
            ) {
                closeNewTaskModal(elements);
            }

        }
    );

    /*
     * Contador de caracteres.
     */
    elements.title.addEventListener(
        "input",
        () => {

            if (elements.titleCounter) {

                elements.titleCounter.textContent =
                    `${elements.title.value.length}/100`;

            }

            clearNewTaskFormError(elements);

        }
    );

    elements.form.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            clearNewTaskFormError(elements);

            const formData =
                getNewTaskFormData(elements);

            const validationError =
                validateNewTaskFormData(formData);

            if (validationError) {

                showNewTaskFormError(
                    elements,
                    validationError
                );

                return;

            }

            if (
                typeof handlers.onSubmit === "function"
            ) {
                await handlers.onSubmit(formData);
            }

        }
    );

}