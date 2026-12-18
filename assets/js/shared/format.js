/**
 * Formatação e escape de texto usados por todas as telas.
 */

const NUMBER_FORMAT = new Intl.NumberFormat("pt-BR");

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
});

const HTML_ESCAPES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
};

/**
 * Escapa um valor para entrar com segurança em templates HTML.
 */
export function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/**
 * Número no padrão brasileiro (1.234). Valores inválidos viram 0.
 */
export function formatNumber(value) {
    return NUMBER_FORMAT.format(Number(value) || 0);
}

/**
 * Data e hora no padrão brasileiro (31/12/2026, 18:30).
 */
export function formatDateTime(value, emptyText = "—") {
    if (!value) {
        return emptyText;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Data inválida"
        : DATE_TIME_FORMAT.format(date);
}

/**
 * Limita um percentual entre 0 e 100.
 */
export function clampPercentage(value) {
    return Math.min(Math.max(Number(value) || 0, 0), 100);
}

const PERCENT_FORMAT = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/**
 * Percentual no padrão brasileiro: 42,5%.
 */
export function formatPercent(value) {
    return `${PERCENT_FORMAT.format(Number(value) || 0)}%`;
}
