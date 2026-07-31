/**
 * Abas disponíveis na página Perfil.
 */
export const PROFILE_TABS = Object.freeze({
    OVERVIEW: "overview",
    ACHIEVEMENTS: "achievements",
    PROGRESSION: "progression",
    ACCOUNT: "account"
});


/**
 * Valores válidos das abas.
 */
const PROFILE_TAB_VALUES =
    new Set(
        Object.values(
            PROFILE_TABS
        )
    );


/**
 * Retorna uma aba válida.
 */
export function resolveProfileTab(
    tabName
) {

    return PROFILE_TAB_VALUES.has(
        tabName
    )
        ? tabName
        : PROFILE_TABS.OVERVIEW;

}