/**
 * ============================================================
 * Daily Level Up
 * Configurações globais
 * ============================================================
 */

export const CONFIG = {

    APP_NAME: "Daily Level Up",

    API: {
        BASE_URL: "https://api.fintria.com.br",
        TIMEOUT: 10000
    },

    // Endereço do conector MCP (pasta mcp/), mostrado no Perfil › Conta para cadastrar no Claude.
    MCP_URL: "https://api.fintria.com.br/mcp",

    AUTH: {
        TOKEN_KEY: "dlu_token",
        USER_KEY: "dlu_user"
    },

    // Caminhos relativos: o app funciona na raiz ou numa subpasta.
    ROUTES: {
        LOGIN: "./index.html",
        DASHBOARD: "./dashboard.html"
    },

    UI: {
        SUCCESS_MESSAGE_TIME: 3000,
        ERROR_MESSAGE_TIME: 5000
    }

};
