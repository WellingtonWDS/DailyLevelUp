/**
 * ============================================================
 * Daily Level Up
 * Serviço de tarefas avulsas
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow, invalidIdResponse, rowList, toPositiveId } from "../shared/normalize.js";
import { getTaskAttributes, saveAttribute, withAttributes } from "./character.service.js";

const INVALID_ID = "O identificador da tarefa é inválido.";

function taskPayload(taskData) {
    return {
        p_title: taskData.title,
        p_description: taskData.description || null,
        p_weight_id: Number(taskData.weightId),
        p_due_date: taskData.dueDate
    };
}

export async function getTasks() {
    const [tasks, attributes] = await Promise.all([rpc("tasks"), getTaskAttributes()]);
    return withAttributes(rowList(tasks, "A API retornou um formato inesperado para as tarefas."), attributes, "task_id");
}

const saveTaskAttribute = (response, taskData) => saveAttribute(response, taskData.attribute, "set_task_attribute", "task_id");

export async function createTask(taskData) {
    return saveTaskAttribute(firstRow(await rpc("create_task", taskPayload(taskData)), "A API não retornou a tarefa criada."), taskData);
}

export async function updateTask(taskId, taskData) {
    const id = toPositiveId(taskId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return saveTaskAttribute(firstRow(
        await rpc("update_task", { p_task_id: id, ...taskPayload(taskData) }),
        "A API não retornou a tarefa atualizada."
    ), taskData);
}

export async function completeTask(taskId) {
    const id = toPositiveId(taskId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return firstRow(await rpc("complete_task", { p_task_id: id }), "A API não retornou os dados da conclusão da tarefa.");
}

export async function deleteTask(taskId) {
    const id = toPositiveId(taskId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return firstRow(await rpc("delete_task", { p_task_id: id }), "A API não retornou os dados da tarefa excluída.");
}
