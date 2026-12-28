/**
 * ============================================================
 * Daily Level Up · conector MCP
 * Chave do conector → pessoa, JWT curto e chamadas à API (PostgREST)
 * ============================================================
 *
 * O conector nunca usa acesso de administrador: cada chamada vai à mesma API do app, com um
 * JWT da própria pessoa que vale 5 minutos. As regras (só as próprias tarefas, XP, limites)
 * continuam todas no banco.
 */

import { createHmac, createHash } from "node:crypto";

const KEY_FORMAT = /^dlu_[0-9a-f]{64}$/;
const USER_TOKEN_SECONDS = 300;
const RESOLVE_CACHE_MS = 60_000;

/** JWT HS256, o mesmo formato que o fluxo de login do n8n assina. */
export function signJwt(claims, secret, seconds) {
    const now = Math.floor(Date.now() / 1000);
    const part = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
    const body = `${part({ alg: "HS256", typ: "JWT" })}.${part({ iat: now, exp: now + seconds, ...claims })}`;
    return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}

export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

/**
 * Cliente da API do DLU para o conector.
 * `fetchImpl` existe para os testes trocarem a rede por uma simulação.
 */
export function createDlu({ apiUrl, jwtSecret, fetchImpl = fetch, now = () => Date.now() }) {

    if (!apiUrl || !jwtSecret) throw new Error("Defina DLU_API_URL e DLU_JWT_SECRET.");

    // shortcut: cache em memória de 1 min, então uma chave revogada ainda funciona por até 1 min; trocar por consulta a cada chamada se isso incomodar.
    const cache = new Map();

    async function rpc(name, params, token) {
        const response = await fetchImpl(`${apiUrl}/rpc/${name}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(params ?? {}),
            signal: AbortSignal.timeout(15_000)
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new ApiError(response.status, data?.message || `A API respondeu ${response.status}.`);
        return data;
    }

    /** Chave do conector → user_id, ou null se a chave não vale. */
    async function resolveKey(key) {

        if (!KEY_FORMAT.test(key ?? "")) return null;

        const id = createHash("sha256").update(key).digest("hex");
        const hit = cache.get(id);
        if (hit && hit.until > now()) return hit.userId;

        const service = signJwt({ role: "dlu_authenticated", purpose: "connector" }, jwtSecret, 60);
        const rows = await rpc("connector_resolve", { p_key: key }, service);
        const userId = Array.isArray(rows) && rows[0]?.user_id ? Number(rows[0].user_id) : null;

        if (userId) cache.set(id, { userId, until: now() + RESOLVE_CACHE_MS });
        else cache.delete(id);
        return userId;

    }

    /** Funções da API já em nome da pessoa. */
    function forUser(userId) {
        const token = () => signJwt({ sub: String(userId), role: "dlu_authenticated", via: "connector" }, jwtSecret, USER_TOKEN_SECONDS);
        return { rpc: (name, params) => rpc(name, params, token()) };
    }

    /** Chamadas de serviço (sem pessoa), com um JWT de propósito próprio, como o envio de notificações. */
    const asService = (purpose) => ({
        rpc: (name, params) => rpc(name, params, signJwt({ role: "dlu_authenticated", purpose }, jwtSecret, 60))
    });

    return { resolveKey, forUser, asService };

}
