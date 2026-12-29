// Funções do banco (PostgreSQL de verdade): XP, pontos, nível, limite diário, sequência,
// escudos, recompensas e as consultas do login seguro. Rodar com `npm run test:db`.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resetDatabase, sql, raw, exec, createUser, aged } from "./db.mjs";

before(resetDatabase);

const SIMPLES = 1, COMPLEXA = 3;
const novaTarefa = (userId, weight = SIMPLES, title = "Ler um capítulo") => {
    const row = sql(`SELECT * FROM api.create_task('${title}', NULL, ${weight}, (NOW() + INTERVAL '1 day')::timestamp)`, { userId })[0];
    aged(row.task_id);
    return row;
};
const concluir = (userId, taskId) => sql(`SELECT * FROM api.complete_task(${taskId})`, { userId })[0];
const resumo = (userId) => sql("SELECT * FROM api.streak_summary()", { userId })[0];
const dashboard = (userId) => sql("SELECT * FROM api.dashboard()", { userId })[0];

// Um dia já qualificado no passado, gravado como o app faria naquele dia.
function diaQualificado(userId, diasAtras) {
    exec(`INSERT INTO user_streak_days (user_id, activity_date) VALUES (${userId}, CURRENT_DATE - ${diasAtras})`);
    sql(`SELECT game.refresh_user_streak(${userId}, CURRENT_DATE - ${diasAtras}) AS s`);
}
const darEscudos = (userId, n) => sql(`SELECT * FROM game.grant_streak_shields(${userId}, ${n}, 'ACHIEVEMENT')`)[0];

test("concluir tarefa dá XP e pontos do peso, conta no dashboard e libera a primeira conquista", () => {
    const ana = createUser("ana");
    const tarefa = novaTarefa(ana);
    assert.equal(tarefa.status, "PENDING");

    const r = concluir(ana, tarefa.task_id);
    assert.equal(r.status, "COMPLETED");
    assert.equal(r.xp_awarded, 10);
    assert.equal(r.points_awarded, 5);
    assert.equal(r.current_xp, 10);
    assert.equal(r.total_points, 5);
    assert.deepEqual(r.achievements_unlocked.map((a) => a.title), ["Primeiro Passo"]);

    const d = dashboard(ana);
    assert.equal(d.completed_today, 1);
    assert.equal(d.pending_tasks, 0);
    assert.equal(d.xp_remaining, 90);
});

test("tarefa não é concluída duas vezes nem por outra pessoa", () => {
    const ana = createUser("ana2"), bia = createUser("bia2");
    const tarefa = novaTarefa(ana);

    assert.throws(() => concluir(bia, tarefa.task_id), /não pertence ao usuário/);
    concluir(ana, tarefa.task_id);
    assert.throws(() => concluir(ana, tarefa.task_id), /já foi concluída/);
});

test("sem login (sem JWT) as funções recusam", () => {
    assert.throws(() => sql("SELECT * FROM api.create_task('Ler um capítulo', NULL, 1, NOW()::timestamp)"));
});

test("validação da tarefa: título com 3+ caracteres e prazo obrigatório", () => {
    const ana = createUser("ana3");
    assert.throws(() => novaTarefa(ana, SIMPLES, "ab"), /pelo menos 3 caracteres/);
    assert.throws(() => sql("SELECT * FROM api.create_task('Ler um capítulo', NULL, 1, NULL)", { userId: ana }), /prazo/);
});

test("100 XP sobe para o nível 2", () => {
    const ana = createUser("ana4");
    concluir(ana, novaTarefa(ana, COMPLEXA).task_id);
    const r = concluir(ana, novaTarefa(ana, COMPLEXA).task_id);

    assert.equal(r.current_xp, 100);
    assert.equal(r.previous_level, 1);
    assert.equal(r.current_level, 2);
    assert.equal(r.leveled_up, true);
});

test("limite diário de XP do nível corta o excedente, mas os pontos entram", () => {
    const ana = createUser("ana5");
    exec(`INSERT INTO xp_history (user_id, transaction_type, description, xp_amount, accumulated_xp, source_type)
          VALUES (${ana}, 'EARNED', 'teste', 495, 495, 'TASK')`);

    const r = concluir(ana, novaTarefa(ana).task_id);
    assert.equal(r.daily_xp_cap, 500);
    assert.equal(r.daily_xp_before, 495);
    assert.equal(r.xp_awarded, 5);
    assert.equal(r.points_awarded, 5);
});

test("sequência: dias seguidos somam; uma falta sem escudo recomeça", () => {
    const seguida = createUser("seq1");
    diaQualificado(seguida, 2);
    diaQualificado(seguida, 1);
    assert.equal(concluir(seguida, novaTarefa(seguida).task_id).streak.current_streak, 3);

    const faltou = createUser("seq2");
    diaQualificado(faltou, 3);
    diaQualificado(faltou, 2);
    const r = concluir(faltou, novaTarefa(faltou).task_id).streak;
    assert.equal(r.current_streak, 1);
    assert.equal(r.longest_streak, 2);
});

test("escudo cobre o dia perdido e é gasto; máximo de 3 escudos", () => {
    const ana = createUser("esc1");
    assert.deepEqual(darEscudos(ana, 5), { requested_quantity: 5, granted_quantity: 3, discarded_quantity: 2, available_shields: 3 });

    diaQualificado(ana, 3);
    diaQualificado(ana, 2);
    assert.equal(concluir(ana, novaTarefa(ana).task_id).streak.current_streak, 3);

    const s = resumo(ana);
    assert.equal(s.available_shields, 2);
    assert.equal(s.total_shields_used, 1);
    assert.equal(s.recent_days.filter((d) => d.protected).length, 1);
});

test("sequência de 3 dias dá o bônus Consistente (2%)", () => {
    const ana = createUser("bonus1");
    diaQualificado(ana, 2);
    diaQualificado(ana, 1);
    const r = concluir(ana, novaTarefa(ana, COMPLEXA).task_id);
    assert.equal(r.streak_bonus_title, "Consistente");
    assert.equal(Number(r.streak_xp_bonus_percent), 2);
    assert.equal(r.xp_awarded, 50 + r.streak_xp_bonus);
});

test("recompensa: sem pontos suficientes recusa; com pontos desconta", () => {
    const ana = createUser("rec1");
    const premio = sql("SELECT * FROM api.create_reward('Sessão de cinema', NULL, 10)", { userId: ana })[0];

    assert.throws(() => sql(`SELECT * FROM api.redeem_reward(${premio.reward_id})`, { userId: ana }), /pontos/i);

    concluir(ana, novaTarefa(ana, COMPLEXA).task_id); // 30 pontos
    const r = sql(`SELECT * FROM api.redeem_reward(${premio.reward_id})`, { userId: ana })[0];
    assert.equal(r.points_spent, 10);
    assert.equal(r.remaining_points, 20);
});

// Consultas dos fluxos do n8n (n8n/*.json) rodando no banco com a migração 002.
const consulta = (file, node) => JSON.parse(readFileSync(new URL(`../../n8n/${file}`, import.meta.url), "utf8"))
    .nodes.find((n) => n.name === node).parameters.query.replace(/;\s*$/, "");
const rodar = (file, node, params) => raw(
    consulta(file, node).replace(/\$(\d)/g, (_, i) => (params[i - 1] === null ? "NULL" : `'${String(params[i - 1]).replace(/'/g, "''")}'`))
);
const hash = (code) => sql(`SELECT encode(sha256('${code}'::bytea), 'hex') AS h`)[0].h;

test("login seguro: conta erros, zera ao acertar e acha o e-mail sem diferença de maiúsculas", () => {
    exec("INSERT INTO users (username, email, password_hash) VALUES ('Carla', 'Carla@Teste.Local', 'x')");
    assert.equal(rodar("auth-login.json", "Buscar usuário", ["carla@teste.local"])[0].username, "Carla");

    for (let i = 0; i < 5; i++) exec(consulta("auth-login.json", "Registrar falha").replace("$1", "'carla@teste.local'").replace("$2", "'1.1.1.1'"));
    assert.deepEqual(rodar("auth-login.json", "Contar tentativas", ["carla@teste.local", "1.1.1.1"]), [{ by_email: "5", by_ip: "5" }]);

    const id = rodar("auth-login.json", "Buscar usuário", ["carla@teste.local"])[0].user_id;
    exec(consulta("auth-login.json", "Registrar acesso").replace("$1", id).replace("$2", "'carla@teste.local'"));
    assert.equal(rodar("auth-login.json", "Contar tentativas", ["carla@teste.local", "1.1.1.1"])[0].by_email, "0");
});

test("troca de senha: código certo troca uma vez; errado e repetido recusam; 3 pedidos por hora", () => {
    exec("INSERT INTO users (username, email, password_hash) VALUES ('davi', 'davi@teste.local', 'antiga')");

    assert.equal(rodar("auth-forgot-password.json", "Salvar código", ["ninguem@teste.local", hash("000000")]).length, 0);
    assert.equal(rodar("auth-forgot-password.json", "Salvar código", ["davi@teste.local", hash("123456")]).length, 1);

    const trocar = (code, senha) => rodar("auth-reset-password.json", "Trocar senha", ["davi@teste.local", hash(code), senha])[0].changed === "t";
    assert.equal(trocar("999999", "nova"), false);
    assert.equal(trocar("123456", "nova"), true);
    assert.equal(trocar("123456", "outra"), false);
    assert.equal(sql("SELECT password_hash FROM users WHERE email = 'davi@teste.local'")[0].password_hash, "nova");

    rodar("auth-forgot-password.json", "Salvar código", ["davi@teste.local", hash("111111")]);
    rodar("auth-forgot-password.json", "Salvar código", ["davi@teste.local", hash("222222")]);
    assert.equal(rodar("auth-forgot-password.json", "Salvar código", ["davi@teste.local", hash("333333")]).length, 0);
});
