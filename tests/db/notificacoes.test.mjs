// Migração 009: notificações (inscrição do aparelho, preferências e fila do envio).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, sql, exec, createUser } from "./db.mjs";

before(() => {
    resetDatabase();
    exec("SELECT game.configure_push('PUBKEY-de-teste')");
});

const SENDER = { claims: { role: "dlu_authenticated", purpose: "push" } };
const ENDPOINT = (n) => `https://push.exemplo.com/send/${n}`;
const P256 = "B".repeat(87);
const inscrever = (userId, n) => sql(`SELECT * FROM api.save_push_subscription('${ENDPOINT(n)}', '${P256}', 'auth-1234567', 'teste')`, { userId })[0];
const config = (userId) => sql("SELECT * FROM api.push_config()", { userId })[0];
const fila = (hora) => sql(`SELECT * FROM game.push_due_users((CURRENT_DATE + TIME '${hora}')::timestamp) ORDER BY user_id, kind`);

test("inscrever, configurar e remover o aparelho", () => {
    const ana = createUser("n_ana");
    let c = config(ana);
    assert.deepEqual(c, { public_key: "PUBKEY-de-teste", enabled: true, reminder_hour: 19, night_warning: true, devices: 0, weekly_summary: true });

    assert.equal(inscrever(ana, 1).devices, 1);
    assert.equal(inscrever(ana, 1).devices, 1, "o mesmo aparelho não duplica");
    assert.throws(() => sql(`SELECT * FROM api.save_push_subscription('http://x', '${P256}', 'auth-1234567')`, { userId: ana }), /inválida/);

    // Outra pessoa entra no mesmo aparelho: a inscrição passa para ela.
    const bia = createUser("n_bia");
    inscrever(bia, 1);
    assert.equal(config(ana).devices, 0);
    assert.equal(config(bia).devices, 1);

    assert.deepEqual(sql("SELECT * FROM api.set_reminders(true, 8, false)", { userId: ana })[0], { enabled: true, reminder_hour: 8, night_warning: false, weekly_summary: true });
    assert.throws(() => sql("SELECT * FROM api.set_reminders(true, 22, true)", { userId: ana }), /entre 6 h e 20 h/);
    assert.equal(sql(`SELECT * FROM api.delete_push_subscription('${ENDPOINT(1)}')`, { userId: bia })[0].devices, 0);
    assert.throws(() => sql("SELECT * FROM api.push_config()"), /./, "sem login não lê");
});

test("fila: lembrete no horário escolhido e aviso noturno com sequência em risco", () => {
    const caio = createUser("n_caio");
    inscrever(caio, 10);
    sql("SELECT * FROM api.set_reminders(true, 9, true)", { userId: caio });
    exec(`INSERT INTO active_tasks (user_id, title, weight_id, due_date, status) VALUES (${caio}, 'Ler', 1, CURRENT_DATE + TIME '20:00', 'PENDING')`);

    const meus = (hora) => fila(hora).filter((r) => r.user_id === caio);
    assert.deepEqual(meus("08:30"), [], "antes do horário");
    const lembrete = meus("09:05");
    assert.equal(lembrete.length, 1);
    assert.equal(lembrete[0].kind, "REMINDER");
    assert.match(lembrete[0].body, /Faltam 10 XP para a meta\. 1 tarefa vence para hoje\./);

    assert.deepEqual(meus("21:30"), [], "sem sequência não há aviso noturno");
    exec(`UPDATE user_streaks SET current_streak = 5, longest_streak = GREATEST(longest_streak, 5) WHERE user_id = ${caio}`);
    exec(`INSERT INTO user_streaks (user_id, current_streak, longest_streak) SELECT ${caio}, 5, 5 WHERE NOT EXISTS (SELECT 1 FROM user_streaks WHERE user_id = ${caio})`);
    const noite = meus("21:30");
    assert.equal(noite[0].kind, "NIGHT");
    assert.match(noite[0].title, /sequência de 5 dias/);

    // Já enviado hoje: não volta para a fila.
    exec(`INSERT INTO push_log (user_id, kind, sent_date) VALUES (${caio}, 'REMINDER', CURRENT_DATE)`);
    assert.deepEqual(meus("10:00"), []);

    // Desligado: nada.
    sql("SELECT * FROM api.set_reminders(false, 9, true)", { userId: caio });
    assert.deepEqual(meus("21:30"), []);
});

test("só o envio do conector lê a fila; sai uma vez e limpa aparelhos que sumiram", () => {
    assert.throws(() => sql("SELECT * FROM api.push_due()"), /Acesso negado/);
    assert.throws(() => sql("SELECT * FROM api.push_result()", { claims: { role: "dlu_authenticated", purpose: "connector" } }), /Acesso negado/);

    const davi = createUser("n_davi");
    inscrever(davi, 20);
    inscrever(davi, 21);
    const agora = sql("SELECT * FROM game.push_due_users()").filter((r) => r.user_id === davi);
    const primeira = sql("SELECT * FROM api.push_due()", SENDER).filter((r) => r.endpoint.startsWith(ENDPOINT(2)));
    assert.equal(primeira.length, agora.length * 2, "uma mensagem por aparelho");
    assert.deepEqual(sql("SELECT * FROM api.push_due()", SENDER).filter((r) => r.endpoint.startsWith(ENDPOINT(2))), [], "não repete");

    assert.deepEqual(sql(`SELECT * FROM api.push_result(ARRAY['${ENDPOINT(20)}'], ARRAY['${ENDPOINT(21)}'])`, SENDER)[0], { updated: 1, removed: 1 });
    assert.equal(config(davi).devices, 1);
});
