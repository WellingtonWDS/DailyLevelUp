// Fluxos do n8n (pasta n8n/): ligações válidas, nenhum nó solto, código que compila,
// respostas com status certo e nada sensível dentro dos arquivos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const FOLDER = new URL("../../n8n/", import.meta.url);
const AsyncFunction = (async () => {}).constructor;
const files = readdirSync(FOLDER).filter((file) => file.endsWith(".json"));

const load = (file) => {
    const text = readFileSync(new URL(file, FOLDER), "utf8");
    return { text, flow: JSON.parse(text) };
};

test("há fluxos na pasta", () => assert.deepEqual(files.sort(), ["auth-login.json", "auth-register.json"]));

for (const file of files) {
    test(`fluxo ${file}`, () => {
        const { text, flow } = load(file);
        const names = new Set(flow.nodes.map((n) => n.name));

        assert.equal(names.size, flow.nodes.length, "nomes de nós repetidos");
        assert.equal(new Set(flow.nodes.map((n) => n.id)).size, flow.nodes.length, "ids repetidos");

        for (const [from, { main }] of Object.entries(flow.connections)) {
            assert.ok(names.has(from), `ligação sai de nó inexistente: ${from}`);
            for (const target of main.flat()) assert.ok(names.has(target.node), `ligação para nó inexistente: ${target.node}`);
        }

        const receiving = new Set(Object.values(flow.connections).flatMap((c) => c.main.flat().map((t) => t.node)));
        for (const n of flow.nodes) {
            if (n.type !== "n8n-nodes-base.webhook") assert.ok(receiving.has(n.name), `nó solto: ${n.name}`);
        }

        // Todo caminho termina numa resposta ao webhook: nenhum nó sem saída que não seja resposta.
        for (const n of flow.nodes) {
            const out = flow.connections[n.name]?.main.flat() ?? [];
            if (n.type !== "n8n-nodes-base.respondToWebhook") assert.ok(out.length, `caminho sem resposta após: ${n.name}`);
        }

        for (const n of flow.nodes.filter((x) => x.type === "n8n-nodes-base.code")) {
            assert.doesNotThrow(() => new AsyncFunction("$json", "$input", "$", "require", n.parameters.jsCode), n.name);
            assert.ok(!/throw new Error/.test(n.parameters.jsCode), `${n.name}: erro lançado vira 500 genérico; responda com mensagem`);
        }

        // Parâmetros SQL em array: com texto separado por vírgula, uma vírgula no valor quebraria a consulta.
        for (const n of flow.nodes.filter((x) => x.type === "n8n-nodes-base.postgres")) {
            assert.match(n.parameters.options.queryReplacement, /^=\{\{ \[.*\] \}\}$/, n.name);
        }

        assert.ok(!flow.pinData, "pinData guarda dados de teste (e-mail, senha, IP)");
        assert.ok(!flow.nodes.some((n) => n.credentials), "credenciais não vão no arquivo");
        assert.ok(!/[0-9a-f]{64}/.test(text), "parece haver uma chave no arquivo");
    });
}

test("login: mesma mensagem para e-mail inexistente e senha errada, e token com validade", () => {
    const { flow } = load("auth-login.json");
    const byName = Object.fromEntries(flow.nodes.map((n) => [n.name, n]));

    assert.equal(byName["Credenciais inválidas"].parameters.options.responseCode, 401);
    assert.match(byName["Conferir senha"].parameters.jsCode, /DUMMY_HASH/);
    assert.match(byName["Gerar JWT"].parameters.claimsJson, /exp:/);
    assert.match(byName["Gerar JWT"].parameters.claimsJson, /role: "dlu_authenticated"/);
    assert.equal(byName["Gerar JWT"].onError, "continueErrorOutput");
    assert.ok(!JSON.stringify(flow).includes("Nenhum usuário foi encontrado"));
});

test("cadastro: 201 ao criar, 409 se já existe e sem token na resposta", () => {
    const { flow } = load("auth-register.json");
    const byName = Object.fromEntries(flow.nodes.map((n) => [n.name, n]));

    assert.equal(byName["Responder criado"].parameters.options.responseCode, 201);
    assert.equal(byName["Já cadastrado"].parameters.options.responseCode, 409);
    assert.equal(byName["Criar usuário"].onError, "continueErrorOutput");
    assert.ok(!byName["Responder criado"].parameters.responseBody.includes("token"));
    assert.ok(!byName["Responder criado"].parameters.responseBody.includes("password"));
});

// Executa um nó de código fora do n8n, com `$json` e `$()` simulados.
async function runCode(file, nodeName, $json, refs = {}) {
    const node = load(file).flow.nodes.find((n) => n.name === nodeName);
    const fn = new AsyncFunction("$json", "$", "require", node.parameters.jsCode);
    const $ = (name) => ({ first: () => ({ json: refs[name] }) });
    const [result] = await fn($json, $, () => ({ compare: async (a, b) => a === "certa" && b === "hash-real" }));
    return result.json;
}

test("cadastro: validação da entrada", async () => {
    const check = (body) => runCode("auth-register.json", "Validar entrada", { body });

    assert.deepEqual(await check({ username: "  ana ", email: " Ana@Email.COM ", password: "12345678" }),
        { valid: true, message: null, username: "ana", email: "ana@email.com", password: "12345678" });
    assert.equal((await check({})).message, "O nome de usuário é obrigatório.");
    assert.equal((await check({ username: "ab", email: "a@b.co", password: "12345678" })).valid, false);
    assert.equal((await check({ username: "ana", email: "sem-arroba", password: "12345678" })).message, "Informe um e-mail válido.");
    assert.equal((await check({ username: "ana", email: "a@b.co", password: "1234567" })).valid, false);
    assert.equal((await check({ username: "ana", email: "a@b.co", password: "x".repeat(73) })).valid, false);
    assert.equal((await check(undefined)).valid, false);
});

test("cadastro: mensagem de duplicidade", async () => {
    const run = (row) => runCode("auth-register.json", "Montar resultado", row);
    assert.deepEqual(await run({ username_exists: false, email_exists: false }), { available: true, message: null });
    assert.equal((await run({ username_exists: true, email_exists: false })).message, "Este nome de usuário já está em uso.");
    assert.equal((await run({ username_exists: true, email_exists: true })).message, "O nome de usuário e o e-mail já estão em uso.");
});

test("login: validação e conferência da senha", async () => {
    assert.equal((await runCode("auth-login.json", "Validar entrada", { body: { email: "" } })).valid, false);
    assert.equal((await runCode("auth-login.json", "Validar entrada", { body: { email: " A@B.CO ", password: "x" } })).email, "a@b.co");

    const confere = (user, password) => runCode("auth-login.json", "Conferir senha", user, { "Validar entrada": { password } });
    const user = { user_id: 7, username: "ana", email: "a@b.co", password_hash: "hash-real", current_level: "3", current_xp: null };

    assert.deepEqual(await confere(user, "certa"), {
        authenticated: true, message: "E-mail ou senha incorretos.", user_id: 7, username: "ana", email: "a@b.co", current_level: 3, current_xp: 0
    });
    assert.equal((await confere(user, "errada")).authenticated, false);
    assert.equal((await confere({}, "certa")).authenticated, false);
});
