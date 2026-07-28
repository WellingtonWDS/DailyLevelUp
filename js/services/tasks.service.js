/**
 * ============================================================
 * Daily Level Up
 * Tasks Service
 * ============================================================
 */

import * as API from "../api.js";

/**
 * Lista as tarefas do usuário autenticado.
 */
export async function getTasks() {

    const response = await API.api(
        "/rpc/tasks",
        {
            method: "POST",
            body: JSON.stringify({})
        }
    );

    if (!response.success) {
        return response;
    }

    if (!Array.isArray(response.data)) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API retornou um formato inesperado para as tarefas."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data
    };

}

/**
 * Cria uma nova tarefa para o usuário autenticado.
 */
export async function createTask(taskData) {

    const response = await API.api(
        "/rpc/create_task",
        {
            method: "POST",

            body: JSON.stringify({
                p_title: taskData.title,
                p_description:
                    taskData.description || null,
                p_weight_id:
                    Number(taskData.weightId),
                p_due_date:
                    taskData.dueDate
            })
        }
    );

    if (!response.success) {
        return response;
    }

    if (
        !Array.isArray(response.data) ||
        response.data.length === 0
    ) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API não retornou a tarefa criada."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };

}


/**
 * Atualiza uma tarefa avulsa pendente.
 */
export async function updateTask(
    taskId,
    taskData
) {

    const normalizedTaskId =
        Number(taskId);

    if (
        !Number.isInteger(normalizedTaskId) ||
        normalizedTaskId <= 0
    ) {

        return {
            success: false,
            status: 400,
            data: {
                message:
                    "O identificador da tarefa é inválido."
            }
        };

    }

    const response = await API.api(
        "/rpc/update_task",
        {
            method: "POST",

            body: JSON.stringify({
                p_task_id:
                    normalizedTaskId,

                p_title:
                    taskData.title,

                p_description:
                    taskData.description || null,

                p_weight_id:
                    Number(taskData.weightId),

                p_due_date:
                    taskData.dueDate
            })
        }
    );

    if (!response.success) {
        return response;
    }

    if (
        !Array.isArray(response.data) ||
        response.data.length === 0
    ) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API não retornou a tarefa atualizada."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };

}

/**
 * Conclui uma tarefa pendente.
 */
export async function completeTask(taskId) {

    const response = await API.api(
        "/rpc/complete_task",
        {
            method: "POST",
            body: JSON.stringify({
                p_task_id: Number(taskId)
            })
        }
    );

    if (!response.success) {
        return response;
    }

    if (
        !Array.isArray(response.data) ||
        response.data.length === 0
    ) {
        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API não retornou os dados da conclusão da tarefa."
            }
        };
    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };

}

/**
 * Exclui uma tarefa pendente.
 */
export async function deleteTask(taskId) {

    const response = await API.api(
        "/rpc/delete_task",
        {
            method: "POST",
            body: JSON.stringify({
                p_task_id: Number(taskId)
            })
        }
    );

    if (!response.success) {
        return response;
    }

    if (
        !Array.isArray(response.data) ||
        response.data.length === 0
    ) {
        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API não retornou os dados da tarefa excluída."
            }
        };
    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };

}