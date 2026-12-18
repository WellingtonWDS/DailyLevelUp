-- ============================================================
-- Daily Level Up
-- 002: limite de tentativas de login e "esqueci minha senha"
--
-- Usado pelos fluxos do n8n: Auth - Login, Auth - Forgot Password
-- e Auth - Reset Password. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- Cada login com senha errada vira uma linha. O login conta as linhas dos
-- últimos 15 minutos (por e-mail e por IP) e apaga as do e-mail quando acerta.
-- Linhas com mais de 1 dia são apagadas pelo próprio fluxo.
CREATE TABLE IF NOT EXISTS auth_login_attempts (
    id          BIGSERIAL PRIMARY KEY,
    email       TEXT        NOT NULL,
    ip          TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS auth_login_attempts_email_idx ON auth_login_attempts (email, created_at);
CREATE INDEX IF NOT EXISTS auth_login_attempts_ip_idx    ON auth_login_attempts (ip, created_at);
CREATE INDEX IF NOT EXISTS auth_login_attempts_date_idx  ON auth_login_attempts (created_at);

-- Códigos de 6 números para trocar a senha. Só o hash SHA-256 fica salvo.
-- Valem 15 minutos e aceitam 5 tentativas; um código novo invalida os anteriores.
CREATE TABLE IF NOT EXISTS password_reset_codes (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    code_hash   TEXT        NOT NULL,
    attempts    INTEGER     NOT NULL DEFAULT 0,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS password_reset_codes_user_idx ON password_reset_codes (user_id, created_at DESC);

-- Só o n8n mexe nessas tabelas. Ninguém pelo PostgREST.
REVOKE ALL ON auth_login_attempts, password_reset_codes FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN
        EXECUTE 'REVOKE ALL ON auth_login_attempts, password_reset_codes FROM dlu_authenticated';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_anon') THEN
        EXECUTE 'REVOKE ALL ON auth_login_attempts, password_reset_codes FROM dlu_anon';
    END IF;
END
$$;

COMMIT;
