// Envio das notificações: lê a fila com o JWT de "push", entrega e informa o resultado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createDlu } from "../dlu.mjs";
import { sendDuePushes, startPushWorker } from "../push.mjs";

const SECRET = "segredo-de-teste-com-32-caracteres!!";
const claimsOf = (auth) => JSON.parse(Buffer.from(auth.split(".")[1], "base64url").toString());

test("entrega a fila, apaga aparelhos que sumiram e usa o JWT de push", async () => {
    const calls = [];
    const fakeFetch = async (url, init) => {
        const name = url.split("/rpc/")[1];
        calls.push({ name, body: JSON.parse(init.body), claims: claimsOf(init.headers.Authorization.slice(7)) });
        const data = name === "push_due"
            ? [{ endpoint: "https://p/1", p256dh: "k1", auth: "a1", title: "⚡ Meta", body: "Faltam 10 XP", url: "./dashboard.html#today", tag: "dlu-reminder" },
               { endpoint: "https://p/2", p256dh: "k2", auth: "a2", title: "⚡ Meta", body: "Faltam 10 XP", url: "./dashboard.html#today", tag: "dlu-reminder" },
               { endpoint: "https://p/3", p256dh: "k3", auth: "a3", title: "⚡ Meta", body: "x", url: "u", tag: "t" }]
            : [{ updated: 1, removed: 1 }];
        return new Response(JSON.stringify(data), { status: 200 });
    };
    const dlu = createDlu({ apiUrl: "https://api.exemplo", jwtSecret: SECRET, fetchImpl: fakeFetch });
    const delivered = [];
    const sender = async (sub, payload) => {
        if (sub.endpoint === "https://p/2") throw Object.assign(new Error("Gone"), { statusCode: 410 });
        if (sub.endpoint === "https://p/3") throw Object.assign(new Error("Erro"), { statusCode: 500 });
        delivered.push({ sub, payload: JSON.parse(payload) });
    };

    const r = await sendDuePushes(dlu.asService("push"), sender);
    assert.deepEqual(r, { sent: 1, gone: 1 });
    assert.deepEqual(delivered[0].sub, { endpoint: "https://p/1", keys: { p256dh: "k1", auth: "a1" } });
    assert.equal(delivered[0].payload.body, "Faltam 10 XP");
    assert.deepEqual(calls.map((c) => c.name), ["push_due", "push_result"]);
    assert.deepEqual(calls[1].body, { p_ok: ["https://p/1"], p_gone: ["https://p/2"] }, "erro 500 não apaga o aparelho");
    assert.equal(calls[0].claims.purpose, "push");
    assert.equal(calls[0].claims.sub, undefined, "não fala em nome de nenhuma pessoa");
});

test("fila vazia não chama push_result; sem chaves VAPID o envio fica desligado", async () => {
    const names = [];
    const dlu = createDlu({ apiUrl: "https://api.exemplo", jwtSecret: SECRET, fetchImpl: async (url) => {
        names.push(url.split("/rpc/")[1]);
        return new Response("[]", { status: 200 });
    } });
    assert.deepEqual(await sendDuePushes(dlu.asService("push"), async () => {}), { sent: 0, gone: 0 });
    assert.deepEqual(names, ["push_due"]);
    assert.equal(startPushWorker(dlu, {}), null);
});
