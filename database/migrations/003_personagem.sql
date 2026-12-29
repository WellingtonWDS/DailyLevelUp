-- ============================================================
-- Daily Level Up
-- 003: o personagem (versão 1.1)
--
-- Personagem com nome, aparência, foco e retrato do dia 1; área (atributo) em cada tarefa;
-- XP por atributo ao concluir. Regras em docs/personagem.md. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Atributos
-- ------------------------------------------------------------

-- Os 5 atributos. Tarefa sem área conta como DISCIPLINE.
CREATE OR REPLACE FUNCTION game.attribute_keys() RETURNS text[]
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT ARRAY['VIGOR', 'INTELLECT', 'SPIRIT', 'CHARISMA', 'DISCIPLINE'] $$;

-- XP acumulado para chegar ao nível n: soma de 20 × k^1,2 para k de 1 a n-1 (docs/personagem.md).
CREATE OR REPLACE FUNCTION game.attribute_xp_for_level(p_level integer) RETURNS integer
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT COALESCE(ROUND(SUM(20 * POWER(k, 1.2)))::integer, 0)
FROM generate_series(1, GREATEST(p_level - 1, 0)) AS k
$$;

-- Nível (1 a 100) para um XP acumulado, com o XP dentro do nível e o que falta para o próximo.
CREATE OR REPLACE FUNCTION game.attribute_level(p_xp integer)
    RETURNS TABLE(level integer, level_xp integer, next_level_xp integer)
    LANGUAGE sql IMMUTABLE
    AS $$
WITH nivel AS (
    SELECT COALESCE(MAX(n), 1) AS n
    FROM generate_series(1, 100) AS n
    WHERE game.attribute_xp_for_level(n) <= GREATEST(p_xp, 0)
)
SELECT
    n,
    GREATEST(p_xp, 0) - game.attribute_xp_for_level(n),
    CASE WHEN n >= 100 THEN NULL ELSE game.attribute_xp_for_level(n + 1) - game.attribute_xp_for_level(n) END
FROM nivel
$$;

-- Patente pelo nível geral: Novato, Aprendiz (5), Aventureiro (10), Veterano (20), Mestre (35), Lenda (50).
CREATE OR REPLACE FUNCTION game.rank_for_level(p_level integer) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE
    WHEN p_level >= 50 THEN 'LENDA'
    WHEN p_level >= 35 THEN 'MESTRE'
    WHEN p_level >= 20 THEN 'VETERANO'
    WHEN p_level >= 10 THEN 'AVENTUREIRO'
    WHEN p_level >= 5 THEN 'APRENDIZ'
    ELSE 'NOVATO'
END
$$;

-- ------------------------------------------------------------
-- Tabelas
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.characters (
    user_id     INTEGER     PRIMARY KEY REFERENCES public.users (user_id) ON DELETE CASCADE,
    name        VARCHAR(20) NOT NULL,
    appearance  JSONB       NOT NULL,
    focus       TEXT[]      NOT NULL,
    day_one     JSONB       NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT characters_focus_check CHECK (
        cardinality(focus) BETWEEN 1 AND 2 AND focus <@ game.attribute_keys()
    )
);

CREATE TABLE IF NOT EXISTS public.character_attributes (
    user_id     INTEGER     NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    attribute   TEXT        NOT NULL CHECK (attribute = ANY (game.attribute_keys())),
    xp          INTEGER     NOT NULL DEFAULT 0 CHECK (xp >= 0),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, attribute)
);

-- Área da tarefa. NULL = herda da recorrente (se for gerada por uma) ou conta como DISCIPLINE.
ALTER TABLE public.active_tasks    ADD COLUMN IF NOT EXISTS attribute TEXT;
ALTER TABLE public.recurrent_tasks ADD COLUMN IF NOT EXISTS attribute TEXT;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'active_tasks_attribute_check') THEN
        ALTER TABLE public.active_tasks
            ADD CONSTRAINT active_tasks_attribute_check CHECK (attribute IS NULL OR attribute = ANY (game.attribute_keys()));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recurrent_tasks_attribute_check') THEN
        ALTER TABLE public.recurrent_tasks
            ADD CONSTRAINT recurrent_tasks_attribute_check CHECK (attribute IS NULL OR attribute = ANY (game.attribute_keys()));
    END IF;
END
$$;

-- Só as funções abaixo mexem nessas tabelas. Ninguém direto pelo PostgREST.
REVOKE ALL ON public.characters, public.character_attributes FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN
        EXECUTE 'REVOKE ALL ON public.characters, public.character_attributes FROM dlu_authenticated';
    END IF;
END
$$;

-- ------------------------------------------------------------
-- Funções internas
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.require_user() RETURNS integer
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public', 'auth'
    AS $$
DECLARE
    v_user_id integer := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING ERRCODE = '28000', MESSAGE = 'Usuário não autenticado.';
    END IF;
    RETURN v_user_id;
END
$$;

CREATE OR REPLACE FUNCTION game.check_attribute(p_attribute text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
BEGIN
    IF p_attribute IS NULL OR NOT (p_attribute = ANY (game.attribute_keys())) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Área inválida. Use Vigor, Intelecto, Espírito, Carisma ou Disciplina.';
    END IF;
    RETURN p_attribute;
END
$$;

-- Aparência: só valores que o desenho do front conhece (assets/js/character/parts.js).
CREATE OR REPLACE FUNCTION game.check_appearance(p_appearance jsonb) RETURNS jsonb
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    v jsonb := jsonb_build_object(
        'skin',      p_appearance ->> 'skin',
        'hair',      p_appearance ->> 'hair',
        'hairColor', p_appearance ->> 'hairColor',
        'tunic',     p_appearance ->> 'tunic'
    );
BEGIN
    IF NOT (v ->> 'skin' = ANY (ARRAY['clara', 'media', 'escura']))
       OR NOT (v ->> 'hair' = ANY (ARRAY['curto', 'longo', 'raspado']))
       OR NOT (v ->> 'hairColor' = ANY (ARRAY['castanho', 'preto', 'loiro', 'ruivo', 'grisalho']))
       OR NOT (v ->> 'tunic' = ANY (ARRAY['marrom', 'verde', 'azul', 'vinho']))
       OR v IS NULL
       OR (SELECT bool_or(value = 'null'::jsonb) FROM jsonb_each(v)) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Aparência inválida.';
    END IF;
    RETURN v;
END
$$;

CREATE OR REPLACE FUNCTION game.check_character_input(p_name text, p_focus text[]) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    v_name text := BTRIM(COALESCE(p_name, ''));
BEGIN
    IF char_length(v_name) < 2 OR char_length(v_name) > 20 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'O nome do personagem deve ter de 2 a 20 caracteres.';
    END IF;
    IF p_focus IS NULL OR cardinality(p_focus) NOT BETWEEN 1 AND 2
       OR NOT (p_focus <@ game.attribute_keys())
       OR (cardinality(p_focus) = 2 AND p_focus[1] = p_focus[2]) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Escolha 1 ou 2 áreas de foco diferentes.';
    END IF;
    RETURN v_name;
END
$$;

-- Os 5 atributos da pessoa, com nível e progresso, sempre na mesma ordem.
CREATE OR REPLACE FUNCTION game.character_attributes_json(p_user_id integer) RETURNS jsonb
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game'
    AS $$
SELECT jsonb_agg(
    jsonb_build_object(
        'attribute', a.key,
        'xp', COALESCE(ca.xp, 0),
        'level', l.level,
        'level_xp', l.level_xp,
        'next_level_xp', l.next_level_xp
    ) ORDER BY a.ord
)
FROM unnest(game.attribute_keys()) WITH ORDINALITY AS a(key, ord)
LEFT JOIN public.character_attributes ca ON ca.user_id = p_user_id AND ca.attribute = a.key
CROSS JOIN LATERAL game.attribute_level(COALESCE(ca.xp, 0)) l
$$;

-- ------------------------------------------------------------
-- API do personagem
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION api.character()
    RETURNS TABLE(name varchar, appearance jsonb, focus text[], created_at timestamptz,
                  focus_bonus_until timestamptz, day_one jsonb, attributes jsonb,
                  current_level integer, current_xp integer, rank text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth'
    AS $$
SELECT c.name, c.appearance, c.focus, c.created_at,
       c.created_at + INTERVAL '28 days',
       c.day_one,
       game.character_attributes_json(c.user_id),
       u.current_level, u.current_xp,
       game.rank_for_level(u.current_level)
FROM public.characters c
JOIN public.users u ON u.user_id = c.user_id
WHERE c.user_id = game.require_user()
$$;

CREATE OR REPLACE FUNCTION api.create_character(p_name text, p_appearance jsonb, p_focus text[])
    RETURNS TABLE(name varchar, appearance jsonb, focus text[], created_at timestamptz,
                  focus_bonus_until timestamptz, day_one jsonb, attributes jsonb,
                  current_level integer, current_xp integer, rank text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'api', 'auth'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_name text := game.check_character_input(p_name, p_focus);
    v_appearance jsonb := game.check_appearance(p_appearance);
    v_user public.users%ROWTYPE;
BEGIN
    IF EXISTS (SELECT 1 FROM public.characters c WHERE c.user_id = v_user_id) THEN
        RAISE EXCEPTION USING ERRCODE = '23505', MESSAGE = 'Você já criou o seu personagem.';
    END IF;

    SELECT * INTO v_user FROM public.users WHERE user_id = v_user_id;

    -- Retrato do dia 1: como o personagem está agora. Base do "antes × hoje".
    INSERT INTO public.characters (user_id, name, appearance, focus, day_one)
    VALUES (v_user_id, v_name, v_appearance, p_focus, jsonb_build_object(
        'appearance', v_appearance,
        'level', COALESCE(v_user.current_level, 1),
        'xp', COALESCE(v_user.current_xp, 0),
        'rank', game.rank_for_level(COALESCE(v_user.current_level, 1)),
        'attributes', game.character_attributes_json(v_user_id),
        'taken_at', NOW()
    ));

    RETURN QUERY SELECT * FROM api.character();
END
$$;

-- Troca nome, aparência e foco. O retrato do dia 1 e o prazo do bônus de foco não mudam.
CREATE OR REPLACE FUNCTION api.update_character(p_name text, p_appearance jsonb, p_focus text[])
    RETURNS TABLE(name varchar, appearance jsonb, focus text[], created_at timestamptz,
                  focus_bonus_until timestamptz, day_one jsonb, attributes jsonb,
                  current_level integer, current_xp integer, rank text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'api', 'auth'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_name text := game.check_character_input(p_name, p_focus);
    v_appearance jsonb := game.check_appearance(p_appearance);
BEGIN
    UPDATE public.characters c
    SET name = v_name, appearance = v_appearance, focus = p_focus, updated_at = NOW()
    WHERE c.user_id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Crie o seu personagem primeiro.';
    END IF;

    RETURN QUERY SELECT * FROM api.character();
END
$$;

-- ------------------------------------------------------------
-- Área das tarefas
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION api.set_task_attribute(p_task_id integer, p_attribute text)
    RETURNS TABLE(task_id integer, attribute text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    PERFORM game.check_attribute(p_attribute);

    UPDATE public.active_tasks t
    SET attribute = p_attribute
    WHERE t.task_id = p_task_id AND t.user_id = v_user_id AND t.status = 'PENDING';

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'A tarefa não foi encontrada, não é sua ou já foi concluída.';
    END IF;

    RETURN QUERY SELECT p_task_id, p_attribute;
END
$$;

CREATE OR REPLACE FUNCTION api.set_recurrent_task_attribute(p_recurrent_task_id integer, p_attribute text)
    RETURNS TABLE(recurrent_task_id integer, attribute text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    PERFORM game.check_attribute(p_attribute);

    UPDATE public.recurrent_tasks r
    SET attribute = p_attribute
    WHERE r.recurrent_task_id = p_recurrent_task_id AND r.user_id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'A tarefa recorrente não foi encontrada ou não é sua.';
    END IF;

    RETURN QUERY SELECT p_recurrent_task_id, p_attribute;
END
$$;

-- Área efetiva de cada tarefa da pessoa (a da tarefa, senão a da recorrente, senão Disciplina).
CREATE OR REPLACE FUNCTION game.task_attribute(p_task_id integer) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
SELECT COALESCE(t.attribute, r.attribute, 'DISCIPLINE')
FROM public.active_tasks t
LEFT JOIN public.recurrent_tasks r ON r.recurrent_task_id = t.recurrent_task_id
WHERE t.task_id = p_task_id
$$;

CREATE OR REPLACE FUNCTION api.task_attributes()
    RETURNS TABLE(task_id integer, attribute text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth'
    AS $$
SELECT t.task_id, COALESCE(t.attribute, r.attribute, 'DISCIPLINE')
FROM public.active_tasks t
LEFT JOIN public.recurrent_tasks r ON r.recurrent_task_id = t.recurrent_task_id
WHERE t.user_id = game.require_user()
$$;

CREATE OR REPLACE FUNCTION api.recurrent_task_attributes()
    RETURNS TABLE(recurrent_task_id integer, attribute text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth'
    AS $$
SELECT r.recurrent_task_id, COALESCE(r.attribute, 'DISCIPLINE')
FROM public.recurrent_tasks r
WHERE r.user_id = game.require_user()
$$;

-- ------------------------------------------------------------
-- Concluir tarefa: a função antiga continua fazendo tudo o que fazia (XP geral, pontos,
-- sequência, conquistas) com o nome game.complete_task_core; a nova soma o XP no atributo.
-- ------------------------------------------------------------

DO $$
BEGIN
    IF to_regprocedure('game.complete_task_core(integer)') IS NULL THEN
        ALTER FUNCTION api.complete_task(integer) SET SCHEMA game;
        ALTER FUNCTION game.complete_task(integer) RENAME TO complete_task_core;
    END IF;
END
$$;

-- Ninguém chama a antiga direto: só pela nova.
REVOKE EXECUTE ON FUNCTION game.complete_task_core(integer) FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN
        EXECUTE 'REVOKE EXECUTE ON FUNCTION game.complete_task_core(integer) FROM dlu_authenticated';
    END IF;
END
$$;

-- Some antes de recriar: as migrações seguintes mudam as colunas (011), e assim a 003 pode rodar de novo.
DROP FUNCTION IF EXISTS api.complete_task(integer);
CREATE FUNCTION api.complete_task(p_task_id integer)
    RETURNS TABLE(task_id integer, title character varying, status character varying,
                  completed_at timestamp without time zone, weight_name character varying,
                  base_xp_reward integer, base_points_reward integer, streak_days integer,
                  streak_bonus_rule_id integer, streak_bonus_title character varying,
                  streak_xp_bonus_percent numeric, streak_points_bonus_percent numeric,
                  streak_xp_bonus integer, streak_points_bonus integer, xp_before_daily_cap integer,
                  xp_awarded integer, points_awarded integer, daily_xp_cap integer,
                  daily_xp_before integer, daily_xp_after integer, current_xp integer,
                  total_points integer, previous_level integer, current_level integer,
                  leveled_up boolean, achievements_unlocked jsonb, streak jsonb,
                  attribute text, attribute_xp_awarded integer, focus_bonus boolean,
                  attribute_xp integer, attribute_level integer, attribute_leveled_up boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    r record;
    v_user_id integer := game.require_user();
    v_attribute text := game.task_attribute(p_task_id);
    v_character public.characters%ROWTYPE;
    v_focus boolean := false;
    v_gain integer;
    v_before integer;
    v_after integer;
BEGIN
    SELECT * INTO r FROM game.complete_task_core(p_task_id) LIMIT 1;

    SELECT * INTO v_character FROM public.characters c WHERE c.user_id = v_user_id;
    v_focus := FOUND AND v_attribute = ANY (v_character.focus) AND NOW() < v_character.created_at + INTERVAL '28 days';

    -- O XP do atributo é o XP geral que a tarefa deu (já com limite diário e bônus de sequência),
    -- com +10% nas áreas de foco nas 4 primeiras semanas do personagem.
    v_gain := CASE WHEN v_focus THEN ROUND(COALESCE(r.xp_awarded, 0) * 1.1)::integer ELSE COALESCE(r.xp_awarded, 0) END;

    SELECT COALESCE(ca.xp, 0) INTO v_before
    FROM public.character_attributes ca WHERE ca.user_id = v_user_id AND ca.attribute = v_attribute;
    v_before := COALESCE(v_before, 0);

    INSERT INTO public.character_attributes AS ca (user_id, attribute, xp)
    VALUES (v_user_id, v_attribute, v_gain)
    ON CONFLICT ON CONSTRAINT character_attributes_pkey DO UPDATE SET xp = ca.xp + EXCLUDED.xp, updated_at = NOW()
    RETURNING ca.xp INTO v_after;

    RETURN QUERY SELECT
        r.task_id, r.title, r.status, r.completed_at, r.weight_name,
        r.base_xp_reward, r.base_points_reward, r.streak_days,
        r.streak_bonus_rule_id, r.streak_bonus_title,
        r.streak_xp_bonus_percent, r.streak_points_bonus_percent,
        r.streak_xp_bonus, r.streak_points_bonus, r.xp_before_daily_cap,
        r.xp_awarded, r.points_awarded, r.daily_xp_cap,
        r.daily_xp_before, r.daily_xp_after, r.current_xp,
        r.total_points, r.previous_level, r.current_level,
        r.leveled_up, r.achievements_unlocked, r.streak,
        v_attribute, v_gain, v_focus, v_after,
        (SELECT l.level FROM game.attribute_level(v_after) l),
        (SELECT l.level FROM game.attribute_level(v_after) l) > (SELECT l.level FROM game.attribute_level(v_before) l);
END
$$;

-- O PostgREST relê as funções sem precisar reiniciar.
NOTIFY pgrst, 'reload schema';

COMMIT;
