-- ============================================================
-- Daily Level Up
-- 002: limite de tentativas de login e "esqueci minha senha"
--
-- Usado pelos fluxos do n8n: Auth - Login, Auth - Forgot Password
-- e Auth - Reset Password. Pode rodar mais de uma vez.
-- Conferida com a estrutura exportada do banco em 18/12/2026 (PostgreSQL 17).
-- ============================================================

BEGIN;

-- Cada login com senha errada vira uma linha. O login conta as linhas dos
-- últimos 15 minutos (por e-mail e por IP) e apaga as do e-mail quando acerta.
-- Linhas com mais de 1 dia são apagadas pelo próprio fluxo.
CREATE TABLE IF NOT EXISTS public.auth_login_attempts (
    id          BIGSERIAL PRIMARY KEY,
    email       TEXT        NOT NULL,
    ip          TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS auth_login_attempts_email_idx ON public.auth_login_attempts (email, created_at);
CREATE INDEX IF NOT EXISTS auth_login_attempts_ip_idx    ON public.auth_login_attempts (ip, created_at);
CREATE INDEX IF NOT EXISTS auth_login_attempts_date_idx  ON public.auth_login_attempts (created_at);

-- Códigos de 6 números para trocar a senha. Só o hash SHA-256 fica salvo.
-- Valem 15 minutos e aceitam 5 tentativas; um código novo invalida os anteriores.
CREATE TABLE IF NOT EXISTS public.password_reset_codes (
    id          BIGSERIAL PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    code_hash   TEXT        NOT NULL,
    attempts    INTEGER     NOT NULL DEFAULT 0,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS password_reset_codes_user_idx ON public.password_reset_codes (user_id, created_at DESC);

-- E-mail e nome de usuário sem diferença de maiúsculas: o login, o cadastro e a troca de senha
-- buscam por LOWER(BTRIM(...)). Os índices deixam essa busca rápida e barram duas contas
-- "Ana@x.com" e "ana@x.com". Se já houver duplicados assim, o índice não é criado e aparece um
-- aviso (NOTICE) com o que resolver; o resto da migração segue.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.users GROUP BY LOWER(BTRIM(email)) HAVING COUNT(*) > 1) THEN
        RAISE NOTICE 'users_email_lower_unique não criado: há e-mails repetidos ignorando maiúsculas. Veja com: SELECT LOWER(BTRIM(email)), COUNT(*) FROM users GROUP BY 1 HAVING COUNT(*) > 1;';
    ELSE
        CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique ON public.users (LOWER(BTRIM(email)));
    END IF;

    IF EXISTS (SELECT 1 FROM public.users GROUP BY LOWER(BTRIM(username)) HAVING COUNT(*) > 1) THEN
        RAISE NOTICE 'users_username_lower_unique não criado: há nomes de usuário repetidos ignorando maiúsculas. Veja com: SELECT LOWER(BTRIM(username)), COUNT(*) FROM users GROUP BY 1 HAVING COUNT(*) > 1;';
    ELSE
        CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_unique ON public.users (LOWER(BTRIM(username)));
    END IF;
END
$$;

-- Só o n8n mexe nessas tabelas. Ninguém pelo PostgREST.
REVOKE ALL ON public.auth_login_attempts, public.password_reset_codes FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN
        EXECUTE 'REVOKE ALL ON public.auth_login_attempts, public.password_reset_codes FROM dlu_authenticated';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_anon') THEN
        EXECUTE 'REVOKE ALL ON public.auth_login_attempts, public.password_reset_codes FROM dlu_anon';
    END IF;
END
$$;

COMMIT;
