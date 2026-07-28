/**
 * ============================================================
 * Daily Level Up
 * Dashboard Service
 * ============================================================
 */

import * as API from "../api.js";

import {
    getStreakSummary,
    getEmptyStreakSummary
} from "./streak.service.js";

/**
 * Busca os dados consolidados do dashboard do usuário autenticado.
 *
 * A função PostgreSQL api.dashboard() não possui parâmetros,
 * por isso enviamos um objeto vazio no corpo da requisição.
 */
export async function getDashboard() {

    /*
     * O Dashboard e o streak são independentes.
     * As duas consultas são executadas simultaneamente.
     */
    const [
        dashboardResponse,
        streakResponse
    ] = await Promise.all([
        API.api(
            "/rpc/dashboard",
            {
                method: "POST",
                body: JSON.stringify({})
            }
        ),

        getStreakSummary(7)
    ]);

    if (!dashboardResponse.success) {
        return dashboardResponse;
    }

    const result =
        dashboardResponse.data;

    if (!Array.isArray(result)) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API retornou um formato inesperado para o dashboard."
            }
        };

    }

    if (result.length === 0) {

        return {
            success: false,
            status: 404,
            data: {
                message:
                    "Não foi possível localizar os dados do usuário autenticado."
            }
        };

    }

    /*
     * Uma falha isolada no streak não impede
     * o restante do Dashboard de carregar.
     */
    const streak =
        streakResponse.success
            ? streakResponse.data
            : getEmptyStreakSummary();

    if (!streakResponse.success) {

        console.error(
            "Não foi possível carregar o streak:",
            streakResponse.data?.message
        );

    }

    return {
        success: true,
        status: dashboardResponse.status,
        data: {
            ...result[0],
            streak
        }
    };

}