/**
 * ============================================================
 * Daily Level Up
 * Dashboard Service
 * ============================================================
 */

import * as API from "../api.js";

/**
 * Busca os dados consolidados do dashboard do usuário autenticado.
 *
 * A função PostgreSQL api.dashboard() não possui parâmetros,
 * por isso enviamos um objeto vazio no corpo da requisição.
 */
export async function getDashboard() {

    const response = await API.api(
        "/rpc/dashboard",
        {
            method: "POST",
            body: JSON.stringify({})
        }
    );

    if (!response.success) {
        return response;
    }

    /*
     * Funções com RETURNS TABLE normalmente são devolvidas
     * pelo PostgREST como um array.
     *
     * Exemplo:
     * [
     *   {
     *     user_id: 7,
     *     username: "well",
     *     current_level: 1
     *   }
     * ]
     */
    const result = response.data;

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

    return {
        success: true,
        status: response.status,
        data: result[0]
    };

}