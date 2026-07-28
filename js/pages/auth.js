/**
 * ============================================================
 * Daily Level Up
 * Controlador da página de autenticação
 * ============================================================
 */

import { CONFIG } from "../config.js";

import {
    redirectIfAuthenticated
} from "../auth.js";

import {
    login,
    register
} from "../services/auth.service.js";

import {
    getAuthElements,
    showLoginForm,
    showRegisterForm,
    showError,
    showSuccess,
    setButtonLoading,
    getLoginFormData,
    getRegisterFormData,
    resetLoginForm,
    resetRegisterForm,
    setAuthControlsDisabled
} from "../ui/auth.ui.js";

/**
 * Validação simples de e-mail.
 */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Valida os dados do formulário de login.
 *
 * Retorna uma mensagem de erro ou null quando estiver válido.
 */
function validateLoginData({ email, password }) {

    if (!email) {
        return "Informe seu e-mail.";
    }

    if (!isValidEmail(email)) {
        return "Informe um endereço de e-mail válido.";
    }

    if (!password) {
        return "Informe sua senha.";
    }

    return null;

}

/**
 * Valida os dados do formulário de cadastro.
 *
 * Retorna uma mensagem de erro ou null quando estiver válido.
 */
function validateRegisterData({
    username,
    email,
    password,
    passwordConfirm
}) {

    if (!username) {
        return "Informe um nome de usuário.";
    }

    if (username.length < 3) {
        return "O nome de usuário deve ter pelo menos 3 caracteres.";
    }

    if (username.length > 50) {
        return "O nome de usuário deve ter no máximo 50 caracteres.";
    }

    if (!email) {
        return "Informe seu e-mail.";
    }

    if (!isValidEmail(email)) {
        return "Informe um endereço de e-mail válido.";
    }

    if (!password) {
        return "Informe uma senha.";
    }

    if (password.length < 8) {
        return "A senha deve ter pelo menos 8 caracteres.";
    }

    if (password !== passwordConfirm) {
        return "As senhas não coincidem.";
    }

    return null;

}

/**
 * Extrai uma mensagem legível da resposta da API.
 */
function getApiErrorMessage(response, fallbackMessage) {

    return (
        response?.data?.message ||
        response?.data?.error?.message ||
        fallbackMessage
    );

}

/**
 * Trata o envio do formulário de login.
 */
async function handleLoginSubmit(event, elements) {

    event.preventDefault();

    const formData = getLoginFormData(elements);
    const validationError = validateLoginData(formData);

    if (validationError) {
        showError(elements, validationError);
        return;
    }

    setButtonLoading(
        elements.loginButton,
        true,
        "Entrar",
        "Entrando..."
    );

    setAuthControlsDisabled(elements, true);

    try {

        const response = await login(
            formData.email,
            formData.password
        );

        if (!response.success) {

            showError(
                elements,
                getApiErrorMessage(
                    response,
                    "Não foi possível realizar o login."
                )
            );

            return;

        }

        window.location.href = CONFIG.ROUTES.DASHBOARD;

    } catch (error) {

        console.error("Erro inesperado no login:", error);

        showError(
            elements,
            "Ocorreu um erro inesperado ao realizar o login."
        );

    } finally {

        setAuthControlsDisabled(elements, false);

        setButtonLoading(
            elements.loginButton,
            false,
            "Entrar"
        );

    }

}

/**
 * Trata o envio do formulário de cadastro.
 */
async function handleRegisterSubmit(event, elements) {

    event.preventDefault();

    const formData = getRegisterFormData(elements);
    const validationError = validateRegisterData(formData);

    if (validationError) {
        showError(elements, validationError);
        return;
    }

    setButtonLoading(
        elements.registerButton,
        true,
        "Criar conta",
        "Criando conta..."
    );

    setAuthControlsDisabled(elements, true);

    try {

        const response = await register({
            username: formData.username,
            email: formData.email,
            password: formData.password
        });

        if (!response.success) {

            showError(
                elements,
                getApiErrorMessage(
                    response,
                    "Não foi possível criar sua conta."
                )
            );

            return;

        }

        resetRegisterForm(elements);

        showLoginForm(elements);

        if (elements.loginEmail) {
            elements.loginEmail.value = formData.email;
        }

        showSuccess(
            elements,
            response.data?.message ||
            "Conta criada com sucesso. Faça login para continuar."
        );

    } catch (error) {

        console.error("Erro inesperado no cadastro:", error);

        showError(
            elements,
            "Ocorreu um erro inesperado ao criar sua conta."
        );

    } finally {

        setAuthControlsDisabled(elements, false);

        setButtonLoading(
            elements.registerButton,
            false,
            "Criar conta"
        );

    }

}

/**
 * Inicializa os eventos e comportamentos da página.
 */
function initAuthPage() {

    redirectIfAuthenticated();

    let elements;

    try {

        elements = getAuthElements();

    } catch (error) {

        console.error(
            "Não foi possível inicializar a página de autenticação:",
            error
        );

        return;

    }

    elements.toggleLogin.addEventListener("click", () => {
        showLoginForm(elements);
    });

    elements.toggleRegister.addEventListener("click", () => {
        showRegisterForm(elements);
    });

    elements.loginForm.addEventListener("submit", (event) => {
        handleLoginSubmit(event, elements);
    });

    elements.registerForm.addEventListener("submit", (event) => {
        handleRegisterSubmit(event, elements);
    });

    showLoginForm(elements);

}

/**
 * Aguarda o DOM antes de procurar os elementos da página.
 */
document.addEventListener("DOMContentLoaded", initAuthPage);