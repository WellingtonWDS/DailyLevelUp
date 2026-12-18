/**
 * ============================================================
 * Daily Level Up
 * Onboarding Controller
 * ============================================================
 */

import {
    getCurrentRoute,
    navigateTo,
    ROUTE_RENDERED_EVENT
} from "../router.js";

import {
    completeInitialGuide,
    getInitialGuideStatus,
    restartInitialGuide,
    saveInitialGuideStep,
    skipInitialGuide,
    startInitialGuide
} from "../services/onboarding.service.js";

import {
    INITIAL_GUIDE_CONFIG,
    ONBOARDING_STATUS
} from "./onboarding.config.js";

import {
    getInitialGuideStep,
    INITIAL_GUIDE_STEPS
} from "./initial-guide.steps.js";

import {
    hideOnboardingTour,
    showOnboardingStep
} from "../ui/onboarding-tour.ui.js";

import {
    confirmAction
} from "../ui/confirm.ui.js";


let onboardingState = null;

let onboardingActive = false;

let onboardingBusy = false;


/**
 * Aguarda uma rota terminar de renderizar.
 */
function waitForRouteRendered(
    routeName
) {

    return new Promise(
        (resolve, reject) => {

            const handleRouteRendered =
                (event) => {

                    if (
                        event.detail?.routeName !==
                        routeName
                    ) {
                        return;
                    }

                    window.removeEventListener(
                        ROUTE_RENDERED_EVENT,
                        handleRouteRendered
                    );

                    if (
                        event.detail?.success ===
                        false
                    ) {

                        reject(
                            event.detail?.error ??
                            new Error(
                                `Não foi possível abrir a rota ${routeName}.`
                            )
                        );

                        return;

                    }

                    resolve(
                        event.detail
                    );

                };

            window.addEventListener(
                ROUTE_RENDERED_EVENT,
                handleRouteRendered
            );

        }
    );

}


/**
 * Garante que a rota da etapa esteja aberta.
 */
async function ensureStepRoute(
    routeName
) {

    if (
        getCurrentRoute() ===
        routeName
    ) {
        return;
    }

    const routePromise =
        waitForRouteRendered(
            routeName
        );

    await navigateTo(
        routeName
    );

    await routePromise;

}


/**
 * Retorna a quantidade real de etapas.
 */
function getTotalSteps() {

    return INITIAL_GUIDE_STEPS.length;

}


/**
 * Exibe uma etapa persistida.
 */
async function renderCurrentStep() {

    if (
        !onboardingState ||
        !onboardingActive
    ) {
        return;
    }

    const step =
        getInitialGuideStep(
            onboardingState.current_step
        );

    await ensureStepRoute(
        step.route
    );

    await showOnboardingStep({
        ...step,

        totalSteps:
            getTotalSteps(),

        onPrevious:
            handlePreviousStep,

        onNext:
            handleNextStep,

        onSkip:
            handleSkipGuide
    });

}


/**
 * Volta uma etapa.
 */
async function handlePreviousStep() {

    if (
        onboardingBusy ||
        !onboardingState ||
        onboardingState.current_step <= 1
    ) {
        return;
    }

    onboardingBusy =
        true;

    try {

        const previousStep =
            onboardingState.current_step -
            1;

        const stepDefinition =
            getInitialGuideStep(
                previousStep
            );

        const response =
            await saveInitialGuideStep({
                currentStep:
                    previousStep,

                lastRoute:
                    stepDefinition.route
            });

        if (!response.success) {

            throw new Error(
                response.data?.message ||
                "Não foi possível voltar a etapa do tutorial."
            );

        }

        onboardingState =
            response.data;

        await renderCurrentStep();

    } catch (error) {

        console.error(
            "Erro ao voltar etapa do Guia Inicial:",
            error
        );

    } finally {

        onboardingBusy =
            false;

    }

}


/**
 * Avança ou conclui o tutorial.
 */
async function handleNextStep() {

    if (
        onboardingBusy ||
        !onboardingState
    ) {
        return;
    }

    onboardingBusy =
        true;

    try {

        const currentStep =
            getInitialGuideStep(
                onboardingState.current_step
            );

        if (
            currentStep.isFinal ===
            true
        ) {

            const response =
                await completeInitialGuide({
                    lastRoute:
                        currentStep.route
                });

            if (!response.success) {

                throw new Error(
                    response.data?.message ||
                    "Não foi possível concluir o tutorial."
                );

            }

            onboardingState =
                response.data;

            onboardingActive =
                false;

            hideOnboardingTour();

            return;

        }

        const nextStep =
            onboardingState.current_step +
            1;

        const nextDefinition =
            getInitialGuideStep(
                nextStep
            );

        const response =
            await saveInitialGuideStep({
                currentStep:
                    nextStep,

                lastRoute:
                    nextDefinition.route
            });

        if (!response.success) {

            throw new Error(
                response.data?.message ||
                "Não foi possível avançar o tutorial."
            );

        }

        onboardingState =
            response.data;

        await renderCurrentStep();

    } catch (error) {

        console.error(
            "Erro ao avançar o Guia Inicial:",
            error
        );

    } finally {

        onboardingBusy =
            false;

    }

}


/**
 * Confirma e registra o abandono do tutorial.
 */
async function handleSkipGuide() {

    if (
        onboardingBusy ||
        !onboardingState
    ) {
        return;
    }

    const confirmed =
        await confirmAction({
            title:
                "Pular o Guia Inicial?",

            message:
                "Você poderá rever este tutorial futuramente no Manual da Guilda.",

            confirmText:
                "Pular tutorial",

            cancelText:
                "Continuar tutorial",

            icon:
                "alertTriangle",

            variant:
                "danger"
        });

    if (!confirmed) {
        return;
    }

    onboardingBusy =
        true;

    try {

        const currentStep =
            getInitialGuideStep(
                onboardingState.current_step
            );

        const response =
            await skipInitialGuide({
                currentStep:
                    onboardingState.current_step,

                lastRoute:
                    currentStep.route
            });

        if (!response.success) {

            throw new Error(
                response.data?.message ||
                "Não foi possível pular o tutorial."
            );

        }

        onboardingState =
            response.data;

        onboardingActive =
            false;

        hideOnboardingTour();

    } catch (error) {

        console.error(
            "Erro ao pular o Guia Inicial:",
            error
        );

    } finally {

        onboardingBusy =
            false;

    }

}


/**
 * Inicia ou retoma o Guia Inicial.
 */
export async function initializeOnboarding() {

    if (
        onboardingActive ||
        onboardingBusy
    ) {
        return;
    }

    onboardingBusy =
        true;

    try {

        const statusResponse =
            await getInitialGuideStatus();

        if (!statusResponse.success) {

            console.error(
                "Não foi possível consultar o Guia Inicial:",
                statusResponse.data
            );

            return;

        }

        onboardingState =
            statusResponse.data;

        if (
            onboardingState.status ===
                ONBOARDING_STATUS.COMPLETED ||
            onboardingState.status ===
                ONBOARDING_STATUS.SKIPPED
        ) {
            return;
        }

        if (
            onboardingState.status ===
            ONBOARDING_STATUS.NOT_STARTED
        ) {

            const startResponse =
                await startInitialGuide({
                    currentStep:
                        INITIAL_GUIDE_CONFIG.initialStep,

                    lastRoute:
                        INITIAL_GUIDE_CONFIG.initialRoute
                });

            if (!startResponse.success) {

                throw new Error(
                    startResponse.data?.message ||
                    "Não foi possível iniciar o Guia Inicial."
                );

            }

            onboardingState =
                startResponse.data;

        }

        onboardingActive =
            true;

    } catch (error) {

        console.error(
            "Erro ao inicializar o Guia Inicial:",
            error
        );

        onboardingActive =
            false;

        return;

    } finally {

        onboardingBusy =
            false;

    }

    try {

        await renderCurrentStep();

    } catch (error) {

        console.error(
            "Erro ao exibir o Guia Inicial:",
            error
        );

        hideOnboardingTour();

        onboardingActive =
            false;

    }

}

/**
 * Reinicia e abre imediatamente o Guia Inicial.
 *
 * Será usado pelo Manual da Guilda e pela aba Conta.
 */
export async function restartAndOpenInitialGuide() {

    if (onboardingBusy) {

        return {
            success: false,
            data: {
                message:
                    "O Guia Inicial já está processando outra ação."
            }
        };

    }

    onboardingBusy =
        true;

    try {

        hideOnboardingTour();

        onboardingActive =
            false;

        const restartResponse =
            await restartInitialGuide();

        if (!restartResponse.success) {

            throw new Error(
                restartResponse.data?.message ||
                "Não foi possível reiniciar o Guia Inicial."
            );

        }

        onboardingState =
            restartResponse.data;

        const startResponse =
            await startInitialGuide({
                currentStep:
                    INITIAL_GUIDE_CONFIG.initialStep,

                lastRoute:
                    INITIAL_GUIDE_CONFIG.initialRoute
            });

        if (!startResponse.success) {

            throw new Error(
                startResponse.data?.message ||
                "Não foi possível iniciar novamente o Guia Inicial."
            );

        }

        onboardingState =
            startResponse.data;

        onboardingActive =
            true;

    } catch (error) {

        console.error(
            "Erro ao reiniciar o Guia Inicial:",
            error
        );

        onboardingState =
            null;

        onboardingActive =
            false;

        return {
            success:
                false,

            data: {
                message:
                    error.message ||
                    "Não foi possível reiniciar o Guia Inicial."
            }
        };

    } finally {

        onboardingBusy =
            false;

    }

    try {

        await renderCurrentStep();

        return {
            success:
                true,

            data:
                onboardingState
        };

    } catch (error) {

        console.error(
            "Erro ao exibir o Guia Inicial reiniciado:",
            error
        );

        hideOnboardingTour();

        onboardingActive =
            false;

        return {
            success:
                false,

            data: {
                message:
                    error.message ||
                    "O Guia Inicial foi reiniciado, mas não pôde ser exibido."
            }
        };

    }

}