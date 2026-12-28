-- ============================================================
-- Daily Level Up
-- 004: chaves do conector MCP (Claude, Claude Duet)
--
-- Cada pessoa gera a própria chave no Perfil › Conta e cola no cadastro do conector.
-- O banco guarda só o hash (SHA-256): a chave aparece uma vez, na hora de gerar.
-- O servidor do conector (mcp/) troca a chave pelo user_id e chama a API como aquela pessoa.
-- Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.connector_keys (
    key_id       SERIAL       PRIMARY KEY,
    user_id      INTEGER      NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    key_hash     TEXT         NOT NULL UNIQUE,
    key_hint     TEXT         NOT NULL,          -- últimos 4 caracteres, para reconhecer na lista
    label        VARCHAR(40)  NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ,
    revoked_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS connector_keys_user_idx ON public.connector_keys (user_id);

REVOKE ALL ON public.connector_keys FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN
        EXECUTE 'REVOKE ALL ON public.connector_keys FROM dlu_authenticated';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_anon') THEN
        EXECUTE 'REVOKE ALL ON public.connector_keys FROM dlu_anon';
    END IF;
END
$$;

-- Máximo de chaves ativas por pessoa (uma por aparelho ou app é o bastante).
CREATE OR REPLACE FUNCTION game.connector_key_limit() RETURNS integer
    LANGUAGE sql IMMUTABLE AS $$ SELECT 5 $$;

CREATE OR REPLACE FUNCTION game.connector_key_hash(p_key text) RETURNS text
    LANGUAGE sql IMMUTABLE AS $$ SELECT encode(sha256(convert_to(p_key, 'UTF8')), 'hex') $$;

-- ------------------------------------------------------------
-- API da pessoa logada
-- ------------------------------------------------------------

-- Gera uma chave nova. A chave em texto só sai aqui; depois só existe o hash.
-- gen_random_uuid usa o gerador forte do PostgreSQL: duas juntas dão 244 bits aleatórios.
CREATE OR REPLACE FUNCTION api.create_connector_key(p_label text DEFAULT 'Claude')
    RETURNS TABLE(key_id integer, label text, api_key text, created_at timestamptz)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_label   text := NULLIF(BTRIM(p_label), '');
    v_key     text := 'dlu_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
BEGIN
    IF v_label IS NULL OR length(v_label) > 40 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'O nome da chave precisa ter de 1 a 40 caracteres.';
    END IF;

    IF (SELECT COUNT(*) FROM public.connector_keys k WHERE k.user_id = v_user_id AND k.revoked_at IS NULL)
       >= game.connector_key_limit() THEN
        RAISE EXCEPTION USING ERRCODE = '22023',
            MESSAGE = format('Você já tem %s chaves ativas. Revogue uma antes de gerar outra.', game.connector_key_limit());
    END IF;

    RETURN QUERY
    INSERT INTO public.connector_keys AS k (user_id, key_hash, key_hint, label)
    VALUES (v_user_id, game.connector_key_hash(v_key), right(v_key, 4), v_label)
    RETURNING k.key_id, k.label::text, v_key, k.created_at;
END
$$;

-- Chaves da pessoa (sem a chave em si).
CREATE OR REPLACE FUNCTION api.connector_keys()
    RETURNS TABLE(key_id integer, label text, key_hint text, created_at timestamptz,
                  last_used_at timestamptz, revoked_at timestamptz)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
SELECT k.key_id, k.label::text, k.key_hint, k.created_at, k.last_used_at, k.revoked_at
FROM public.connector_keys k
WHERE k.user_id = game.require_user()
ORDER BY k.revoked_at IS NOT NULL, k.created_at DESC
$$;

CREATE OR REPLACE FUNCTION api.revoke_connector_key(p_key_id integer)
    RETURNS TABLE(key_id integer, revoked_at timestamptz)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    RETURN QUERY
    UPDATE public.connector_keys k
    SET revoked_at = COALESCE(k.revoked_at, NOW())
    WHERE k.key_id = p_key_id AND k.user_id = v_user_id
    RETURNING k.key_id, k.revoked_at;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Chave não encontrada.';
    END IF;
END
$$;

-- ------------------------------------------------------------
-- Uso exclusivo do servidor do conector
-- ------------------------------------------------------------

-- Troca a chave pelo user_id. Só responde a um JWT com "purpose": "connector", que apenas o
-- servidor do conector assina (o login do app nunca emite esse campo). Chave revogada ou
-- desconhecida devolve vazio.
CREATE OR REPLACE FUNCTION api.connector_resolve(p_key text)
    RETURNS TABLE(user_id integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
BEGIN
    IF COALESCE(current_setting('request.jwt.claims', true)::json ->> 'purpose', '') <> 'connector' THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Acesso negado.';
    END IF;

    RETURN QUERY
    UPDATE public.connector_keys k
    SET last_used_at = NOW()
    WHERE k.key_hash = game.connector_key_hash(p_key) AND k.revoked_at IS NULL
    RETURNING k.user_id;
END
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
