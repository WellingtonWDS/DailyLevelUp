-- ============================================================
-- Daily Level Up
-- 009: notificações no celular (lembrete da meta e aviso noturno da sequência)
--
-- O app instalado (PWA) inscreve o aparelho; o conector na VPS (pasta mcp/) pergunta a cada
-- poucos minutos o que mandar, com um JWT de "purpose": "push" que só ele assina, e envia
-- pelo Web Push. Depois de rodar, guarde a chave pública VAPID uma vez:
--     SELECT game.configure_push('<chave pública VAPID>');
-- Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.push_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    subscription_id SERIAL PRIMARY KEY,
    user_id         INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    endpoint        TEXT        NOT NULL UNIQUE,
    p256dh          TEXT        NOT NULL,
    auth            TEXT        NOT NULL,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_success_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON public.push_subscriptions(user_id);

CREATE TABLE IF NOT EXISTS public.user_reminders (
    user_id       INTEGER  PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
    enabled       BOOLEAN  NOT NULL DEFAULT TRUE,
    reminder_hour SMALLINT NOT NULL DEFAULT 19 CHECK (reminder_hour BETWEEN 6 AND 20),
    night_warning BOOLEAN  NOT NULL DEFAULT TRUE
);

-- Um envio de cada tipo por pessoa por dia.
CREATE TABLE IF NOT EXISTS public.push_log (
    user_id   INTEGER NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    kind      TEXT    NOT NULL CHECK (kind IN ('REMINDER', 'NIGHT')),
    sent_date DATE    NOT NULL,
    PRIMARY KEY (user_id, kind, sent_date)
);

REVOKE ALL ON public.push_settings, public.push_subscriptions, public.user_reminders, public.push_log FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.push_subscriptions_subscription_id_seq FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.push_settings, public.push_subscriptions, public.user_reminders, '
                           'public.push_log FROM %I', r);
        END IF;
    END LOOP;
END
$$;

-- ------------------------------------------------------------
-- Configuração (só o dono do banco roda)
-- ------------------------------------------------------------

DROP FUNCTION IF EXISTS game.configure_push(text, text);
CREATE OR REPLACE FUNCTION game.configure_push(p_public_key text) RETURNS void
    LANGUAGE sql
    SET search_path TO 'public', 'pg_temp'
    AS $$
INSERT INTO public.push_settings (key, value) VALUES ('vapid_public_key', p_public_key)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
$$;
REVOKE EXECUTE ON FUNCTION game.configure_push(text) FROM PUBLIC;

-- Só o envio do conector passa: o login do app nunca emite "purpose".
CREATE OR REPLACE FUNCTION game.require_push_sender() RETURNS void
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    IF COALESCE(current_setting('request.jwt.claims', true)::json ->> 'purpose', '') <> 'push' THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Acesso negado.';
    END IF;
END
$$;

-- ------------------------------------------------------------
-- O que a pessoa vê e escolhe
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION api.push_config()
    RETURNS TABLE(public_key text, enabled boolean, reminder_hour smallint, night_warning boolean, devices integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    RETURN QUERY
    SELECT
        (SELECT s.value FROM public.push_settings s WHERE s.key = 'vapid_public_key'),
        COALESCE(r.enabled, TRUE),
        COALESCE(r.reminder_hour, 19::smallint),
        COALESCE(r.night_warning, TRUE),
        (SELECT COUNT(*)::integer FROM public.push_subscriptions p WHERE p.user_id = v_user_id)
    FROM (SELECT 1) one
    LEFT JOIN public.user_reminders r ON r.user_id = v_user_id;
END
$$;

CREATE OR REPLACE FUNCTION api.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text DEFAULT NULL)
    RETURNS TABLE(devices integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    IF p_endpoint IS NULL OR p_endpoint !~ '^https://' OR length(p_endpoint) > 1000
       OR coalesce(length(p_p256dh), 0) NOT BETWEEN 20 AND 200 OR coalesce(length(p_auth), 0) NOT BETWEEN 8 AND 100 THEN
        RAISE EXCEPTION 'Inscrição de notificação inválida.' USING ERRCODE = '22023';
    END IF;

    -- O mesmo aparelho passa para quem entrou por último nele.
    INSERT INTO public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
    VALUES (v_user_id, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
    ON CONFLICT (endpoint) DO UPDATE
        SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, user_agent = EXCLUDED.user_agent;

    INSERT INTO public.user_reminders (user_id) VALUES (v_user_id) ON CONFLICT (user_id) DO NOTHING;

    RETURN QUERY SELECT COUNT(*)::integer FROM public.push_subscriptions p WHERE p.user_id = v_user_id;
END
$$;

CREATE OR REPLACE FUNCTION api.delete_push_subscription(p_endpoint text)
    RETURNS TABLE(devices integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    DELETE FROM public.push_subscriptions p WHERE p.user_id = v_user_id AND p.endpoint = p_endpoint;
    RETURN QUERY SELECT COUNT(*)::integer FROM public.push_subscriptions p WHERE p.user_id = v_user_id;
END
$$;

CREATE OR REPLACE FUNCTION api.set_reminders(p_enabled boolean, p_reminder_hour integer, p_night_warning boolean)
    RETURNS TABLE(enabled boolean, reminder_hour smallint, night_warning boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    IF p_reminder_hour IS NULL OR p_reminder_hour NOT BETWEEN 6 AND 20 THEN
        RAISE EXCEPTION 'Escolha um horário entre 6 h e 20 h.' USING ERRCODE = '22023';
    END IF;

    RETURN QUERY
    INSERT INTO public.user_reminders AS r (user_id, enabled, reminder_hour, night_warning)
    VALUES (v_user_id, COALESCE(p_enabled, TRUE), p_reminder_hour, COALESCE(p_night_warning, TRUE))
    ON CONFLICT (user_id) DO UPDATE
        SET enabled = EXCLUDED.enabled, reminder_hour = EXCLUDED.reminder_hour, night_warning = EXCLUDED.night_warning
    RETURNING r.enabled, r.reminder_hour, r.night_warning;
END
$$;

-- ------------------------------------------------------------
-- Fila do envio (chamada pelo conector com a chave dele)
-- ------------------------------------------------------------

-- Quem deve receber agora. O lembrete sai a partir do horário escolhido (até 20 h) se a meta
-- ainda não foi cumprida; o aviso noturno sai das 21 h às 23 h se há sequência em risco.
-- Cada tipo sai uma vez por dia: já fica registrado ao entrar na fila.
CREATE OR REPLACE FUNCTION game.push_due_users(p_now timestamp DEFAULT LOCALTIMESTAMP)
    RETURNS TABLE(user_id integer, kind text, title text, body text, url text)
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
WITH base AS (
    SELECT
        r.user_id, r.reminder_hour, r.night_warning,
        EXTRACT(HOUR FROM p_now)::integer AS hour,
        GREATEST(game.daily_goal_xp(game.user_goal(r.user_id)) - game.task_xp_on(r.user_id, p_now::date), 0) AS missing,
        COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = r.user_id), 0) AS streak,
        (SELECT COUNT(*) FROM public.active_tasks t
         WHERE t.user_id = r.user_id AND t.status = 'PENDING' AND t.due_date::date = p_now::date)::integer AS due_today
    FROM public.user_reminders r
    WHERE r.enabled AND EXISTS (SELECT 1 FROM public.push_subscriptions p WHERE p.user_id = r.user_id)
),
due AS (
    SELECT b.*, 'REMINDER'::text AS kind FROM base b
    WHERE b.missing > 0 AND b.hour BETWEEN b.reminder_hour AND 20
    UNION ALL
    SELECT b.*, 'NIGHT' FROM base b
    WHERE b.night_warning AND b.missing > 0 AND b.streak > 0 AND b.hour BETWEEN 21 AND 23
)
SELECT d.user_id, d.kind,
    CASE d.kind WHEN 'NIGHT' THEN format('🔥 Sua sequência de %s %s acaba à meia-noite', d.streak, CASE WHEN d.streak = 1 THEN 'dia' ELSE 'dias' END)
                ELSE '⚡ Sua meta de hoje está esperando' END,
    format('Faltam %s XP para a meta.', d.missing)
        || CASE WHEN d.due_today > 0 THEN format(' %s %s para hoje.', d.due_today, CASE WHEN d.due_today = 1 THEN 'tarefa vence' ELSE 'tarefas vencem' END) ELSE '' END,
    './dashboard.html#today'
FROM due d
WHERE NOT EXISTS (SELECT 1 FROM public.push_log l WHERE l.user_id = d.user_id AND l.kind = d.kind AND l.sent_date = p_now::date)
$$;
REVOKE EXECUTE ON FUNCTION game.push_due_users(timestamp) FROM PUBLIC;

CREATE OR REPLACE FUNCTION api.push_due()
    RETURNS TABLE(endpoint text, p256dh text, auth text, title text, body text, url text, tag text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    PERFORM game.require_push_sender();

    RETURN QUERY
    WITH due AS (SELECT * FROM game.push_due_users()),
    logged AS (
        INSERT INTO public.push_log (user_id, kind, sent_date)
        SELECT d.user_id, d.kind, CURRENT_DATE FROM due d
        ON CONFLICT DO NOTHING
        RETURNING push_log.user_id, push_log.kind
    )
    SELECT p.endpoint, p.p256dh, p.auth, d.title, d.body, d.url, 'dlu-' || lower(d.kind)
    FROM due d
    JOIN logged l ON l.user_id = d.user_id AND l.kind = d.kind
    JOIN public.push_subscriptions p ON p.user_id = d.user_id;
END
$$;

-- Resultado do envio: aparelhos que deram certo e os que não existem mais (apagados).
CREATE OR REPLACE FUNCTION api.push_result(p_ok text[] DEFAULT '{}', p_gone text[] DEFAULT '{}')
    RETURNS TABLE(updated integer, removed integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_updated integer;
    v_removed integer;
BEGIN
    PERFORM game.require_push_sender();
    UPDATE public.push_subscriptions SET last_success_at = NOW() WHERE push_subscriptions.endpoint = ANY (p_ok);
    GET DIAGNOSTICS v_updated = ROW_COUNT;
    DELETE FROM public.push_subscriptions WHERE push_subscriptions.endpoint = ANY (p_gone);
    GET DIAGNOSTICS v_removed = ROW_COUNT;
    RETURN QUERY SELECT v_updated, v_removed;
END
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
