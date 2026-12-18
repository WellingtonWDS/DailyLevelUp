/**
 * Normalização dos dados que chegam da API.
 */

/**
 * Inteiro maior ou igual a zero; qualquer outro valor vira `fallback`.
 */
export function toNonNegativeInteger(value, fallback = 0) {
    const number = Number(value);

    return Number.isInteger(number) && number >= 0
        ? number
        : fallback;
}

/**
 * Data no formato YYYY-MM-DD (aceita timestamps ISO) ou null.
 */
export function toIsoDate(value) {
    if (!value) {
        return null;
    }

    const date = String(value).slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

/**
 * Identificador inteiro positivo ou null.
 */
export function toPositiveId(value) {
    const id = Number(value);

    return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Resposta de erro padrão para identificador inválido.
 */
export function invalidIdResponse(message = "Identificador inválido.") {
    return {
        success: false,
        status: 400,
        data: { message }
    };
}

/**
 * RPCs que devolvem uma única linha dentro de um array: devolve só a linha.
 */
export function firstRow(response, emptyMessage) {
    if (!response.success) {
        return response;
    }

    if (!Array.isArray(response.data) || response.data.length === 0) {
        return {
            success: false,
            status: 500,
            data: { message: emptyMessage }
        };
    }

    return {
        success: true,
        status: response.status,
        data: response.data[0]
    };
}

/**
 * RPCs que devolvem uma lista: confere que veio um array.
 */
export function rowList(response, invalidMessage) {
    if (!response.success || Array.isArray(response.data)) {
        return response;
    }

    return {
        success: false,
        status: 500,
        data: { message: invalidMessage }
    };
}
