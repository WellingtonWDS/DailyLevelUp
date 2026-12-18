/**
 * ============================================================
 * Daily Level Up
 * Interface da página de autenticação
 * ============================================================
 */

import { CONFIG } from "../config.js";

let alertTimer = null;

/**
 * Busca e valida os elementos necessários da página.
 *
 * Esta função deve ser chamada depois que o DOM estiver carregado.
 */
export function getAuthElements() {

    const elements = {
        toggleLogin: document.getElementById("toggle-login"),
        toggleRegister: document.getElementById("toggle-register"),

        loginForm: document.getElementById("login-form"),
        registerForm: document.getElementById("register-form"),

        loginButton: document.getElementById("login-btn"),
        registerButton: document.getElementById("register-btn"),

        formError: document.getElementById("form-error"),
        formSuccess: document.getElementById("form-success"),

        loginEmail: document.getElementById("login-email"),
        loginPassword: document.getElementById("login-password"),

        registerUsername: document.getElementById("register-username"),
        registerEmail: document.getElementById("register-email"),
        registerPassword: document.getElementById("register-password"),
        registerPasswordConfirm: document.getElementById(
            "register-password-confirm"
        )
    };

    const requiredElements = [
        "toggleLogin",
        "toggleRegister",
        "loginForm",
        "registerForm",
        "loginButton",
        "registerButton",
        "formError",
        "formSuccess"
    ];

    const missingElements = requiredElements.filter(
        (key) => !elements[key]
    );

    if (missingElements.length > 0) {
        throw new Error(
            `Elementos obrigatórios não encontrados na página: ${missingElements.join(", ")}`
        );
    }

    return elements;

}

/**
 * Oculta as mensagens de erro e sucesso.
 */
export function clearAlerts(elements) {

    if (alertTimer) {
        clearTimeout(alertTimer);
        alertTimer = null;
    }

    elements.formError.textContent = "";
    elements.formSuccess.textContent = "";

    elements.formError.classList.add("hidden");
    elements.formSuccess.classList.add("hidden");

}

/**
 * Mostra uma mensagem de erro.
 */
export function showError(elements, message) {

    clearAlerts(elements);

    elements.formError.textContent =
        message || "Não foi possível concluir a operação.";

    elements.formError.classList.remove("hidden");

    alertTimer = setTimeout(() => {
        elements.formError.classList.add("hidden");
        elements.formError.textContent = "";
        alertTimer = null;
    }, CONFIG.UI.ERROR_MESSAGE_TIME);

}

/**
 * Mostra uma mensagem de sucesso.
 */
export function showSuccess(elements, message) {

    clearAlerts(elements);

    elements.formSuccess.textContent =
        message || "Operação realizada com sucesso.";

    elements.formSuccess.classList.remove("hidden");

    alertTimer = setTimeout(() => {
        elements.formSuccess.classList.add("hidden");
        elements.formSuccess.textContent = "";
        alertTimer = null;
    }, CONFIG.UI.SUCCESS_MESSAGE_TIME);

}

/**
 * Define o estado visual de carregamento de um botão.
 */
export function setButtonLoading(
    button,
    isLoading,
    idleText,
    loadingText = "Aguarde..."
) {

    if (!button) {
        return;
    }

    button.disabled = isLoading;
    button.setAttribute("aria-busy", String(isLoading));

    if (isLoading) {
        button.dataset.idleText = idleText;

        button.innerHTML = `
            <div class="spinner" aria-hidden="true"></div>
            <span>${loadingText}</span>
        `;

        return;
    }

    button.innerHTML = `<span>${idleText}</span>`;

}

/**
 * Exibe o formulário de login.
 */
export function showLoginForm(elements) {

    elements.loginForm.classList.remove("hidden");
    elements.registerForm.classList.add("hidden");

    elements.toggleLogin.classList.add(
        "bg-purple-600",
        "text-white"
    );

    elements.toggleLogin.classList.remove("text-gray-400");

    elements.toggleRegister.classList.remove(
        "bg-purple-600",
        "text-white"
    );

    elements.toggleRegister.classList.add("text-gray-400");

    elements.toggleLogin.setAttribute("aria-selected", "true");
    elements.toggleRegister.setAttribute("aria-selected", "false");

    clearAlerts(elements);

    elements.loginEmail?.focus();

}

/**
 * Exibe o formulário de cadastro.
 */
export function showRegisterForm(elements) {

    elements.registerForm.classList.remove("hidden");
    elements.loginForm.classList.add("hidden");

    elements.toggleRegister.classList.add(
        "bg-purple-600",
        "text-white"
    );

    elements.toggleRegister.classList.remove("text-gray-400");

    elements.toggleLogin.classList.remove(
        "bg-purple-600",
        "text-white"
    );

    elements.toggleLogin.classList.add("text-gray-400");

    elements.toggleRegister.setAttribute("aria-selected", "true");
    elements.toggleLogin.setAttribute("aria-selected", "false");

    clearAlerts(elements);

    elements.registerUsername?.focus();

}

/**
 * Retorna os dados preenchidos no formulário de login.
 */
export function getLoginFormData(elements) {

    return {
        email: elements.loginEmail?.value.trim().toLowerCase() || "",
        password: elements.loginPassword?.value || ""
    };

}

/**
 * Retorna os dados preenchidos no formulário de cadastro.
 */
export function getRegisterFormData(elements) {

    return {
        username:
            elements.registerUsername?.value.trim() || "",

        email:
            elements.registerEmail?.value.trim().toLowerCase() || "",

        password:
            elements.registerPassword?.value || "",

        passwordConfirm:
            elements.registerPasswordConfirm?.value || ""
    };

}

/**
 * Limpa o formulário de login.
 */
export function resetLoginForm(elements) {

    elements.loginForm.reset();

}

/**
 * Limpa o formulário de cadastro.
 */
export function resetRegisterForm(elements) {

    elements.registerForm.reset();

}

/**
 * Desabilita ou habilita os controles principais da tela.
 */
export function setAuthControlsDisabled(elements, disabled) {

    elements.toggleLogin.disabled = disabled;
    elements.toggleRegister.disabled = disabled;

    const formControls = [
        ...elements.loginForm.querySelectorAll(
            "input, button, select, textarea"
        ),
        ...elements.registerForm.querySelectorAll(
            "input, button, select, textarea"
        )
    ];

    formControls.forEach((control) => {
        control.disabled = disabled;
    });

}