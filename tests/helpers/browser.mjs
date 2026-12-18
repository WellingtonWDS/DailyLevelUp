// Simula o mínimo do navegador (localStorage, window.location e fetch) para testar no Node.

const store = new Map();

globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear()
};

globalThis.window = { location: { href: "" } };

/** Chamadas feitas ao fetch falso: { url, method, headers, body }. */
export const calls = [];

/**
 * Faz o próximo fetch responder com `body` e `status`.
 * Passe uma função para simular erro de rede.
 */
export function mockFetch(body, status = 200) {
    globalThis.fetch = async (url, options = {}) => {
        calls.push({
            url,
            method: options.method,
            headers: options.headers,
            body: options.body ? JSON.parse(options.body) : undefined
        });

        if (typeof body === "function") {
            return body();
        }

        return {
            ok: status >= 200 && status < 300,
            status,
            json: async () => body
        };
    };
}

export function resetBrowser() {
    store.clear();
    calls.length = 0;
    window.location.href = "";
}

/** JWT sem assinatura válida, só com o payload (o front não confere a assinatura). */
export function fakeJwt(payload) {
    return `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.y`;
}
