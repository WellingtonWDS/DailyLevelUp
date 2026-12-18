/**
 * ============================================================
 * Daily Level Up
 * Serviço de autenticação (webhooks do n8n em /auth/*)
 * ============================================================
 */

import { post } from "../api.js";
import { saveToken, saveUser } from "../auth.js";

/**
 * Faz login e guarda a sessão.
 */
export async function login(email, password) {

    const response = await post("/auth/login", { email, password });

    if (!response.success) {
        return response;
    }

    if (!response.data?.token || !response.data?.user) {
        return {
            success: false,
            status: 500,
            data: { message: "Resposta inválida da API." }
        };
    }

    saveToken(response.data.token);
    saveUser(response.data.user);

    return response;

}

/**
 * Cria a conta. O login é feito depois, na tela de entrada.
 */
export async function register(user) {

    const response = await post("/auth/register", user);

    if (response.success && response.data?.success !== true) {
        return {
            success: false,
            status: 500,
            data: { message: "A API retornou uma resposta inválida ao criar a conta." }
        };
    }

    return response;

}

/**
 * Pede o código de troca de senha. A resposta é a mesma exista ou não a conta.
 */
export function requestPasswordReset(email) {
    return post("/auth/forgot-password", { email });
}

/**
 * Troca a senha com o código recebido por e-mail.
 */
export function resetPassword({ email, code, password }) {
    return post("/auth/reset-password", { email, code, password });
}
