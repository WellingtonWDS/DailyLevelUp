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
    if (!READS.has(name)) {
        // Qualquer gravação pode mudar o que as leituras mostram: esquece todas.
        recent.clear();
        return post(`/rpc/${name}`, params).finally(() => recent.clear()); // e de novo ao terminar
    }

    // A tela e o HUD pedem os mesmos dados quase juntos: uma leitura igual dentro de
    // READ_REUSE_MS reaproveita a mesma resposta (ou a mesma chamada ainda em andamento).
    const key = `${name}:${JSON.stringify(params)}`;
    const hit = recent.get(key);
    if (hit && Date.now() - hit.at < READ_REUSE_MS) return hit.promise.then(copy);

    const promise = post(`/rpc/${name}`, params).then((response) => {
        if (!response.success && recent.get(key)?.promise === promise) recent.delete(key); // erro não fica guardado
        return response;
    });
    recent.set(key, { at: Date.now(), promise });
    return promise.then(copy);
}

// Cada tela recebe a sua cópia: uma que reordena a lista não mexe na da outra.
const copy = (response) => ({ ...response, data: structuredClone(response.data) });

const READ_REUSE_MS = 2000;
const recent = new Map();

/** Esquece as leituras guardadas (os testes usam entre um caso e outro). */
export const forgetReads = () => recent.clear();

/** Funções do banco que só leem. Uma que não está aqui nunca é reaproveitada (o seguro). */
const READS = new Set([
    "achievements", "armory", "challenges", "character", "connector_keys", "consistency_calendar", "dashboard",
    "friends", "hidden_rewards", "journey", "league", "onboarding_status", "push_config", "rankings", "recurrent_tasks",
    "reward_locks", "rewards", "skill_tree", "streak_recovery", "streak_summary", "task_attributes", "tasks", "team", "today"
]);
