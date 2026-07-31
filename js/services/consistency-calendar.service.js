/**
 * ============================================================
 * Daily Level Up
 * Consistency Calendar Service
 * ============================================================
 */

import * as API from "../api.js";


/**
 * Normaliza um número inteiro não negativo.
 */
function normalizeNonNegativeInteger(
    value,
    fallback = 0
) {

    const normalizedValue =
        Number(value);

    if (
        !Number.isInteger(normalizedValue) ||
        normalizedValue < 0
    ) {

        return fallback;

    }

    return normalizedValue;

}


/**
 * Normaliza uma data no formato YYYY-MM-DD.
 */
function normalizeDate(
    value
) {

    if (!value) {
        return null;
    }

    const normalizedValue =
        String(value)
            .slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/
        .test(normalizedValue)
            ? normalizedValue
            : null;

}


/**
 * Normaliza um dia do calendário.
 */
function normalizeCalendarDay(
    day
) {

    const qualified =
        day?.qualified === true;

    const protectedDay =
        day?.protected === true;

    if (
        qualified &&
        protectedDay
    ) {

        console.warn(
            "Dia marcado simultaneamente como qualificado e protegido.",
            day
        );

    }

    return {
        activity_date:
            normalizeDate(
                day?.activity_date
            ),

        tasks_completed:
            normalizeNonNegativeInteger(
                day?.tasks_completed
            ),

        task_xp:
            normalizeNonNegativeInteger(
                day?.task_xp
            ),

        qualified,

        protected:
            protectedDay,

        covered:
            day?.covered === true,

        intensity:
            Math.min(
                normalizeNonNegativeInteger(
                    day?.intensity
                ),
                4
            ),

        source_task_id:
            Number.isInteger(
                Number(
                    day?.source_task_id
                )
            )
                ? Number(
                    day.source_task_id
                )
                : null,

        first_qualified_at:
            day?.first_qualified_at
                ? String(
                    day.first_qualified_at
                )
                : null,

        protected_at:
            day?.protected_at
                ? String(
                    day.protected_at
                )
                : null,

        shield_transaction_id:
            Number.isInteger(
                Number(
                    day?.shield_transaction_id
                )
            )
                ? Number(
                    day.shield_transaction_id
                )
                : null
    };

}


/**
 * Normaliza o calendário retornado pela RPC.
 */
function normalizeConsistencyCalendar(
    calendar
) {

    const days =
        Array.isArray(
            calendar?.days
        )
            ? calendar.days
                .map(
                    normalizeCalendarDay
                )
                .filter(
                    (day) =>
                        day.activity_date
                )
            : [];

    const maxShields =
        Math.max(
            normalizeNonNegativeInteger(
                calendar?.max_shields,
                3
            ),
            1
        );

    const availableShields =
        Math.min(
            normalizeNonNegativeInteger(
                calendar?.available_shields
            ),
            maxShields
        );

    return {
        start_date:
            normalizeDate(
                calendar?.start_date
            ),

        end_date:
            normalizeDate(
                calendar?.end_date
            ),

        current_streak:
            normalizeNonNegativeInteger(
                calendar?.current_streak
            ),

        longest_streak:
            normalizeNonNegativeInteger(
                calendar?.longest_streak
            ),

        available_shields:
            availableShields,

        max_shields:
            maxShields,

        total_shields_received:
            normalizeNonNegativeInteger(
                calendar?.total_shields_received
            ),

        total_shields_used:
            normalizeNonNegativeInteger(
                calendar?.total_shields_used
            ),

        active_days:
            normalizeNonNegativeInteger(
                calendar?.active_days
            ),

        qualified_days:
            normalizeNonNegativeInteger(
                calendar?.qualified_days
            ),

        protected_days:
            normalizeNonNegativeInteger(
                calendar?.protected_days
            ),

        total_tasks_completed:
            normalizeNonNegativeInteger(
                calendar?.total_tasks_completed
            ),

        total_task_xp:
            normalizeNonNegativeInteger(
                calendar?.total_task_xp
            ),

        days
    };

}


/**
 * Obtém o calendário de consistência do usuário autenticado.
 */
export async function getConsistencyCalendar(
    historyDays = 371
) {

    const normalizedHistoryDays =
        Number(historyDays);

    if (
        !Number.isInteger(
            normalizedHistoryDays
        ) ||
        normalizedHistoryDays < 7 ||
        normalizedHistoryDays > 400
    ) {

        return {
            success:
                false,

            status:
                400,

            data: {
                message:
                    "O período informado para o calendário é inválido."
            }
        };

    }

    const response =
        await API.api(
            "/rpc/consistency_calendar",
            {
                method:
                    "POST",

                body:
                    JSON.stringify({
                        p_history_days:
                            normalizedHistoryDays
                    })
            }
        );

    if (!response.success) {
        return response;
    }

    if (
        !Array.isArray(
            response.data
        ) ||
        response.data.length === 0
    ) {

        return {
            success:
                false,

            status:
                500,

            data: {
                message:
                    "A API não retornou os dados do calendário de consistência."
            }
        };

    }

    const calendar =
        normalizeConsistencyCalendar(
            response.data[0]
        );

    if (
        !calendar.start_date ||
        !calendar.end_date
    ) {

        return {
            success:
                false,

            status:
                500,

            data: {
                message:
                    "A API retornou um período inválido para o calendário."
            }
        };

    }

    return {
        success:
            true,

        status:
            response.status,

        data:
            calendar
    };

}