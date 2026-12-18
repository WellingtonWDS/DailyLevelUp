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
 * O total precisa bater com INITIAL_GUIDE_STEPS
 * (conferido em tests/unit/onboarding.test.mjs).
 */
export const INITIAL_GUIDE_CONFIG =
    Object.freeze({

        key:
            ONBOARDING_TUTORIALS.INITIAL_GUIDE,

        version:
            2,

        totalSteps:
            10,

        initialStep:
            1,

        initialRoute:
            "dashboard"

    });