import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { calls, mockFetch, resetBrowser } from "../helpers/browser.mjs";
import { api, post, rpc } from "../../assets/js/api.js";

beforeEach(resetBrowser);

test("rpc faz POST em /rpc/<nome> com o token", async () => {
    localStorage.setItem("dlu_token", "abc");
    mockFetch([{ ok: 1 }]);
    const response = await rpc("tasks", { p_x: 1 });
    assert.deepEqual(response, { success: true, status: 200, data: [{ ok: 1 }] });
    assert.equal(calls[0].url, "https://api.fintria.com.br/rpc/tasks");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].headers.Authorization, "Bearer abc");
    assert.deepEqual(calls[0].body, { p_x: 1 });
});

test("sem token não manda Authorization", async () => {
    mockFetch({});
    await post("/auth/login", { email: "a@b.c" });
    assert.equal(calls[0].headers.Authorization, undefined);
});

test("success:false no corpo vira falha mesmo com HTTP 200", async () => {
    mockFetch({ success: false, message: "Senha incorreta." });
    const response = await post("/auth/login", {});
    assert.equal(response.success, false);
    assert.equal(response.data.message, "Senha incorreta.");
});

test("401 com sessão ativa limpa a sessão e volta ao login", async () => {
    localStorage.setItem("dlu_token", "vencido");
    mockFetch({ message: "JWT expired" }, 401);
    const response = await rpc("dashboard");
    assert.equal(response.status, 401);
    assert.equal(localStorage.getItem("dlu_token"), null);
    assert.equal(window.location.href, "./index.html");
});

test("401 sem sessão (login errado) não redireciona", async () => {
    mockFetch({ success: false, message: "E-mail ou senha incorretos." }, 401);
    const response = await post("/auth/login", {});
    assert.equal(response.success, false);
    assert.equal(window.location.href, "");
});

test("resposta sem JSON não quebra", async () => {
    globalThis.fetch = async () => ({ ok: true, status: 204, json: async () => { throw new SyntaxError("vazio"); } });
    assert.deepEqual(await api("/x"), { success: true, status: 204, data: {} });
});

test("falha de rede e tempo esgotado viram resposta", async () => {
    mockFetch(() => { throw new TypeError("Failed to fetch"); });
    assert.deepEqual(await rpc("tasks"), { success: false, status: 0, data: { message: "Erro ao conectar com o servidor." } });

    mockFetch(() => { throw Object.assign(new Error("aborted"), { name: "AbortError" }); });
    assert.equal((await rpc("tasks")).status, 408);
});
