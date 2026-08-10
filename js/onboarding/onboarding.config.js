/**
 * ============================================================
 * Daily Level Up
 * Onboarding Configuration
 * ============================================================
 */

/**
 * Identificadores dos tutoriais existentes.
 */
export const ONBOARDING_TUTORIALS =
    Object.freeze({

        INITIAL_GUIDE:
            "INITIAL_GUIDE"

    });


/**
 * Estados persistidos no banco.
 */
export const ONBOARDING_STATUS =
    Object.freeze({

        NOT_STARTED:
            "NOT_STARTED",

        IN_PROGRESS:
            "IN_PROGRESS",

        COMPLETED:
            "COMPLETED",

        SKIPPED:
            "SKIPPED"

    });


/**
 * Ações aceitas pela RPC de atualização.
 */
export const ONBOARDING_ACTIONS =
    Object.freeze({

        START:
            "START",

        STEP:
            "STEP",

        COMPLETE:
            "COMPLETE",

        SKIP:
            "SKIP"

    });


/**
 * Configuração da versão atual do Guia Inicial.
 *
 * O total de etapas poderá ser ajustado quando
 * definirmos o conteúdo definitivo do tour.
 */
export const INITIAL_GUIDE_CONFIG =
    Object.freeze({

        key:
            ONBOARDING_TUTORIALS.INITIAL_GUIDE,

        version:
            1,

        totalSteps:
            6,

        initialStep:
            1,

        initialRoute:
            "dashboard"

    });