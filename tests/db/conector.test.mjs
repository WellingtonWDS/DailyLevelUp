// Chaves do conector MCP (migração 004).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, createUser } from "./db.mjs";

before(resetDatabase);

const CONNECTOR = { purpose: "connector", role: "dlu_authenticated" };
const gerar = (userId, label = "Claude") => sql(`SELECT * FROM api.create_connector_key('${label}')`, { userId })[0];
const resolver = (key) => sql(`SELECT * FROM api.connector_resolve('${key}')`, { claims: CONNECTOR });

test("gerar chave: aparece uma vez e o banco guarda só o hash", () => {
    const ana = createUser("c_ana");
    const k = gerar(ana, "Duet");
    assert.match(k.api_key, /^dlu_[0-9a-f]{64}$/);
    assert.equal(k.label, "Duet");

    const guardada = sql(`SELECT key_hash, key_hint FROM connector_keys WHERE key_id = ${k.key_id}`)[0];
    assert.notEqual(guardada.key_hash, k.api_key);
    assert.equal(guardada.key_hint, k.api_key.slice(-4));

    const lista = sql("SELECT * FROM api.connector_keys()", { userId: ana });
    assert.equal(lista.length, 1);
    assert.equal("api_key" in lista[0], false);
});

test("o servidor do conector troca a chave pelo dono; sem o 'purpose' é negado", () => {
    const bia = createUser("c_bia");
    const k = gerar(bia);
    assert.deepEqual(resolver(k.api_key), [{ user_id: bia }]);
    assert.ok(sql(`SELECT last_used_at FROM connector_keys WHERE key_id = ${k.key_id}`)[0].last_used_at);

    assert.deepEqual(resolver("dlu_" + "0".repeat(64)), []);
    // JWT de login comum (com sub) não serve para descobrir dono de chave.
    assert.throws(() => sql(`SELECT * FROM api.connector_resolve('${k.api_key}')`, { userId: bia }), /Acesso negado/);
});

test("revogar: a chave para de funcionar e só o dono revoga", () => {
    const cid = createUser("c_cid"), davi = createUser("c_davi");
    const k = gerar(cid);
    assert.throws(() => sql(`SELECT * FROM api.revoke_connector_key(${k.key_id})`, { userId: davi }), /não encontrada/);
    assert.deepEqual(resolver(k.api_key), [{ user_id: cid }]);

    sql(`SELECT * FROM api.revoke_connector_key(${k.key_id})`, { userId: cid });
    assert.deepEqual(resolver(k.api_key), []);
    assert.ok(sql("SELECT * FROM api.connector_keys()", { userId: cid })[0].revoked_at);
});

test("limite de 5 chaves ativas, nome obrigatório e login exigido", () => {
    const eva = createUser("c_eva");
    for (let i = 0; i < 5; i++) gerar(eva, `Chave ${i}`);
    assert.throws(() => gerar(eva), /5 chaves ativas/);
    assert.throws(() => gerar(createUser("c_fabio"), "  "), /de 1 a 40/);
    assert.throws(() => sql("SELECT * FROM api.create_connector_key('x')"), /não autenticado/);
});
