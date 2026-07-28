/**
 * ============================================================
 * Daily Level Up
 * API Client
 * ============================================================
 */

import { CONFIG } from "./config.js";

/**
 * Retorna o JWT salvo no navegador
 */
function getToken() {

    return localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);

}

/**
 * Função principal para consumir a API
 */
export async function api(endpoint, options = {}) {

    const token = getToken();

    const headers = {

        "Content-Type": "application/json",

        ...(options.headers || {})

    };

    if (token) {

        headers["Authorization"] = `Bearer ${token}`;

    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, CONFIG.API.TIMEOUT);

    try {
        
        console.log("Chamando API", {
            url: `${CONFIG.API.BASE_URL}${endpoint}`,
            options: {
                ...options,
                headers
            }
        });
        const response = await fetch(

            `${CONFIG.API.BASE_URL}${endpoint}`,

            {

                ...options,

                headers,

                signal: controller.signal

            }

        );

        clearTimeout(timeout);

        let data = {};

        try {

            data = await response.json();

        } catch {

            data = {};

        }

        if (!response.ok) {

            return {

                success: false,

                status: response.status,

                data

            };

        }

        if (response.status === 401) {

            localStorage.removeItem(CONFIG.AUTH.TOKEN_KEY);
            localStorage.removeItem(CONFIG.AUTH.USER_KEY);

            window.location.href = CONFIG.ROUTES.LOGIN;

        }

        const operationSucceeded =
            response.ok &&
            data?.success !== false;

        return {
            success: operationSucceeded,
            status: response.status,
            data
        };

    } catch (error) {

        if (error.name === "AbortError") {

            return {

                success: false,

                status: 408,

                data: {

                    message: "Tempo limite da requisição excedido."

                }

            };

        }

        return {

            success: false,

            status: 500,

            data: {

                message: "Erro ao conectar com o servidor."

            }

        };

    }

}

/**
 * ============================================================
 * GET
 * ============================================================
 */

export function get(endpoint) {

    return api(endpoint, {

        method: "GET"

    });

}

/**
 * ============================================================
 * POST
 * ============================================================
 */

export function post(endpoint, body) {

    return api(endpoint, {

        method: "POST",

        body: JSON.stringify(body)

    });

}

/**
 * ============================================================
 * PATCH
 * ============================================================
 */

export function patch(endpoint, body) {

    return api(endpoint, {

        method: "PATCH",

        body: JSON.stringify(body)

    });

}

/**
 * ============================================================
 * DELETE
 * ============================================================
 */

export function remove(endpoint) {

    return api(endpoint, {

        method: "DELETE"

    });

}