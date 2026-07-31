/**
 * ============================================================
 * Daily Level Up
 * Authentication Manager
 * ============================================================
 */

import { CONFIG } from "./config.js";

/**
 * Salva o JWT
 */
export function saveToken(token) {

    localStorage.setItem(CONFIG.AUTH.TOKEN_KEY, token);

}

/**
 * Retorna o JWT
 */
export function getToken() {

    return localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);

}

/**
 * Remove o JWT
 */
export function removeToken() {

    localStorage.removeItem(CONFIG.AUTH.TOKEN_KEY);

}

/**
 * Salva informações do usuário
 */
export function saveUser(user) {

    localStorage.setItem(

        CONFIG.AUTH.USER_KEY,

        JSON.stringify(user)

    );

}

/**
 * Retorna usuário salvo
 */
export function getUser() {

    const user = localStorage.getItem(CONFIG.AUTH.USER_KEY);

    if (!user) {

        return null;

    }

    return JSON.parse(user);

}

/**
 * Remove usuário salvo
 */
export function removeUser() {

    localStorage.removeItem(CONFIG.AUTH.USER_KEY);

}

/**
 * Limpa toda a sessão
 */
export function clearSession() {

    removeToken();

    removeUser();

}

/**
 * Verifica se existe um usuário autenticado
 */
export function isAuthenticated() {

    return !!getToken();

}

/**
 * Logout
 */
export function logout() {

    // const confirmed = window.confirm(
    //     "Deseja realmente sair da sua conta?"
    // );

    // if (!confirmed) {
    //     return;
    // }

    console.log("Tesntando fazer logout via auth.js")

    clearSession();

    window.location.href = CONFIG.ROUTES.LOGIN;

}

/**
 * Redireciona caso o usuário NÃO esteja logado
 */
export function requireAuth() {

    if (!isAuthenticated()) {

        window.location.href = CONFIG.ROUTES.LOGIN;

    }

}

/**
 * Redireciona caso o usuário JÁ esteja logado
 */
export function redirectIfAuthenticated() {

    if (isAuthenticated()) {

        window.location.href = CONFIG.ROUTES.DASHBOARD;

    }

}

/**
 * Atualiza os dados do usuário mantendo a sessão ativa
 */
export function updateUser(data) {

    const current = getUser() || {};

    saveUser({

        ...current,

        ...data

    });

}