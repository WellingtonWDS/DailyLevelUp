/**
 * ============================================================
 * Daily Level Up
 * Recurrent Tasks Page
 * ============================================================
 */

import {
    getRecurrentTasks,
    createRecurrentTask,
    updateRecurrentTask,
    toggleRecurrentTask,
    deleteRecurrentTask
} from "../services/recurrent-tasks.service.js";

import {
    getRecurrentTasksElements,
    showRecurrentTasksLoading,
    showRecurrentTasksError,
    renderRecurrentTasks,
    getSelectedRecurrentTaskFilter,
    filterRecurrentTasks,

    getRecurrentTaskModalTemplate,
    getRecurrentTaskModalElements,
    openRecurrentTaskModal,
    closeRecurrentTaskModal,
    showRecurrentTaskFormError,
    setRecurrentTaskFormSubmitting,

    bindRecurrentTaskActions,
    bindRecurrentTaskModal
} from "../ui/recurrent-tasks.ui.js";

import {
    confirmAction
} from "../ui/confirm.ui.js";

import {
    showSuccessToast,
    showErrorToast,
    showWarningToast
} from "../ui/toast.ui.js";

import {
    icon
} from "../ui/icons.ui.js";


let recurrentTasksCache = [];

let recurrentTaskModalElements = null;

let currentElements = null;


/**
 * ============================================================
 * TEMPLATE
 * ============================================================
 */

export function getRecurrentTasksPageTemplate() {

    return `
        <section
            id="recurrent-tasks-loading"
            class="
                flex
                min-h-[55vh]
                flex-col
                items-center
                justify-center
                gap-4
            "
        >
            <div class="spinner"></div>

            <p class="text-sm text-gray-500">
                Carregando tarefas recorrentes...
            </p>
        </section>


        <section
            id="recurrent-tasks-error"
            class="
                hidden
                min-h-[55vh]
                items-center
                justify-center
            "
        >
            <div
                class="
                    w-full
                    max-w-md
                    rounded-2xl
                    border border-red-500/20
                    bg-game-panel
                    p-6
                    text-center
                "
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

                <h2 class="text-lg font-semibold">
                    Não foi possível carregar as tarefas recorrentes
                </h2>

                <p
                    id="recurrent-tasks-error-message"
                    class="mt-2 text-sm text-gray-400"
                ></p>

                <button
                    type="button"
                    id="recurrent-tasks-retry-btn"
                    class="
                        mt-5
                        rounded-lg
                        bg-purple-600
                        px-5
                        py-2.5
                        text-sm
                        font-semibold
                        transition
                        hover:bg-purple-700
                    "
                >
                    Tentar novamente
                </button>
            </div>
        </section>


        <section
            id="recurrent-tasks-content"
            class="hidden space-y-5"
        >

            <div
                class="
                    grid
                    grid-cols-2
                    gap-3
                    lg:grid-cols-4
                "
            >

                <article
                    class="
                        rounded-xl
                        border border-game-edge
                        bg-game-panel
                        p-4
                    "
                >
                    <p class="text-xs text-gray-400">
                        Recorrências
                    </p>

                    <p
                        id="recurrent-tasks-total-count"
                        class="mt-1 text-2xl font-bold"
                    >
                        0
                    </p>
                </article>


                <article
                    class="
                        rounded-xl
                        border border-game-edge
                        bg-game-panel
                        p-4
                    "
                >
                    <p class="text-xs text-gray-400">
                        Ativas
                    </p>

                    <p
                        id="recurrent-tasks-active-count"
                        class="
                            mt-1
                            text-2xl
                            font-bold
                            text-green-400
                        "
                    >
                        0
                    </p>
                </article>


                <article
                    class="
                        rounded-xl
                        border border-game-edge
                        bg-game-panel
                        p-4
                    "
                >
                    <p class="text-xs text-gray-400">
                        Pausadas
                    </p>

                    <p
                        id="recurrent-tasks-paused-count"
                        class="
                            mt-1
                            text-2xl
                            font-bold
                            text-gray-400
                        "
                    >
                        0
                    </p>
                </article>


                <article
                    class="
                        rounded-xl
                        border border-game-edge
                        bg-game-panel
                        p-4
                    "
                >
                    <p class="text-xs text-gray-400">
                        Tarefas geradas
                    </p>

                    <p
                        id="recurrent-tasks-generated-count"
                        class="
                            mt-1
                            text-2xl
                            font-bold
                            text-purple-400
                        "
                    >
                        0
                    </p>
                </article>

            </div>


            <div
                class="
                    flex
                    flex-col
                    gap-3
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                "
            >

                <div>
                    <h2 class="font-semibold">
                        Suas rotinas
                    </h2>

                    <p class="mt-1 text-xs text-gray-500">
                        As tarefas são geradas automaticamente nos dias configurados.
                    </p>
                </div>

                <select
                    id="recurrent-tasks-filter"
                    class="
                        rounded-lg
                        border border-game-edge2
                        bg-game-raise
                        px-3
                        py-2
                        text-sm
                        text-white
                    "
                >
                    <option value="ALL">
                        Todas
                    </option>

                    <option value="ACTIVE">
                        Ativas
                    </option>

                    <option value="PAUSED">
                        Pausadas
                    </option>

                    <option value="DAILY">
                        Diárias
                    </option>

                    <option value="WEEKLY">
                        Semanais e quinzenais
                    </option>

                    <option value="MONTHLY">
                        Mensais e anuais
                    </option>
                </select>

            </div>


            <div
                id="recurrent-tasks-list"
                class="
                    grid
                    grid-cols-1
                    gap-4
                    xl:grid-cols-2
                "
            ></div>


            <div
                id="recurrent-tasks-empty"
                class="hidden py-16 text-center"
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
                        bg-purple-500/10
                        text-purple-400
                    "
                    aria-hidden="true"
                >
                    ${icon(
                        "repeat",
                        "h-7 w-7"
                    )}
                </div>

                <h2 class="font-semibold">
                    Nenhuma tarefa recorrente encontrada
                </h2>

                <p class="mt-1 text-sm text-gray-500">
                    Crie uma rotina ou altere o filtro selecionado.
                </p>

                <button
                    type="button"
                    id="new-recurrent-task-empty-btn"
                    class="
                        mt-5
                        rounded-lg
                        bg-purple-600
                        px-5
                        py-2.5
                        text-sm
                        font-semibold
                        transition
                        hover:bg-purple-700
                    "
                >
                    Criar tarefa recorrente
                </button>
            </div>

        </section>

        ${getRecurrentTaskModalTemplate()}
    `;

}


/**
 * ============================================================
 * HELPERS
 * ============================================================
 */

function findRecurrentTaskById(
    recurrentTaskId
) {

    return recurrentTasksCache.find(
        (task) =>
            Number(task.recurrent_task_id) ===
            Number(recurrentTaskId)
    ) || null;

}


function renderFilteredRecurrentTasks() {

    if (!currentElements) {
        return;
    }

    const selectedFilter =
        getSelectedRecurrentTaskFilter(
            currentElements
        );

    const filteredTasks =
        filterRecurrentTasks(
            recurrentTasksCache,
            selectedFilter
        );

    renderRecurrentTasks(
        currentElements,
        filteredTasks,
        recurrentTasksCache
    );

}


/**
 * ============================================================
 * CARREGAMENTO
 * ============================================================
 */

async function loadRecurrentTasks() {

    if (!currentElements) {
        return;
    }

    showRecurrentTasksLoading(
        currentElements
    );

    try {

        const response =
            await getRecurrentTasks();

        if (!response.success) {

            showRecurrentTasksError(
                currentElements,
                response.data?.message ||
                "Não foi possível carregar as tarefas recorrentes."
            );

            return;

        }

        recurrentTasksCache =
            response.data;

        renderFilteredRecurrentTasks();

    } catch (error) {

        console.error(
            "Erro ao carregar tarefas recorrentes:",
            error
        );

        showRecurrentTasksError(
            currentElements,
            "Ocorreu um erro inesperado ao carregar as tarefas recorrentes."
        );

    }

}


/**
 * ============================================================
 * CRIAÇÃO E EDIÇÃO
 * ============================================================
 */

async function handleSaveRecurrentTask(
    formData
) {

    setRecurrentTaskFormSubmitting(
        recurrentTaskModalElements,
        true
    );

    try {

        const isEditing =
            Boolean(
                formData.recurrentTaskId
            );

        const response =
            isEditing
                ? await updateRecurrentTask(
                    formData.recurrentTaskId,
                    formData
                )
                : await createRecurrentTask(
                    formData
                );

        if (!response.success) {

            showRecurrentTaskFormError(
                recurrentTaskModalElements,
                response.data?.message ||
                "Não foi possível salvar a tarefa recorrente."
            );

            return;

        }

        if (isEditing) {

            recurrentTasksCache =
                recurrentTasksCache.map(
                    (task) =>
                        Number(
                            task.recurrent_task_id
                        ) ===
                        Number(
                            response.data.recurrent_task_id
                        )
                            ? response.data
                            : task
                );

        } else {

            recurrentTasksCache = [
                response.data,
                ...recurrentTasksCache
            ];

        }

        closeRecurrentTaskModal(
            recurrentTaskModalElements
        );

        renderFilteredRecurrentTasks();

        showSuccessToast(
            isEditing
                ? "A tarefa recorrente foi atualizada."
                : "A tarefa recorrente foi criada.",
            isEditing
                ? "Recorrência atualizada"
                : "Recorrência criada"
        );

    } catch (error) {

        console.error(
            "Erro ao salvar tarefa recorrente:",
            error
        );

        showRecurrentTaskFormError(
            recurrentTaskModalElements,
            "Ocorreu um erro inesperado ao salvar a tarefa recorrente."
        );

    } finally {

        setRecurrentTaskFormSubmitting(
            recurrentTaskModalElements,
            false
        );

    }

}


function handleEditRecurrentTask(
    recurrentTaskId
) {

    const recurrentTask =
        findRecurrentTaskById(
            recurrentTaskId
        );

    if (!recurrentTask) {

        showWarningToast(
            "A tarefa recorrente não foi encontrada."
        );

        return;

    }

    openRecurrentTaskModal(
        recurrentTaskModalElements,
        recurrentTask
    );

}


/**
 * ============================================================
 * PAUSAR E REATIVAR
 * ============================================================
 */

async function handleToggleRecurrentTask(
    recurrentTaskId,
    nextActiveState
) {

    const recurrentTask =
        findRecurrentTaskById(
            recurrentTaskId
        );

    if (!recurrentTask) {

        showErrorToast(
            "A tarefa recorrente não foi encontrada."
        );

        return;

    }

    const actionLabel =
        nextActiveState
            ? "reativar"
            : "pausar";

    const confirmed =
        await confirmAction({
            title:
                nextActiveState
                    ? "Reativar recorrência"
                    : "Pausar recorrência",

            message:
                `Deseja ${actionLabel} "${recurrentTask.title}"?`,

            confirmText:
                nextActiveState
                    ? "Reativar"
                    : "Pausar",

            cancelText:
                "Cancelar",

            icon:
                nextActiveState
                    ? "play"
                    : "pause",

            variant:
                "primary"
        });

    if (!confirmed) {
        return;
    }

    const response =
        await toggleRecurrentTask(
            recurrentTaskId,
            nextActiveState
        );

    if (!response.success) {

        showErrorToast(
            response.data?.message ||
            "Não foi possível alterar o estado da recorrência."
        );

        return;

    }

    recurrentTasksCache =
        recurrentTasksCache.map(
            (task) =>
                Number(
                    task.recurrent_task_id
                ) ===
                Number(
                    response.data.recurrent_task_id
                )
                    ? response.data
                    : task
        );

    renderFilteredRecurrentTasks();

    showSuccessToast(
        nextActiveState
            ? "A recorrência voltou a gerar tarefas."
            : "A recorrência foi pausada.",
        nextActiveState
            ? "Recorrência reativada"
            : "Recorrência pausada"
    );

}


/**
 * ============================================================
 * EXCLUSÃO
 * ============================================================
 */

async function handleDeleteRecurrentTask(
    recurrentTaskId
) {

    const recurrentTask =
        findRecurrentTaskById(
            recurrentTaskId
        );

    if (!recurrentTask) {

        showErrorToast(
            "A tarefa recorrente não foi encontrada."
        );

        return;

    }

    const confirmed =
        await confirmAction({
            title:
                "Excluir tarefa recorrente",

            message:
                `Deseja excluir "${recurrentTask.title}"? As tarefas já geradas serão preservadas.`,

            confirmText:
                "Excluir",

            cancelText:
                "Cancelar",

            icon:
                "trash",

            variant:
                "danger"
        });

    if (!confirmed) {
        return;
    }

    const response =
        await deleteRecurrentTask(
            recurrentTaskId
        );

    if (!response.success) {

        showErrorToast(
            response.data?.message ||
            "Não foi possível excluir a tarefa recorrente."
        );

        return;

    }

    /*
    * Tanto a exclusão física quanto o arquivamento
    * removem a recorrência da listagem visível.
    */
    recurrentTasksCache =
        recurrentTasksCache.filter(
            (task) =>
                Number(
                    task.recurrent_task_id
                ) !==
                Number(recurrentTaskId)
        );

    renderFilteredRecurrentTasks();

    showSuccessToast(
        response.data.deletion_type ===
        "ARCHIVED"
            ? "A recorrência foi arquivada e suas tarefas anteriores foram preservadas."
            : "A tarefa recorrente foi excluída definitivamente.",
        "Recorrência removida"
    );

}


/**
 * ============================================================
 * INICIALIZAÇÃO
 * ============================================================
 */

export async function initRecurrentTasksPage(
    container
) {

    if (!container) {

        throw new Error(
            "O container das tarefas recorrentes não foi informado."
        );

    }

    container.innerHTML =
        getRecurrentTasksPageTemplate();

    currentElements =
        getRecurrentTasksElements();

    recurrentTaskModalElements =
        getRecurrentTaskModalElements();

    bindRecurrentTaskActions(
        currentElements,
        {
            onEdit:
                handleEditRecurrentTask,

            onToggle:
                handleToggleRecurrentTask,

            onDelete:
                handleDeleteRecurrentTask
        }
    );

    bindRecurrentTaskModal(
        recurrentTaskModalElements,
        {
            onSubmit:
                handleSaveRecurrentTask
        }
    );

    currentElements.filter
        ?.addEventListener(
            "change",
            renderFilteredRecurrentTasks
        );

    currentElements.retryButton
        ?.addEventListener(
            "click",
            loadRecurrentTasks
        );

    document
        .getElementById(
            "new-recurrent-task-empty-btn"
        )
        ?.addEventListener(
            "click",
            () => {

                openRecurrentTaskModal(
                    recurrentTaskModalElements
                );

            }
        );

    await loadRecurrentTasks();

}


/**
 * Permite que a página principal de Tarefas
 * abra o modal de recorrência pelo Action Sheet.
 */
export function openNewRecurrentTaskModal() {

    if (!recurrentTaskModalElements) {

        showWarningToast(
            "Abra a seção de tarefas recorrentes antes de criar uma nova rotina."
        );

        return;

    }

    openRecurrentTaskModal(
        recurrentTaskModalElements
    );

}