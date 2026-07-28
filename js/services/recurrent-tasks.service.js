/**
 * ============================================================
 * Daily Level Up
 * Recurrent Tasks Service
 * ============================================================
 */

import * as API from "../api.js";


/**
 * ============================================================
 * HELPERS
 * ============================================================
 */

/**
 * Resposta padrão para identificadores inválidos.
 */
function invalidIdResponse() {

    return {
        success: false,
        status: 400,
        data: {
            message:
                "O identificador da tarefa recorrente é inválido."
        }
    };

}


/**
 * Valida e normaliza o ID da recorrência.
 */
function normalizeRecurrentTaskId(recurrentTaskId) {

    const normalizedId =
        Number(recurrentTaskId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        return null;
    }

    return normalizedId;

}


/**
 * Normaliza RPCs que retornam uma única linha
 * dentro de um array.
 *
 * Exemplo:
 *
 * [
 *   {
 *     recurrent_task_id: 1,
 *     title: "Estudar inglês"
 *   }
 * ]
 */
function normalizeSingleResult(
    response,
    emptyMessage
) {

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
                    emptyMessage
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
 * Normaliza os dados enviados pelos formulários
 * de criação e edição.
 */
function normalizeRecurrentTaskPayload(
    recurrentTaskData
) {

    const frequency =
        String(
            recurrentTaskData.frequency || ""
        )
            .trim()
            .toUpperCase();

    const daysOfWeek =
        Array.isArray(
            recurrentTaskData.daysOfWeek
        )
            ? recurrentTaskData.daysOfWeek
                .map(Number)
                .filter(
                    (day) =>
                        Number.isInteger(day) &&
                        day >= 1 &&
                        day <= 7
                )
            : null;

    return {
        p_title:
            String(
                recurrentTaskData.title || ""
            ).trim(),

        p_description:
            String(
                recurrentTaskData.description || ""
            ).trim() || null,

        p_frequency:
            frequency,

        p_weight_id:
            Number(
                recurrentTaskData.weightId
            ),

        p_interval_value:
            Number(
                recurrentTaskData.intervalValue || 1
            ),

        p_days_of_week:
            daysOfWeek?.length
                ? daysOfWeek
                : null,

        p_day_of_month:
            recurrentTaskData.dayOfMonth
                ? Number(
                    recurrentTaskData.dayOfMonth
                )
                : null,

        p_month_of_year:
            recurrentTaskData.monthOfYear
                ? Number(
                    recurrentTaskData.monthOfYear
                )
                : null,

        p_scheduled_time:
            recurrentTaskData.scheduledTime ||
            "23:59:59",

        p_start_date:
            recurrentTaskData.startDate ||
            null
    };

}


/**
 * ============================================================
 * LISTAGEM
 * ============================================================
 */

/**
 * Lista todas as tarefas recorrentes do usuário autenticado.
 */
export async function getRecurrentTasks() {

    const response = await API.api(
        "/rpc/recurrent_tasks",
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
                    "A API retornou um formato inesperado para as tarefas recorrentes."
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
 * ============================================================
 * CRIAÇÃO
 * ============================================================
 */

/**
 * Cria uma tarefa recorrente.
 */
export async function createRecurrentTask(
    recurrentTaskData
) {

    const payload =
        normalizeRecurrentTaskPayload(
            recurrentTaskData
        );

    const response = await API.api(
        "/rpc/create_recurrent_task",
        {
            method: "POST",

            body: JSON.stringify(
                payload
            )
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou a tarefa recorrente criada."
    );

}


/**
 * ============================================================
 * EDIÇÃO
 * ============================================================
 */

/**
 * Atualiza uma tarefa recorrente existente.
 */
export async function updateRecurrentTask(
    recurrentTaskId,
    recurrentTaskData
) {

    const normalizedId =
        normalizeRecurrentTaskId(
            recurrentTaskId
        );

    if (!normalizedId) {
        return invalidIdResponse();
    }

    const payload = {
        p_recurrent_task_id:
            normalizedId,

        ...normalizeRecurrentTaskPayload(
            recurrentTaskData
        )
    };

    const response = await API.api(
        "/rpc/update_recurrent_task",
        {
            method: "POST",

            body: JSON.stringify(
                payload
            )
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou a tarefa recorrente atualizada."
    );

}


/**
 * ============================================================
 * PAUSAR / REATIVAR
 * ============================================================
 */

/**
 * Altera o estado ativo da tarefa recorrente.
 */
export async function toggleRecurrentTask(
    recurrentTaskId,
    isActive
) {

    const normalizedId =
        normalizeRecurrentTaskId(
            recurrentTaskId
        );

    if (!normalizedId) {
        return invalidIdResponse();
    }

    if (typeof isActive !== "boolean") {

        return {
            success: false,
            status: 400,
            data: {
                message:
                    "O estado da tarefa recorrente é inválido."
            }
        };

    }

    const response = await API.api(
        "/rpc/toggle_recurrent_task",
        {
            method: "POST",

            body: JSON.stringify({
                p_recurrent_task_id:
                    normalizedId,

                p_is_active:
                    isActive
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou a tarefa recorrente atualizada."
    );

}


/**
 * ============================================================
 * EXCLUSÃO
 * ============================================================
 */

/**
 * Exclui uma tarefa recorrente sem histórico ou desativa
 * uma recorrência que já tenha gerado tarefas.
 */
export async function deleteRecurrentTask(
    recurrentTaskId
) {

    const normalizedId =
        normalizeRecurrentTaskId(
            recurrentTaskId
        );

    if (!normalizedId) {
        return invalidIdResponse();
    }

    const response = await API.api(
        "/rpc/delete_recurrent_task",
        {
            method: "POST",

            body: JSON.stringify({
                p_recurrent_task_id:
                    normalizedId
            })
        }
    );

    return normalizeSingleResult(
        response,
        "A API não retornou os dados da exclusão."
    );

}