/**
 * ============================================================
 * Daily Level Up
 * Consistency Calendar Service
 * ============================================================
 */

import * as API from "../api.js";


/**
 * Obtém o calendário de consistência do usuário autenticado.
 */
export async function getConsistencyCalendar(
    historyDays = 371
) {

    const normalizedHistoryDays =
        Number(historyDays);

    if (
        !Number.isInteger(normalizedHistoryDays) ||
        normalizedHistoryDays < 7 ||
        normalizedHistoryDays > 400
    ) {

        return {
            success: false,
            status: 400,
            data: {
                message:
                    "O período informado para o calendário é inválido."
            }
        };

    }

    const response = await API.api(
        "/rpc/consistency_calendar",
        {
            method: "POST",

            body: JSON.stringify({
                p_history_days:
                    normalizedHistoryDays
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
                    "A API não retornou os dados do calendário de consistência."
            }
        };

    }

    const calendar =
        response.data[0];

    if (
        !calendar ||
        !Array.isArray(calendar.days)
    ) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API retornou um formato inesperado para o calendário."
            }
        };

    }

    return {
        success: true,
        status: response.status,
        data: calendar
    };

}