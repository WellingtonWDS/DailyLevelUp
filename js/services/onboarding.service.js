/**
 * ============================================================
 * Daily Level Up
 * Onboarding Service
 * ============================================================
 */

import * as API from "../api.js";

import {
    INITIAL_GUIDE_CONFIG,
    ONBOARDING_ACTIONS,
    ONBOARDING_STATUS
} from "../onboarding/onboarding.config.js";


/**
 * Normaliza um número inteiro positivo.
 */
function normalizePositiveInteger(
    value,
    fallback
) {

    const normalizedValue =
        Number(value);

    if (
        !Number.isInteger(normalizedValue) ||
        normalizedValue < 1
    ) {

        return fallback;

    }

    return normalizedValue;

}


/**
 * Normaliza uma string não vazia.
 */
function normalizeNonEmptyString(
    value,
    fallback
) {

    const normalizedValue =
        String(
            value ?? ""
        ).trim();

    return normalizedValue ||
        fallback;

}


/**
 * Normaliza uma data retornada pela API.
 */
function normalizeTimestamp(
    value
) {

    if (!value) {
        return null;
    }

    return String(value);

}


/**
 * Verifica se o status recebido é reconhecido.
 */
function normalizeStatus(
    value
) {

    const normalizedStatus =
        String(
            value ?? ""
        )
            .trim()
            .toUpperCase();

    const validStatuses =
        Object.values(
            ONBOARDING_STATUS
        );

    return validStatuses.includes(
        normalizedStatus
    )
        ? normalizedStatus
        : ONBOARDING_STATUS.NOT_STARTED;

}


/**
 * Normaliza o estado do onboarding.
 */
function normalizeOnboardingState(
    state
) {

    const totalSteps =
        normalizePositiveInteger(
            state?.total_steps,
            INITIAL_GUIDE_CONFIG.totalSteps
        );

    const currentStep =
        Math.min(
            normalizePositiveInteger(
                state?.current_step,
                INITIAL_GUIDE_CONFIG.initialStep
            ),
            totalSteps
        );

    const status =
        normalizeStatus(
            state?.status
        );

    return {
        tutorial_key:
            normalizeNonEmptyString(
                state?.tutorial_key,
                INITIAL_GUIDE_CONFIG.key
            ),

        tutorial_version:
            normalizePositiveInteger(
                state?.tutorial_version,
                INITIAL_GUIDE_CONFIG.version
            ),

        status,

        current_step:
            currentStep,

        total_steps:
            totalSteps,

        last_route:
            normalizeNonEmptyString(
                state?.last_route,
                INITIAL_GUIDE_CONFIG.initialRoute
            ),

        started_at:
            normalizeTimestamp(
                state?.started_at
            ),

        completed_at:
            normalizeTimestamp(
                state?.completed_at
            ),

        skipped_at:
            normalizeTimestamp(
                state?.skipped_at
            ),

        created_at:
            normalizeTimestamp(
                state?.created_at
            ),

        updated_at:
            normalizeTimestamp(
                state?.updated_at
            ),

        should_start:
            state?.should_start === true ||
            status ===
                ONBOARDING_STATUS.NOT_STARTED,

        should_resume:
            state?.should_resume === true ||
            status ===
                ONBOARDING_STATUS.IN_PROGRESS
    };

}


/**
 * Extrai a primeira linha retornada por uma RPC
 * declarada como RETURNS TABLE.
 */
function getRpcFirstRow(
    response
) {

    if (
        !Array.isArray(
            response?.data
        ) ||
        response.data.length === 0
    ) {

        return null;

    }

    return response.data[0];

}


/**
 * Consulta o estado atual do Guia Inicial.
 *
 * Na primeira consulta, a RPC cria automaticamente
 * o estado NOT_STARTED para o usuário autenticado.
 */
export async function getInitialGuideStatus() {

    const response =
        await API.api(
            "/rpc/onboarding_status",
            {
                method:
                    "POST",

                body:
                    JSON.stringify({
                        p_tutorial_key:
                            INITIAL_GUIDE_CONFIG.key,

                        p_total_steps:
                            INITIAL_GUIDE_CONFIG.totalSteps,

                        p_tutorial_version:
                            INITIAL_GUIDE_CONFIG.version
                    })
            }
        );

    if (!response.success) {
        return response;
    }

    const state =
        getRpcFirstRow(
            response
        );

    if (!state) {

        return {
            success:
                false,

            status:
                500,

            data: {
                message:
                    "A API não retornou o estado do Guia Inicial."
            }
        };

    }

    return {
        success:
            true,

        status:
            response.status,

        data:
            normalizeOnboardingState(
                state
            )
    };

}


/**
 * Atualiza o progresso do Guia Inicial.
 */
async function updateInitialGuide({
    action,
    currentStep,
    lastRoute
}) {

    const normalizedAction =
        String(
            action ?? ""
        )
            .trim()
            .toUpperCase();

    if (
        !Object.values(
            ONBOARDING_ACTIONS
        ).includes(
            normalizedAction
        )
    ) {

        return {
            success:
                false,

            status:
                400,

            data: {
                message:
                    "A ação informada para o Guia Inicial é inválida."
            }
        };

    }

    const normalizedStep =
        Math.min(
            normalizePositiveInteger(
                currentStep,
                INITIAL_GUIDE_CONFIG.initialStep
            ),
            INITIAL_GUIDE_CONFIG.totalSteps
        );

    const normalizedRoute =
        normalizeNonEmptyString(
            lastRoute,
            INITIAL_GUIDE_CONFIG.initialRoute
        )
            .toLowerCase();

    const response =
        await API.api(
            "/rpc/update_onboarding_progress",
            {
                method:
                    "POST",

                body:
                    JSON.stringify({
                        p_tutorial_key:
                            INITIAL_GUIDE_CONFIG.key,

                        p_action:
                            normalizedAction,

                        p_current_step:
                            normalizedStep,

                        p_total_steps:
                            INITIAL_GUIDE_CONFIG.totalSteps,

                        p_last_route:
                            normalizedRoute,

                        p_tutorial_version:
                            INITIAL_GUIDE_CONFIG.version
                    })
            }
        );

    if (!response.success) {
        return response;
    }

    const state =
        getRpcFirstRow(
            response
        );

    if (!state) {

        return {
            success:
                false,

            status:
                500,

            data: {
                message:
                    "A API não retornou o progresso atualizado do Guia Inicial."
            }
        };

    }

    return {
        success:
            true,

        status:
            response.status,

        data:
            normalizeOnboardingState(
                state
            )
    };

}


/**
 * Inicia o Guia Inicial.
 */
export async function startInitialGuide({
    currentStep =
        INITIAL_GUIDE_CONFIG.initialStep,

    lastRoute =
        INITIAL_GUIDE_CONFIG.initialRoute
} = {}) {

    return updateInitialGuide({
        action:
            ONBOARDING_ACTIONS.START,

        currentStep,

        lastRoute
    });

}


/**
 * Salva uma etapa do Guia Inicial.
 */
export async function saveInitialGuideStep({
    currentStep,
    lastRoute
}) {

    return updateInitialGuide({
        action:
            ONBOARDING_ACTIONS.STEP,

        currentStep,

        lastRoute
    });

}


/**
 * Marca o Guia Inicial como concluído.
 */
export async function completeInitialGuide({
    lastRoute =
        INITIAL_GUIDE_CONFIG.initialRoute
} = {}) {

    return updateInitialGuide({
        action:
            ONBOARDING_ACTIONS.COMPLETE,

        currentStep:
            INITIAL_GUIDE_CONFIG.totalSteps,

        lastRoute
    });

}


/**
 * Marca o Guia Inicial como pulado.
 */
export async function skipInitialGuide({
    currentStep =
        INITIAL_GUIDE_CONFIG.initialStep,

    lastRoute =
        INITIAL_GUIDE_CONFIG.initialRoute
} = {}) {

    return updateInitialGuide({
        action:
            ONBOARDING_ACTIONS.SKIP,

        currentStep,

        lastRoute
    });

}


/**
 * Reinicia o Guia Inicial.
 */
export async function restartInitialGuide() {

    const response =
        await API.api(
            "/rpc/restart_onboarding",
            {
                method:
                    "POST",

                body:
                    JSON.stringify({
                        p_tutorial_key:
                            INITIAL_GUIDE_CONFIG.key,

                        p_total_steps:
                            INITIAL_GUIDE_CONFIG.totalSteps,

                        p_tutorial_version:
                            INITIAL_GUIDE_CONFIG.version
                    })
            }
        );

    if (!response.success) {
        return response;
    }

    const state =
        getRpcFirstRow(
            response
        );

    if (!state) {

        return {
            success:
                false,

            status:
                500,

            data: {
                message:
                    "A API não retornou o estado reiniciado do Guia Inicial."
            }
        };

    }

    return {
        success:
            true,

        status:
            response.status,

        data:
            normalizeOnboardingState(
                state
            )
    };

}