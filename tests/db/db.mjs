// Banco de teste: recria do zero com 001_base + configuração + migrações e roda SQL pelo psql.
// Conexão pelas variáveis padrão do psql (PGHOST, PGPORT, PGUSER...). Banco: dlu_test.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const ROOT = new URL("../../database/", import.meta.url);
export const DB = process.env.DLU_TEST_DB || "dlu_test";

const psql = (args, input) => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", ...args], {
    input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"]
});

// O 001_base vem do PostgreSQL 17; a linha abaixo não existe no 16 e não muda nada nos testes.
const read = (file) => readFileSync(new URL(file, ROOT), "utf8").replace(/^SET transaction_timeout = 0;$/m, "");

export function resetDatabase() {
    psql(["-d", "postgres", "-c", `DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`]);
    psql(["-d", "postgres", "-c", `CREATE DATABASE ${DB}`]);
    // Igual ao banco da VPS: o "hoje" das funções é o dia de Brasília.
    psql(["-d", "postgres", "-c", `ALTER DATABASE ${DB} SET timezone = 'America/Sao_Paulo'`]);
    psql(["-d", "postgres", "-c", "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN CREATE ROLE dlu_authenticated NOLOGIN; END IF; END $$"]);

    const migrations = readdirSync(new URL("migrations/", ROOT)).filter((f) => /^\d{3}_.*\.sql$/.test(f)).sort();
    const [base, ...rest] = migrations;
    psql(["-d", DB], read(`migrations/${base}`));
    psql(["-d", DB], read("configuracao.sql"));
    for (const file of rest) psql(["-d", DB], read(`migrations/${file}`));
}

/**
 * Roda SQL como o usuário `userId` (o JWT que o PostgREST passaria) e devolve as linhas
 * do último comando como objetos. Erro do banco vira exceção com a mensagem do PostgreSQL.
 */
export function sql(query, { userId = null, claims: jwt = null } = {}) {
    const payload = jwt ?? (userId ? { sub: String(userId), role: "dlu_authenticated" } : null);
    const claims = payload ? `SELECT set_config('request.jwt.claims', '${JSON.stringify(payload)}', false);` : "";
    try {
        const out = psql(["-d", DB, "-At", "-c", `${claims}`, "-c", `WITH r AS (${query.replace(/;\s*$/, "")}) SELECT COALESCE(jsonb_agg(r), '[]') FROM r`]);
        return JSON.parse(out.trim().split("\n").at(-1));
    } catch (error) {
        const message = String(error.stderr || error.message).match(/ERROR:\s+(.*)/)?.[1] ?? String(error.stderr || error.message);
        throw new Error(message);
    }
}

/**
 * Roda uma consulta como está (serve para as que já têm WITH com UPDATE/DELETE, que não podem
 * ir dentro de outra) e devolve as linhas como objetos de texto. Só para valores simples.
 */
export function raw(query) {
    const [header, ...lines] = psql(["-d", DB, "--csv", "-c", query]).trim().split("\n");
    if (!header) return [];
    const keys = header.split(",");
    return lines.map((line) => Object.fromEntries(line.split(",").map((value, i) => [keys[i], value])));
}

/** Executa comandos sem retorno (INSERT, UPDATE...). */
export function exec(command) {
    psql(["-d", DB, "-c", command]);
}

/** Tarefa criada há 1 hora, para não cair na regra da tarefa relâmpago (migração 011). */
export function aged(taskId) {
    exec(`UPDATE active_tasks SET created_at = LOCALTIMESTAMP - INTERVAL '1 hour' WHERE task_id = ${taskId}`);
    return taskId;
}

/** Cria um usuário e devolve o id. */
export function createUser(username) {
    return sql(`INSERT INTO users (username, email, password_hash) VALUES ('${username}', '${username}@teste.local', 'x') RETURNING user_id`)[0].user_id;
}
