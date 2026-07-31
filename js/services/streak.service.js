/**
 * ============================================================
 * Daily Level Up
 * Streak Service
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

    const isValidDate =
        /^\d{4}-\d{2}-\d{2}$/
            .test(normalizedValue);

    return isValidDate
        ? normalizedValue
        : null;

}


/**
 * Normaliza um item do histórico diário.
 */
/**
 * Normaliza um item do histórico diário.
 */
function normalizeRecentDay(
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

        qualified,

        protected:
            protectedDay,

        covered:
            day?.covered === true,

        source_task_id:
            Number.isInteger(
                Number(day?.source_task_id)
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
 * Normaliza o resumo retornado pela API.
 */
function normalizeStreakSummary(
    summary
) {

    const recentDays =
        Array.isArray(
            summary?.recent_days
        )
            ? summary.recent_days
                .map(
                    normalizeRecentDay
                )
                .filter(
                    (day) =>
                        day.activity_date
                )
            : [];

    return {
        current_streak:
            normalizeNonNegativeInteger(
                summary?.current_streak
            ),

        longest_streak:
            normalizeNonNegativeInteger(
                summary?.longest_streak
            ),

        last_qualified_date:
            normalizeDate(
                summary?.last_qualified_date
            ),

        qualified_today:
            summary?.qualified_today === true,

        days_since_last_activity:
            summary?.days_since_last_activity ===
                null ||
            summary?.days_since_last_activity ===
                undefined
                ? null
                : normalizeNonNegativeInteger(
                    summary.days_since_last_activity
                ),

                available_shields:
                    normalizeNonNegativeInteger(
                        summary?.available_shields
                    ),

                max_shields:
                    Math.max(
                        normalizeNonNegativeInteger(
                            summary?.max_shields,
                            3
                        ),
                        1
                    ),

                total_shields_received:
                    normalizeNonNegativeInteger(
                        summary?.total_shields_received
                    ),

                total_shields_used:
                    normalizeNonNegativeInteger(
                        summary?.total_shields_used
                    ),      

        recent_days:
            recentDays
    };

}


/**
 * Retorno padrão para um usuário ainda sem atividade válida.
 */
export function getEmptyStreakSummary() {

    return {
        current_streak:
            0,

        longest_streak:
            0,

        last_qualified_date:
            null,

        qualified_today:
            false,

        days_since_last_activity:
            null,

        available_shields:
            0,

        max_shields:
            3,

        total_shields_received:
            0,

        total_shields_used:
            0,

        recent_days:
            []
    };

}


/**
 * Consulta o resumo do streak do usuário autenticado.
 *
 * @param {number} historyDays Quantidade de dias do histórico.
 */
export async function getStreakSummary(
    historyDays = 14
) {

    const normalizedHistoryDays =
        Math.min(
            Math.max(
                normalizeNonNegativeInteger(
                    historyDays,
                    14
                ),
                1
            ),
            90
        );

    const response =
        await API.api(
            "/rpc/streak_summary",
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

    /*
     * RPCs RETURNS TABLE são retornadas pelo
     * PostgREST como um array.
     */
    if (
        !Array.isArray(
            response.data
        ) ||
        response.data.length === 0
    ) {

        return {
            success:
                true,

            status:
                response.status,

            data:
                getEmptyStreakSummary()
        };

    }

    return {
        success:
            true,

        status:
            response.status,

        data:
            normalizeStreakSummary(
                response.data[0]
            )
    };

}


/**
 * Normaliza o objeto streak retornado por complete_task().
 *
 * Esta função não faz uma chamada à API. Ela será usada
 * no frontend logo após a conclusão de uma tarefa.
 */
export function normalizeCompletionStreak(
    streak
) {

    if (
        !streak ||
        typeof streak !== "object"
    ) {

        return {
            qualified:
                false,

            registered_new_day:
                false,

            activity_date:
                null,

            current_streak:
                0,

            longest_streak:
                0,

            previous_streak:
                0,

            streak_increased:
                false
        };

    }

    return {
        qualified:
            streak.qualified === true,

        registered_new_day:
            streak.registered_new_day === true,

        activity_date:
            normalizeDate(
                streak.activity_date
            ),

        current_streak:
            normalizeNonNegativeInteger(
                streak.current_streak
            ),

        longest_streak:
            normalizeNonNegativeInteger(
                streak.longest_streak
            ),

        previous_streak:
            normalizeNonNegativeInteger(
                streak.previous_streak
            ),

        streak_increased:
            streak.streak_increased === true
    };

}