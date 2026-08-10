/**
 * ============================================================
 * Daily Level Up
 * Authentication Service
 * ============================================================
 */

import * as API from "../api.js";

import {

    saveToken,

    saveUser,

    clearSession

} from "../auth.js";

/**
 * Realiza login
 */
export async function login(email, password) {

    const response = await API.post(
        "/auth/login",
        {
            email,
            password
        }
    );

    // Erro retornado pela API
    if (!response.success) {
        return response;
    }

    // Validação da resposta
    if (!response.data?.token || !response.data?.user) {

        return {
            success: false,
            status: 500,
            data: {
                message: "Resposta inválida da API."
            }
        };

    }

    // Salva a sessão
    saveToken(response.data.token);
    saveUser(response.data.user);

    return response;

}

/**
 * Cria um novo usuário.
 */
export async function register(
    user
) {

    const response =
        await API.post(
            "/auth/register",
            user
        );

    if (!response.success) {
        return response;
    }

    if (
        !response.data ||
        response.data.success !== true
    ) {

        return {
            success: false,
            status: 500,
            data: {
                message:
                    "A API retornou uma resposta inválida ao criar a conta."
            }
        };

    }

    return response;

}

/**
 * Logout
 */
export function logout() {

    clearSession();

}

/**
 * Verifica se o token ainda é válido
 */
export async function validateToken() {

    const response = await API.get(

        "/rpc/dashboard"

    );

    return response.success;

}