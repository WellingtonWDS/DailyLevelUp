/**
 * ============================================================
 * Daily Level Up
 * Cliente HTTP da API
 * ============================================================
 *
 * Toda chamada devolve { success, status, data } e nunca lança erro:
 * falhas de rede e tempo esgotado também viram uma resposta.
 */

import { CONFIG } from "./config.js";
import { getToken, clearSession } from "./auth.js";

/**
 * Chamada genérica à API.
 */
export async function api(endpoint, options = {}) {

    const token = getToken();

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.API.TIMEOUT);

    try {

        const response = await fetch(`${CONFIG.API.BASE_URL}${endpoint}`, {
            ...options,
            headers,
            signal: controller.signal
        });

        const data = await response.json().catch(() => ({}));

        // Sessão vencida ou inválida: só redireciona quando havia token,
        // para não apagar a mensagem de "senha incorreta" na tela de login.
        if (response.status === 401 && token) {
            clearSession();
            window.location.href = CONFIG.ROUTES.LOGIN;
        }

        return {
            success: response.ok && data?.success !== false,
            status: response.status,
            data
        };

    } catch (error) {

        if (error.name === "AbortError") {
            return {
                success: false,
                status: 408,
                data: { message: "Tempo limite da requisição excedido." }
            };
        }

        return {
            success: false,
            status: 0,
            data: { message: "Erro ao conectar com o servidor." }
        };

    } finally {

        clearTimeout(timeout);

    }

}

/**
 * POST com corpo JSON.
 */
export function post(endpoint, body = {}) {
    return api(endpoint, {
        method: "POST",
        body: JSON.stringify(body)
    });
}

/**
 * Chama uma função do banco exposta pelo PostgREST em /rpc/<nome>.
 */
export function rpc(name, params = {}) {
    return post(`/rpc/${name}`, params);
}
