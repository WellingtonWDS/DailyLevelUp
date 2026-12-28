/**
 * ============================================================
 * Daily Level Up
 * Controlador da página de Tarefas
 * ============================================================
 */

import { CONFIG } from "../config.js";

import {
    requireAuth
} from "../auth.js";

import {
    getTasks,
    createTask,
    updateTask,
    completeTask,
    deleteTask
} from "../services/tasks.service.js";

import {
    getTasksElements,
    showTasksLoading,
    showTasksError,
    renderTasks,
    filterTasksByStatus,
    getSelectedTaskStatus,
    bindTaskCardActions,
    bindTaskStatusFilter,
    bindTasksRetry,
    bindNewTaskButton,
    getNewTaskModalTemplate,
    getNewTaskModalElements,
    openNewTaskModal,
    closeNewTaskModal,
    showNewTaskFormError,
    setNewTaskSubmitting,
    bindNewTaskModal,
} from "../ui/tasks.ui.js";

import {
    confirmAction
} from "../ui/confirm.ui.js";

import {
    showSuccessToast,
    showErrorToast,
    showWarningToast,
    showInfoToast,
    showLevelUpToast,
    showAchievementUnlockedToast,
    showStreakToast
} from "../ui/toast.ui.js";

import {
    showFab
} from "../ui/fab.ui.js";

import { getAttribute } from "../character/attributes.js";
import { refreshCharacter } from "../character/character.controller.js";

import {
    initRecurrentTasksPage,
    openNewRecurrentTaskModal
} from "./recurrent-tasks.js";

import {
    openActionSheet
} from "../ui/action-sheet.ui.js";

import {
    icon
} from "../ui/icons.ui.js"

/**
 * Cache local das tarefas carregadas.
 *
 * Evita fazer nova requisição toda vez que o usuário
 * muda apenas o filtro visual.
 */
let tasksCache = [];

/**
 * Evita configurar os mesmos eventos mais de uma vez.
 */
//let eventsBound = false;

let newTaskModalElements = null;

/**
 * Renderiza as tarefas de acordo com o filtro atual.
 */
function renderFilteredTasks(elements) {

    const selectedStatus =
        getSelectedTaskStatus(
            elements
        );

    const filteredTasks =
        filterTasksByStatus(
            tasksCache,
            selectedStatus
        );

    renderTasks(
        elements,
        filteredTasks,
        tasksCache
    );

}

/**
 * "+55 XP em 💪 Vigor (foco +10%)". Vazio se o banco ainda não devolve o atributo.
 */
function attributeGainText(completion) {

    if (!completion.attribute) {
        return "";
    }

    const attribute = getAttribute(completion.attribute);
    const focus = completion.focus_bonus ? " (foco +10%)" : "";

    return ` +${completion.attribute_xp_awarded} XP em ${attribute.emoji} ${attribute.label}${focus}.`;

}

/**
 * Carrega as tarefas pela API.
 */
async function loadTasks(elements) {

    showTasksLoading(elements);

    try {

        const response = await getTasks();

        if (!response.success) {

            showTasksError(
                elements,
                response.data?.message ||
                "Não foi possível carregar suas tarefas."
            );

            return;

        }

        tasksCache = response.data;
        

        renderFilteredTasks(elements);

    } catch (error) {

        console.error(
            "Erro inesperado ao carregar tarefas:",
            error
        );

        showTasksError(
            elements,
            "Ocorreu um erro inesperado ao carregar as tarefas."
        );

    }

}

/**
 * Localiza uma tarefa no cache pelo ID.
 */
function findTaskById(taskId) {

    return tasksCache.find(
        (task) => task.task_id === taskId
    ) || null;

}

async function handleCompleteTask(taskId) {

    const task = findTaskById(taskId);

    if (!task) {

        showErrorToast(
            "A tarefa não foi encontrada."
        );

        return;

    }

    const confirmed =
        await confirmAction({
            title: "Concluir tarefa",
            message:
                `Deseja concluir a tarefa "${task.title}"?`,
            confirmText: "Concluir",
            cancelText: "Cancelar",
            icon: "check",
            variant: "success"
        });

    if (!confirmed) {
        return;
    }

    try {

        const response =
            await completeTask(taskId);

        if (!response.success) {

            showErrorToast(
                response.data?.message ||
                "Não foi possível concluir a tarefa."
            );

            return;

        }

        const completion =
            response.data;

        tasksCache =
            tasksCache.map((cachedTask) => {

                if (
                    cachedTask.task_id !== taskId
                ) {
                    return cachedTask;
                }

                return {
                    ...cachedTask,
                    status: "COMPLETED",
                    completed_at:
                        completion.completed_at,
                    is_overdue: false
                };

            });

        const elements =
            getTasksElements();

        renderFilteredTasks(elements);

        showSuccessToast(
            `Você recebeu ` +
            `${completion.xp_awarded} XP e ` +
            `${completion.points_awarded} pontos.` +
            attributeGainText(completion),
            "Tarefa concluída"
        );

        if (completion.leveled_up) {
            refreshCharacter(); // a patente pode ter mudado
        }

        if (completion.attribute_leveled_up) {

            const attribute = getAttribute(completion.attribute);

            showInfoToast(
                `${attribute.emoji} ${attribute.label} chegou ao nível ${completion.attribute_level}.`,
                "Atributo subiu de nível"
            );

        }

        showStreakToast(
            completion.streak
        );

        if (completion.leveled_up) {

            showLevelUpToast(
                completion.current_level
            );

        }

        const unlockedAchievements =
            Array.isArray(
                completion.achievements_unlocked
            )
                ? completion.achievements_unlocked
                : [];

        unlockedAchievements.forEach(
            (achievement, index) => {

                /*
                * Pequeno intervalo para evitar que várias conquistas
                * apareçam exatamente ao mesmo tempo.
                */
                window.setTimeout(
                    () => {
                        showAchievementUnlockedToast(
                            achievement
                        );
                    },
                    index * 700
                );

            }
        );

        if (
            completion.xp_awarded <
            completion.base_xp_reward
        ) {

            showWarningToast(
                "Parte do XP não foi concedida porque você atingiu o limite diário.",
                "Limite diário de XP"
            );

        }

    } catch (error) {

        console.error(
            "Erro inesperado ao concluir tarefa:",
            error
        );

        showErrorToast(
            "Ocorreu um erro inesperado ao concluir a tarefa."
        );

    }

}

/**
 * Ação temporária para editar uma tarefa.
 *
 * O modal e a RPC api.update_task() ainda serão criados.
 */
function handleEditTask(taskId) {

    const task =
        findTaskById(taskId);

    if (!task) {

        showErrorToast(
            "A tarefa não foi encontrada."
        );

        return;

    }

    if (task.is_recurrent === true) {

        showWarningToast(
            "Tarefas geradas por uma recorrência não podem ser editadas individualmente."
        );

        return;

    }

    if (task.status !== "PENDING") {

        showWarningToast(
            "Somente tarefas pendentes podem ser editadas."
        );

        return;

    }

    if (!newTaskModalElements) {

        showErrorToast(
            "O formulário de tarefa não foi inicializado."
        );

        return;

    }

    openNewTaskModal(
        newTaskModalElements,
        task
    );

}

/**
 * Ação temporária para excluir uma tarefa.
 *
 * A RPC api.delete_task() ainda será criada.
 */
async function handleDeleteTask(taskId) {

    const task = findTaskById(taskId);

    if (!task) {

        showErrorToast(
            "A tarefa não foi encontrada."
        );

        return;

    }

    const confirmed =
        await confirmAction({
            title: "Excluir tarefa",
            message:
                `Deseja excluir permanentemente a tarefa "${task.title}"? Esta ação não poderá ser desfeita.`,
            confirmText: "Excluir",
            cancelText: "Cancelar",
            icon: "trash",
            variant: "danger"
        });

    if (!confirmed) {
        return;
    }

    try {

        const response =
            await deleteTask(taskId);

        if (!response.success) {

            showErrorToast(
                response.data?.message ||
                "Não foi possível excluir a tarefa."
            );

            return;

        }

        /*
         * Remove a tarefa do cache local.
         */
        tasksCache = tasksCache.filter(
            (cachedTask) =>
                cachedTask.task_id !== taskId
        );

        const elements =
            getTasksElements();

        renderFilteredTasks(elements);

        showSuccessToast(
            `A tarefa "${response.data.title}" foi excluída.`,
            "Tarefa excluída"
        );

    } catch (error) {

        console.error(
            "Erro inesperado ao excluir tarefa:",
            error
        );

        showErrorToast(
            "Ocorreu um erro inesperado ao excluir a tarefa."
        );

    }

}

/**
 * Ação temporária para abrir o cadastro de nova tarefa.
 *
 * O modal e a RPC api.create_task() ainda serão criados.
 */
function handleNewTask() {

    if (!newTaskModalElements) {

        console.error(
            "O modal de nova tarefa ainda não foi inicializado."
        );

        return;

    }

    openNewTaskModal(
        newTaskModalElements
    );

}


async function handleCreateTask(formData) {

    if (!newTaskModalElements) {

        showErrorToast(
            "O formulário de tarefa não foi inicializado."
        );

        return;

    }

    setNewTaskSubmitting(
        newTaskModalElements,
        true
    );

    try {

        const isEditing =
            Boolean(formData.taskId);

        const response =
            isEditing
                ? await updateTask(
                    formData.taskId,
                    formData
                )
                : await createTask(
                    formData
                );

        if (!response.success) {

            showNewTaskFormError(
                newTaskModalElements,
                response.data?.message ||
                (
                    isEditing
                        ? "Não foi possível atualizar a tarefa."
                        : "Não foi possível criar a tarefa."
                )
            );

            return;

        }

        const savedTask =
            response.data;

        if (isEditing) {

            /*
             * Substitui a tarefa atualizada no cache.
             */
            tasksCache =
                tasksCache.map(
                    (task) =>
                        Number(task.task_id) ===
                        Number(savedTask.task_id)
                            ? savedTask
                            : task
                );

        } else {

            /*
             * Acrescenta a nova tarefa ao cache.
             */
            tasksCache = [
                savedTask,
                ...tasksCache
            ];

        }

        closeNewTaskModal(
            newTaskModalElements
        );

        const elements =
            getTasksElements();

        renderFilteredTasks(
            elements
        );

        showSuccessToast(
            isEditing
                ? `A tarefa "${savedTask.title}" foi atualizada com sucesso.`
                : `A tarefa "${savedTask.title}" foi criada com sucesso.`,
            isEditing
                ? "Tarefa atualizada"
                : "Tarefa criada"
        );

        if (savedTask.is_overdue) {

            showWarningToast(
                isEditing
                    ? "O novo prazo já passou. A tarefa está atrasada."
                    : "O prazo informado já passou. A tarefa foi adicionada como atrasada.",
                "Prazo anterior"
            );

        }

    } catch (error) {

        console.error(
            "Erro inesperado ao salvar tarefa:",
            error
        );

        showNewTaskFormError(
            newTaskModalElements,
            "Ocorreu um erro inesperado ao salvar a tarefa."
        );

        showErrorToast(
            "Não foi possível salvar a tarefa."
        );

    } finally {

        setNewTaskSubmitting(
            newTaskModalElements,
            false
        );

    }

}


/**
 * Configura os eventos da página.
 */
function setupTasksEvents(elements) {

    // if (eventsBound) {
    //     return;
    // }

    bindTaskCardActions(
        elements,
        {
            onComplete: handleCompleteTask,
            onEdit: handleEditTask,
            onDelete: handleDeleteTask
        }
    );

    bindTaskStatusFilter(
        elements,
        () => {
            renderFilteredTasks(elements);
        }
    );

    bindTasksRetry(
        elements,
        () => {
            loadTasks(elements);
        }
    );

    bindNewTaskButton(
        elements,
        handleNewTask
    );

    // eventsBound = true;

}


function getTasksPageTemplate() {

    return `
        <!-- ==================================================
             NAVEGAÇÃO INTERNA
        =================================================== -->

        <div
            class="mb-5 flex border-b border-[#2A2A2A]"
            role="tablist"
            aria-label="Tipos de tarefas"
            data-onboarding-target="tasks-tabs"
        >

            <button
                type="button"
                id="standard-tasks-tab"
                data-tasks-tab="standard"
                class="
                    border-b-2
                    border-purple-500
                    px-4
                    py-3
                    text-sm
                    font-semibold
                    text-purple-400
                    transition
                "
                role="tab"
                aria-selected="true"
                aria-controls="standard-tasks-view"
            >
                Tarefas atuais
            </button>

            <button
                type="button"
                id="recurrent-tasks-tab"
                data-onboarding-target="tasks-recurrent-tab"
                data-tasks-tab="recurrent"
                class="
                    border-b-2
                    border-transparent
                    px-4
                    py-3
                    text-sm
                    font-medium
                    text-gray-500
                    transition
                    hover:text-gray-300
                "
                role="tab"
                aria-selected="false"
                aria-controls="recurrent-tasks-view"
            >
                Recorrentes
            </button>

        </div>


        <!-- ==================================================
             VISUALIZAÇÃO: TAREFAS ATUAIS
        =================================================== -->

        <div id="standard-tasks-view">

            <section id="tasks-loading">

                <div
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
                        Carregando tarefas...
                    </p>
                </div>

            </section>


            <section
                id="tasks-error"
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
                        bg-[#1E1E1E]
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

                    <h2 class="mb-2 text-lg font-semibold">
                        Não foi possível carregar as tarefas
                    </h2>

                    <p
                        id="tasks-error-message"
                        class="mb-5 text-sm text-gray-400"
                    ></p>

                    <button
                        type="button"
                        id="tasks-retry-btn"
                        class="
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
                id="tasks-content"
                class="hidden space-y-5"
            >

                <div class="grid grid-cols-3 gap-3">

                    <article
                        class="
                            rounded-xl
                            border border-[#2A2A2A]
                            bg-[#1E1E1E]
                            p-4
                        "
                    >
                        <p class="text-xs text-gray-400">
                            Pendentes
                        </p>

                        <p
                            id="tasks-pending-count"
                            class="
                                mt-1
                                text-2xl
                                font-bold
                                text-orange-400
                            "
                        >
                            0
                        </p>
                    </article>

                    <article
                        class="
                            rounded-xl
                            border border-[#2A2A2A]
                            bg-[#1E1E1E]
                            p-4
                        "
                    >
                        <p class="text-xs text-gray-400">
                            Concluídas
                        </p>

                        <p
                            id="tasks-completed-count"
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
                            border border-[#2A2A2A]
                            bg-[#1E1E1E]
                            p-4
                        "
                    >
                        <p class="text-xs text-gray-400">
                            Atrasadas
                        </p>

                        <p
                            id="tasks-overdue-count"
                            class="
                                mt-1
                                text-2xl
                                font-bold
                                text-red-400
                            "
                        >
                            0
                        </p>
                    </article>

                </div>


                <div
                    class="
                        flex
                        flex-wrap
                        items-center
                        justify-between
                        gap-3
                    "
                >

                    <select
                        id="tasks-status-filter"
                        class="
                            rounded-lg
                            border border-[#3A3A3A]
                            bg-[#2A2A2A]
                            px-3
                            py-2
                            text-sm
                        "
                    >
                        <option value="ALL">
                            Todas
                        </option>

                        <option value="PENDING" selected>
                            Pendentes
                        </option>

                        <option value="COMPLETED">
                            Concluídas
                        </option>

                        <option value="FAILED">
                            Falhadas
                        </option>
                    </select>

                </div>


                <div
                    id="tasks-list"
                    class="
                        grid
                        grid-cols-1
                        gap-3
                        md:grid-cols-2
                        xl:grid-cols-3
                    "
                ></div>


                <div
                    id="tasks-empty"
                    class="hidden py-16 text-center"
                >

                    <div
                        id="tasks-empty-icon"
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
                    ></div>

                    <h2
                        id="tasks-empty-title"
                        class="font-semibold"
                    >
                        Nenhuma tarefa encontrada
                    </h2>

                    <p
                        id="tasks-empty-description"
                        class="
                            mx-auto
                            mt-1
                            max-w-md
                            text-sm
                            text-gray-500
                        "
                    >
                        Crie uma tarefa para começar sua jornada.
                    </p>

                </div>

            </section>

            ${getNewTaskModalTemplate()}

        </div>


        <!-- ==================================================
             VISUALIZAÇÃO: TAREFAS RECORRENTES
        =================================================== -->

        <div
            id="recurrent-tasks-view"
            class="hidden"
        ></div>
    `;

}




/**
 * ============================================================
 * SUBABAS: TAREFAS / RECORRENTES
 * ============================================================
 */

let activeTasksSubView = "standard";

let recurrentTasksInitialized = false;


function updateTasksTabs(activeView) {

    const standardTab =
        document.getElementById(
            "standard-tasks-tab"
        );

    const recurrentTab =
        document.getElementById(
            "recurrent-tasks-tab"
        );

    const standardView =
        document.getElementById(
            "standard-tasks-view"
        );

    const recurrentView =
        document.getElementById(
            "recurrent-tasks-view"
        );

    if (
        !standardTab ||
        !recurrentTab ||
        !standardView ||
        !recurrentView
    ) {
        return;
    }

    const standardIsActive =
        activeView === "standard";

    standardView.classList.toggle(
        "hidden",
        !standardIsActive
    );

    recurrentView.classList.toggle(
        "hidden",
        standardIsActive
    );


    standardTab.classList.toggle(
        "border-purple-500",
        standardIsActive
    );

    standardTab.classList.toggle(
        "border-transparent",
        !standardIsActive
    );

    standardTab.classList.toggle(
        "text-purple-400",
        standardIsActive
    );

    standardTab.classList.toggle(
        "text-gray-500",
        !standardIsActive
    );

    standardTab.classList.toggle(
        "font-semibold",
        standardIsActive
    );

    standardTab.classList.toggle(
        "font-medium",
        !standardIsActive
    );

    standardTab.setAttribute(
        "aria-selected",
        String(standardIsActive)
    );


    recurrentTab.classList.toggle(
        "border-purple-500",
        !standardIsActive
    );

    recurrentTab.classList.toggle(
        "border-transparent",
        standardIsActive
    );

    recurrentTab.classList.toggle(
        "text-purple-400",
        !standardIsActive
    );

    recurrentTab.classList.toggle(
        "text-gray-500",
        standardIsActive
    );

    recurrentTab.classList.toggle(
        "font-semibold",
        !standardIsActive
    );

    recurrentTab.classList.toggle(
        "font-medium",
        standardIsActive
    );

    recurrentTab.setAttribute(
        "aria-selected",
        String(!standardIsActive)
    );

}


async function openStandardTasksView() {

    activeTasksSubView =
        "standard";

    updateTasksTabs(
        activeTasksSubView
    );

}


async function openRecurrentTasksView() {

    activeTasksSubView =
        "recurrent";

    updateTasksTabs(
        activeTasksSubView
    );

    if (recurrentTasksInitialized) {
        return;
    }

    const recurrentContainer =
        document.getElementById(
            "recurrent-tasks-view"
        );

    if (!recurrentContainer) {
        return;
    }

    recurrentTasksInitialized =
        true;

    try {

        await initRecurrentTasksPage(
            recurrentContainer
        );

    } catch (error) {

        recurrentTasksInitialized =
            false;

        console.error(
            "Não foi possível inicializar as tarefas recorrentes:",
            error
        );

        recurrentContainer.innerHTML = `
            <div
                class="
                    flex
                    min-h-[45vh]
                    items-center
                    justify-center
                "
            >
                <div class="text-center">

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

                    <h2 class="font-semibold">
                        Não foi possível carregar as recorrências
                    </h2>

                    <p class="mt-1 text-sm text-gray-500">
                        Ocorreu um erro ao inicializar esta seção.
                    </p>

                </div>
            </div>
        `;

    }

}


async function openNewRecurrentTaskFlow() {

    await openRecurrentTasksView();

    /*
     * Aguarda a renderização do módulo de recorrências.
     */
    requestAnimationFrame(
        () => {
            openNewRecurrentTaskModal();
        }
    );

}


function setupTasksTabs() {

    document
        .getElementById(
            "standard-tasks-tab"
        )
        ?.addEventListener(
            "click",
            openStandardTasksView
        );

    document
        .getElementById(
            "recurrent-tasks-tab"
        )
        ?.addEventListener(
            "click",
            openRecurrentTasksView
        );

}

/**
 * Inicializa o módulo de tarefas.
 *
 * Pode ser chamado diretamente ao abrir uma página específica
 * ou pelo futuro router da SPA.
 */

export async function initTasksPage(
    container,
    headerAction
) {

    requireAuth();

    /*
     * Toda nova entrada na rota começa pela aba
     * de tarefas atuais.
     */
    activeTasksSubView =
        "standard";

    recurrentTasksInitialized =
        false;

    container.innerHTML =
        getTasksPageTemplate();


    /*
     * ========================================================
     * MODAL DE NOVA TAREFA
     * ========================================================
     */

    try {

        newTaskModalElements =
            getNewTaskModalElements();

        bindNewTaskModal(
            newTaskModalElements,
            {
                onSubmit:
                    handleCreateTask
            }
        );

    } catch (error) {

        console.error(
            "Não foi possível inicializar o modal de nova tarefa:",
            error
        );

    }


    /*
     * ========================================================
     * AÇÕES DO CABEÇALHO — DESKTOP
     * ========================================================
     */

    if (headerAction) {

        headerAction.innerHTML = `
            <div
                class="
                    hidden
                    items-center
                    gap-2
                    md:flex
                "
            >

                <button
                    type="button"
                    id="new-recurrent-task-btn"
                    class="
                        inline-flex
                        items-center
                        gap-2
                        rounded-lg
                        bg-[#2A2A2A]
                        px-4
                        py-2.5
                        text-sm
                        font-medium
                        text-gray-300
                        transition
                        hover:bg-[#363636]
                    "
                >
                    ${icon(
                        "repeat",
                        "h-4 w-4"
                    )}

                    <span>
                        Nova recorrente
                    </span>
                </button>

                <button
                    type="button"
                    id="new-task-btn"
                    class="
                        flex
                        items-center
                        gap-2
                        rounded-lg
                        bg-purple-600
                        px-4
                        py-2.5
                        text-sm
                        font-semibold
                        transition
                        hover:bg-purple-700
                    "
                >
                    + Nova tarefa
                </button>

            </div>
        `;

    }


    /*
     * ========================================================
     * ELEMENTOS E EVENTOS DAS TAREFAS ATUAIS
     * ========================================================
     */

    let elements;

    try {

        elements =
            getTasksElements();

    } catch (error) {

        console.error(
            "Não foi possível inicializar a tela de tarefas:",
            error
        );

        return;

    }

    setupTasksEvents(
        elements
    );

    setupTasksTabs();


    /*
     * Botão desktop: nova recorrência.
     */
    document
        .getElementById(
            "new-recurrent-task-btn"
        )
        ?.addEventListener(
            "click",
            openNewRecurrentTaskFlow
        );


    /*
     * O botão desktop de nova tarefa continua sendo
     * controlado pelo bind já existente.
     *
     * Caso setupTasksEvents() não faça o bind do botão
     * #new-task-btn, mantenha também este listener.
     */
    document
        .getElementById(
            "new-task-btn"
        )
        ?.addEventListener(
            "click",
            () => {

                openStandardTasksView();

                openNewTaskModal(
                    newTaskModalElements
                );

            }
        );


    /*
     * ========================================================
     * FAB — MOBILE
     * ========================================================
     */

    showFab({

        icon:
            "plus",

        color:
            "purple",

        ariaLabel:
            "Ações de tarefas",

        container,

        onClick() {

            openActionSheet({

                title:
                    "Tarefas",

                actions: [

                    {
                        icon:
                            "plus",

                        label:
                            "Nova tarefa",

                        onClick() {

                            openStandardTasksView();

                            openNewTaskModal(
                                newTaskModalElements
                            );

                        }
                    },

                    {
                        icon:
                            "repeat",

                        label:
                            "Nova tarefa recorrente",

                        onClick() {

                            openNewRecurrentTaskFlow();

                        }
                    }

                ]

            });

        }

    });


    /*
     * Estado visual inicial das subabas.
     */
    updateTasksTabs(
        "standard"
    );


    /*
     * Carrega somente as tarefas atuais inicialmente.
     * As recorrentes serão carregadas quando a aba for aberta.
     */
    await loadTasks(
        elements
    );

}

/**
 * Atualiza a lista a partir da API.
 *
 * Esta função será útil depois de criar, editar,
 * concluir ou excluir uma tarefa.
 */
export async function refreshTasks() {

    let elements;

    try {

        elements = getTasksElements();

    } catch (error) {

        console.error(
            "Não foi possível atualizar a tela de tarefas:",
            error
        );

        return;

    }

    await loadTasks(elements);

}

/**
 * Inicialização automática quando este arquivo é usado
 * em uma página HTML própria.
 *
 * Quando adotarmos o router SPA, poderemos remover este trecho
 * e chamar initTasksPage() diretamente pelo roteador.
 */
