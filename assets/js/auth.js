/**
 * ============================================================
 * Daily Level Up
 * Sessão do usuário (token e dados básicos no localStorage)
 * ============================================================
 */

import { CONFIG } from "./config.js";

export function saveToken(token) {
    localStorage.setItem(CONFIG.AUTH.TOKEN_KEY, token);
}

export function getToken() {
    return localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
}

export function saveUser(user) {
    localStorage.setItem(CONFIG.AUTH.USER_KEY, JSON.stringify(user));
}

/**
 * Usuário salvo, ou null se não houver ou estiver corrompido.
 */
export function getUser() {
    try {
        return JSON.parse(localStorage.getItem(CONFIG.AUTH.USER_KEY));
    } catch {
        return null;
    }
}

/**
 * Mescla dados novos no usuário salvo (nível, XP etc.).
 */
export function updateUser(data) {
    saveUser({ ...(getUser() || {}), ...data });
}

export function clearSession() {
    localStorage.removeItem(CONFIG.AUTH.TOKEN_KEY);
    localStorage.removeItem(CONFIG.AUTH.USER_KEY);
}

/**
 * Lê o campo `exp` (segundos) do JWT sem validar a assinatura:
 * quem valida é o servidor. Serve só para não abrir o app com sessão vencida.
 */
export function getTokenExpiration(token) {
    try {
        const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const exp = JSON.parse(atob(payload)).exp;
        return Number.isFinite(exp) ? exp * 1000 : null;
    } catch {
        return null;
    }
}

/**
 * Há token e ele não venceu. Token sem `exp` conta como válido.
 */
export function isAuthenticated(now = Date.now()) {
    const token = getToken();

    if (!token) {
        return false;
    }

    const expiresAt = getTokenExpiration(token);

    return expiresAt === null || expiresAt > now;
}

export function logout() {
    clearSession();
    window.location.href = CONFIG.ROUTES.LOGIN;
}

/**
 * Manda para o login quem não tem sessão válida.
 */
export function requireAuth() {
    if (!isAuthenticated()) {
        clearSession();
        window.location.href = CONFIG.ROUTES.LOGIN;
    }
}

/**
 * Manda para o painel quem já está logado.
 */
export function redirectIfAuthenticated() {
    if (isAuthenticated()) {
        window.location.href = CONFIG.ROUTES.DASHBOARD;
    }
}
