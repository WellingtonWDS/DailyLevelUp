/**
 * ============================================================
 * Daily Level Up
 * Serviço de tarefas recorrentes
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow, invalidIdResponse, rowList, toPositiveId } from "../shared/normalize.js";
import { getRecurrentTaskAttributes, saveAttribute, withAttributes } from "./character.service.js";

const saveRecurrentAttribute = (response, data) =>
    saveAttribute(response, data.attribute, "set_recurrent_task_attribute", "recurrent_task_id");

const INVALID_ID = "O identificador da tarefa recorrente é inválido.";

const optionalNumber = (value) => (value ? Number(value) : null);

/**
 * Converte os dados do formulário nos parâmetros das funções do banco.
 * Dias da semana: 1 (segunda) a 7 (domingo).
 */
export function recurrentTaskPayload(data) {

    const daysOfWeek = Array.isArray(data.daysOfWeek)
        ? data.daysOfWeek.map(Number).filter((day) => Number.isInteger(day) && day >= 1 && day <= 7)
        : [];

    return {
        p_title: String(data.title || "").trim(),
        p_description: String(data.description || "").trim() || null,
        p_frequency: String(data.frequency || "").trim().toUpperCase(),
        p_weight_id: Number(data.weightId),
        p_interval_value: Number(data.intervalValue || 1),
        p_days_of_week: daysOfWeek.length ? daysOfWeek : null,
        p_day_of_month: optionalNumber(data.dayOfMonth),
        p_month_of_year: optionalNumber(data.monthOfYear),
        p_scheduled_time: data.scheduledTime || "23:59:59",
        p_start_date: data.startDate || null
    };

}

export async function getRecurrentTasks() {
    const [tasks, attributes] = await Promise.all([rpc("recurrent_tasks"), getRecurrentTaskAttributes()]);
    return withAttributes(
        rowList(tasks, "A API retornou um formato inesperado para as tarefas recorrentes."),
        attributes,
        "recurrent_task_id"
    );
}

export async function createRecurrentTask(data) {
    return saveRecurrentAttribute(firstRow(
        await rpc("create_recurrent_task", recurrentTaskPayload(data)),
        "A API não retornou a tarefa recorrente criada."
    ), data);
}

export async function updateRecurrentTask(recurrentTaskId, data) {
    const id = toPositiveId(recurrentTaskId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return saveRecurrentAttribute(firstRow(
        await rpc("update_recurrent_task", { p_recurrent_task_id: id, ...recurrentTaskPayload(data) }),
        "A API não retornou a tarefa recorrente atualizada."
    ), data);
}

/**
 * Pausa (false) ou reativa (true) a recorrência.
 */
export async function toggleRecurrentTask(recurrentTaskId, isActive) {
    const id = toPositiveId(recurrentTaskId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    if (typeof isActive !== "boolean") {
        return invalidIdResponse("O estado da tarefa recorrente é inválido.");
    }

    return firstRow(
        await rpc("toggle_recurrent_task", { p_recurrent_task_id: id, p_is_active: isActive }),
        "A API não retornou a tarefa recorrente atualizada."
    );
}

/**
 * Exclui a recorrência sem histórico ou desativa a que já gerou tarefas.
 */
export async function deleteRecurrentTask(recurrentTaskId) {
    const id = toPositiveId(recurrentTaskId);

    if (!id) {
        return invalidIdResponse(INVALID_ID);
    }

    return firstRow(
        await rpc("delete_recurrent_task", { p_recurrent_task_id: id }),
        "A API não retornou os dados da exclusão."
    );
}
