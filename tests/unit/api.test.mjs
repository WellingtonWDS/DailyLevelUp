import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { calls, mockFetch, resetBrowser } from "../helpers/browser.mjs";
import { api, post, rpc, forgetReads } from "../../assets/js/api.js";

beforeEach(() => { resetBrowser(); forgetReads(); });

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

test("leitura igual feita junto ou logo depois reaproveita a resposta, cada uma com a sua cópia", async () => {
    mockFetch([{ n: 1 }]);
    const [a, b] = await Promise.all([rpc("today"), rpc("today")]);
    const c = await rpc("today");
    assert.equal(calls.length, 1);
    assert.deepEqual(c.data, [{ n: 1 }]);
    a.data[0].n = 99;
    assert.equal(b.data[0].n, 1, "uma tela mexer nos dados não muda os da outra");
    await rpc("today", { p_x: 1 });
    assert.equal(calls.length, 2, "parâmetros diferentes são outra leitura");
});

test("gravação apaga as leituras guardadas; erro e função fora da lista nunca são guardados", async () => {
    mockFetch([{ n: 1 }]);
    await rpc("tasks");
    await rpc("complete_task", { p_task_id: 1 });
    await rpc("tasks");
    assert.equal(calls.filter((c) => c.url.endsWith("/tasks")).length, 2);

    mockFetch({ message: "fora" }, 500);
    await rpc("dashboard");
    mockFetch([{ ok: 1 }]);
    assert.equal((await rpc("dashboard")).success, true, "a falha não ficou guardada");

    await rpc("algo_novo");
    await rpc("algo_novo");
    assert.equal(calls.filter((c) => c.url.endsWith("/algo_novo")).length, 2);
});
