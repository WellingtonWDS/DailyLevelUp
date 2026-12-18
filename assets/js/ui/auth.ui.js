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
        forgotForm: document.getElementById("forgot-form"),
        resetForm: document.getElementById("reset-form"),

        showForgot: document.getElementById("show-forgot"),
        resendCode: document.getElementById("resend-code"),
        forgotButton: document.getElementById("forgot-btn"),
        resetButton: document.getElementById("reset-btn"),
        forgotEmail: document.getElementById("forgot-email"),
        resetCode: document.getElementById("reset-code"),
        resetPassword: document.getElementById("reset-password"),
        resetPasswordConfirm: document.getElementById("reset-password-confirm"),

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
        "forgotForm",
        "resetForm",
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
 * Mostra só um dos formulários. A aba "Entrar" fica marcada em tudo que não é cadastro.
 */
function showOnly(elements, form, focus) {

    const forms = [
        elements.loginForm,
        elements.registerForm,
        elements.forgotForm,
        elements.resetForm
    ];

    forms.forEach((item) => item.classList.toggle("hidden", item !== form));

    const isRegister = form === elements.registerForm;
    const activeTab = isRegister ? elements.toggleRegister : elements.toggleLogin;
    const idleTab = isRegister ? elements.toggleLogin : elements.toggleRegister;

    activeTab.classList.add("bg-purple-600", "text-white");
    activeTab.classList.remove("text-gray-400");
    idleTab.classList.remove("bg-purple-600", "text-white");
    idleTab.classList.add("text-gray-400");

    activeTab.setAttribute("aria-selected", "true");
    idleTab.setAttribute("aria-selected", "false");

    clearAlerts(elements);

    focus?.focus();

}

/**
 * Exibe o formulário de login.
 */
export function showLoginForm(elements) {
    showOnly(elements, elements.loginForm, elements.loginEmail);
}

/**
 * Exibe o formulário de cadastro.
 */
export function showRegisterForm(elements) {
    showOnly(elements, elements.registerForm, elements.registerUsername);
}

/**
 * Exibe o pedido de código para trocar a senha.
 */
export function showForgotForm(elements) {
    showOnly(elements, elements.forgotForm, elements.forgotEmail);
}

/**
 * Exibe a troca de senha com o código recebido.
 */
export function showResetForm(elements) {
    showOnly(elements, elements.resetForm, elements.resetCode);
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
        elements.loginForm,
        elements.registerForm,
        elements.forgotForm,
        elements.resetForm
    ].flatMap((form) => [
        ...form.querySelectorAll("input, button, select, textarea")
    ]);

    formControls.forEach((control) => {
        control.disabled = disabled;
    });

}