-- ============================================================
-- Daily Level Up
-- 005: laço diário (versão 1.2)
--
-- Meta diária (Leve 10 · Regular 25 · Intensa 50 XP), que passa a ser o que conta o dia na
-- sequência; 3 missões por dia (só ouro); baú do dia; expedição; ouro como segunda moeda.
-- Regras em docs/personagem.md (seções 5 a 7). Tudo é decidido aqui no banco.
-- Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Tabelas
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_daily_goal (
    user_id    INTEGER     PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
    goal       TEXT        NOT NULL DEFAULT 'LEVE' CHECK (goal IN ('LEVE', 'REGULAR', 'INTENSA')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Saldo de ouro e o horário da última coleta da expedição.
CREATE TABLE IF NOT EXISTS public.user_gold (
    user_id                 INTEGER     PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
    gold                    INTEGER     NOT NULL DEFAULT 0 CHECK (gold >= 0),
    expedition_collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.gold_history (
    gold_history_id SERIAL      PRIMARY KEY,
    user_id         INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    amount          INTEGER     NOT NULL,
    source          TEXT        NOT NULL CHECK (source IN ('EXPEDITION', 'MISSION', 'CHEST', 'SHOP', 'ADMIN')),
    description     TEXT        NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gold_history_user_idx ON public.gold_history (user_id, created_at DESC);

-- Catálogo de missões. {n} vira o alvo e {area} o nome do atributo.
CREATE TABLE IF NOT EXISTS public.mission_catalog (
    mission_key TEXT    PRIMARY KEY,
    kind        TEXT    NOT NULL CHECK (kind IN ('ATTRIBUTE_TASK', 'TASKS_COUNT', 'XP_EARNED', 'ON_TIME', 'RECURRENT', 'HARD_TASK', 'GOAL_BEFORE_NOON')),
    title       TEXT    NOT NULL,
    target      INTEGER NOT NULL CHECK (target > 0),
    gold        INTEGER NOT NULL CHECK (gold >= 0),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO public.mission_catalog (mission_key, kind, title, target, gold) VALUES
    ('ATTRIBUTE_TASK',   'ATTRIBUTE_TASK',   'Conclua 1 tarefa de {area}',              1, 20),
    ('TASKS_2',          'TASKS_COUNT',      'Conclua {n} tarefas',                     2, 15),
    ('TASKS_3',          'TASKS_COUNT',      'Conclua {n} tarefas',                     3, 25),
    ('XP_40',            'XP_EARNED',        'Ganhe {n} XP em tarefas',                40, 15),
    ('ON_TIME_2',        'ON_TIME',          'Conclua {n} tarefas dentro do prazo',     2, 20),
    ('RECURRENT_1',      'RECURRENT',        'Conclua 1 tarefa recorrente',             1, 15),
    ('HARD_1',           'HARD_TASK',        'Conclua 1 tarefa moderada ou complexa',   1, 20),
    ('GOAL_BEFORE_NOON', 'GOAL_BEFORE_NOON', 'Cumpra a meta antes do meio-dia',         1, 25)
ON CONFLICT (mission_key) DO UPDATE
SET kind = EXCLUDED.kind, title = EXCLUDED.title, target = EXCLUDED.target, gold = EXCLUDED.gold;

CREATE TABLE IF NOT EXISTS public.daily_missions (
    user_id      INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    mission_date DATE        NOT NULL,
    slot         SMALLINT    NOT NULL CHECK (slot BETWEEN 1 AND 3),
    mission_key  TEXT        NOT NULL REFERENCES public.mission_catalog(mission_key),
    kind         TEXT        NOT NULL,
    title        TEXT        NOT NULL,
    target       INTEGER     NOT NULL,
    gold         INTEGER     NOT NULL,
    attribute    TEXT,
    completed_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, mission_date, slot)
);

CREATE TABLE IF NOT EXISTS public.daily_chests (
    user_id     INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    chest_date  DATE        NOT NULL,
    reward_type TEXT        NOT NULL CHECK (reward_type IN ('GOLD', 'SHIELD')),
    amount      INTEGER     NOT NULL,
    opened_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, chest_date)
);

REVOKE ALL ON public.user_daily_goal, public.user_gold, public.gold_history, public.mission_catalog,
              public.daily_missions, public.daily_chests FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.user_daily_goal, public.user_gold, public.gold_history, '
                           'public.mission_catalog, public.daily_missions, public.daily_chests FROM %I', r);
        END IF;
    END LOOP;
END
$$;

-- ------------------------------------------------------------
-- Meta diária
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.daily_goal_xp(p_goal text) RETURNS integer
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT CASE p_goal WHEN 'INTENSA' THEN 50 WHEN 'REGULAR' THEN 25 ELSE 10 END $$;

-- Meta da pessoa; quem nunca escolheu fica na Leve (mesmo efeito da regra antiga).
CREATE OR REPLACE FUNCTION game.user_goal(p_user_id integer) RETURNS text
    LANGUAGE sql STABLE
    AS $$ SELECT COALESCE((SELECT g.goal FROM public.user_daily_goal g WHERE g.user_id = p_user_id), 'LEVE') $$;

-- XP ganho em tarefas num dia (depois do limite diário), opcionalmente só antes de uma hora.
CREATE OR REPLACE FUNCTION game.task_xp_on(p_user_id integer, p_date date, p_before time DEFAULT NULL) RETURNS integer
    LANGUAGE sql STABLE
    AS $$
SELECT COALESCE(SUM(xh.xp_amount), 0)::integer
FROM public.xp_history xh
WHERE xh.user_id = p_user_id
  AND xh.source_type = 'TASK'
  AND xh.transaction_type = 'EARNED'
  AND xh.created_at::date = p_date
  AND (p_before IS NULL OR xh.created_at::time < p_before)
$$;

-- ------------------------------------------------------------
-- Sequência: o dia só conta com a meta cumprida
-- ------------------------------------------------------------

-- A função antiga vira o núcleo; a nova só deixa passar quando a meta do dia fecha.
DO $$
BEGIN
    IF to_regprocedure('game.register_streak_activity_core(integer, integer)') IS NULL THEN
        ALTER FUNCTION game.register_streak_activity(integer, integer) RENAME TO register_streak_activity_core;
    END IF;
END
$$;
REVOKE EXECUTE ON FUNCTION game.register_streak_activity_core(integer, integer) FROM PUBLIC;

/*
 * Chamada pela conclusão de tarefa antes de gravar o XP no histórico. Por isso soma o XP já
 * ganho hoje com o XP base da tarefa que está sendo concluída.
 * shortcut: usa o XP base da tarefa, sem bônus de sequência nem limite diário; com metas de
 * até 50 XP e limite diário de 500, a diferença não aparece. Trocar se as metas crescerem.
 * A tarefa precisa estar no prazo (regra antiga); se a que fechou a meta estiver atrasada,
 * vale outra concluída no prazo hoje.
 */
CREATE OR REPLACE FUNCTION game.register_streak_activity(p_user_id integer, p_task_id integer)
    RETURNS TABLE(qualified boolean, registered_new_day boolean, activity_date date, current_streak integer,
                  longest_streak integer, previous_streak integer, streak_increased boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_task_xp   integer;
    v_on_time   boolean;
    v_qualifier integer;
    v_current   integer;
BEGIN
    SELECT tw.xp_value, (t.completed_at IS NOT NULL AND t.due_date IS NOT NULL AND t.completed_at <= t.due_date)
    INTO v_task_xp, v_on_time
    FROM public.active_tasks t
    JOIN public.task_weights tw ON tw.weight_id = t.weight_id
    WHERE t.task_id = p_task_id AND t.user_id = p_user_id;

    IF game.task_xp_on(p_user_id, CURRENT_DATE) + COALESCE(v_task_xp, 0)
       < game.daily_goal_xp(game.user_goal(p_user_id)) THEN

        v_current := game.refresh_user_streak(p_user_id, CURRENT_DATE);
        RETURN QUERY
        SELECT FALSE, FALSE, NULL::date, v_current,
               COALESCE((SELECT us.longest_streak FROM public.user_streaks us WHERE us.user_id = p_user_id), 0),
               v_current, FALSE;
        RETURN;
    END IF;

    v_qualifier := p_task_id;
    IF NOT COALESCE(v_on_time, FALSE) THEN
        SELECT t.task_id INTO v_qualifier
        FROM public.active_tasks t
        WHERE t.user_id = p_user_id AND t.status = 'COMPLETED'
          AND t.completed_at::date = CURRENT_DATE AND t.completed_at <= t.due_date
        ORDER BY t.completed_at DESC
        LIMIT 1;
        v_qualifier := COALESCE(v_qualifier, p_task_id);
    END IF;

    RETURN QUERY SELECT * FROM game.register_streak_activity_core(p_user_id, v_qualifier);
END
$$;

-- ------------------------------------------------------------
-- Ouro
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.ensure_gold(p_user_id integer) RETURNS void
    LANGUAGE sql
    AS $$ INSERT INTO public.user_gold (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING $$;

CREATE OR REPLACE FUNCTION game.add_gold(p_user_id integer, p_amount integer, p_source text, p_description text)
    RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_gold integer;
BEGIN
    PERFORM game.ensure_gold(p_user_id);
    UPDATE public.user_gold SET gold = gold + p_amount WHERE user_id = p_user_id RETURNING gold INTO v_gold;
    INSERT INTO public.gold_history (user_id, amount, source, description) VALUES (p_user_id, p_amount, p_source, p_description);
    RETURN v_gold;
END
$$;

-- ------------------------------------------------------------
-- Missões
-- ------------------------------------------------------------

-- Atributo mais fraco (menos XP). Sem personagem, um qualquer.
CREATE OR REPLACE FUNCTION game.weakest_attribute(p_user_id integer) RETURNS text
    LANGUAGE sql STABLE
    AS $$
SELECT k
FROM unnest(game.attribute_keys()) WITH ORDINALITY AS a(k, ord)
LEFT JOIN public.character_attributes ca ON ca.user_id = p_user_id AND ca.attribute = a.k
ORDER BY COALESCE(ca.xp, 0), random()
LIMIT 1
$$;

CREATE OR REPLACE FUNCTION game.attribute_label(p_attribute text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE p_attribute
    WHEN 'VIGOR' THEN 'Vigor' WHEN 'INTELLECT' THEN 'Intelecto' WHEN 'SPIRIT' THEN 'Espírito'
    WHEN 'CHARISMA' THEN 'Carisma' ELSE 'Disciplina' END
$$;

-- Sorteia as 3 missões do dia, uma vez. A 1ª é sempre do atributo mais fraco.
CREATE OR REPLACE FUNCTION game.ensure_daily_missions(p_user_id integer, p_date date DEFAULT CURRENT_DATE)
    RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_attr      text;
    v_has_recur boolean;
BEGIN
    IF EXISTS (SELECT 1 FROM public.daily_missions d WHERE d.user_id = p_user_id AND d.mission_date = p_date) THEN
        RETURN;
    END IF;

    -- Duas abas abertas ao mesmo tempo não sorteiam duas vezes.
    PERFORM pg_advisory_xact_lock(hashtext('missions'), p_user_id);
    IF EXISTS (SELECT 1 FROM public.daily_missions d WHERE d.user_id = p_user_id AND d.mission_date = p_date) THEN
        RETURN;
    END IF;

    v_attr := game.weakest_attribute(p_user_id);
    INSERT INTO public.daily_missions (user_id, mission_date, slot, mission_key, kind, title, target, gold, attribute)
    SELECT p_user_id, p_date, 1, c.mission_key, c.kind, replace(c.title, '{area}', game.attribute_label(v_attr)),
           c.target, c.gold, v_attr
    FROM public.mission_catalog c WHERE c.mission_key = 'ATTRIBUTE_TASK';

    v_has_recur := EXISTS (SELECT 1 FROM public.recurrent_tasks r WHERE r.user_id = p_user_id AND r.is_active);

    -- Mais duas, de tipos diferentes entre si, em ordem sorteada.
    INSERT INTO public.daily_missions (user_id, mission_date, slot, mission_key, kind, title, target, gold)
    SELECT p_user_id, p_date, 1 + ROW_NUMBER() OVER (ORDER BY x.sorteio), x.mission_key, x.kind,
           replace(x.title, '{n}', x.target::text), x.target, x.gold
    FROM (
        SELECT DISTINCT ON (c.kind) c.*, random() AS sorteio
        FROM public.mission_catalog c
        WHERE c.is_active AND c.kind <> 'ATTRIBUTE_TASK' AND (c.kind <> 'RECURRENT' OR v_has_recur)
        ORDER BY c.kind, random()
    ) x
    ORDER BY x.sorteio
    LIMIT 2;
END
$$;

-- Quanto da missão já foi feito no dia.
CREATE OR REPLACE FUNCTION game.mission_progress(p_user_id integer, p_kind text, p_attribute text, p_date date)
    RETURNS integer
    LANGUAGE sql STABLE
    AS $$
WITH feitas AS (
    SELECT t.task_id, t.completed_at, t.due_date, t.recurrent_task_id, tw.xp_value
    FROM public.active_tasks t
    JOIN public.task_weights tw ON tw.weight_id = t.weight_id
    WHERE t.user_id = p_user_id AND t.status = 'COMPLETED' AND t.completed_at::date = p_date
)
SELECT CASE p_kind
    WHEN 'TASKS_COUNT'      THEN (SELECT COUNT(*) FROM feitas)::integer
    WHEN 'ATTRIBUTE_TASK'   THEN (SELECT COUNT(*) FROM feitas f WHERE game.task_attribute(f.task_id) = p_attribute)::integer
    WHEN 'ON_TIME'          THEN (SELECT COUNT(*) FROM feitas f WHERE f.completed_at <= f.due_date)::integer
    WHEN 'RECURRENT'        THEN (SELECT COUNT(*) FROM feitas f WHERE f.recurrent_task_id IS NOT NULL)::integer
    WHEN 'HARD_TASK'        THEN (SELECT COUNT(*) FROM feitas f WHERE f.xp_value >= 25)::integer
    WHEN 'XP_EARNED'        THEN game.task_xp_on(p_user_id, p_date)
    WHEN 'GOAL_BEFORE_NOON' THEN
        (game.task_xp_on(p_user_id, p_date, '12:00') >= game.daily_goal_xp(game.user_goal(p_user_id)))::integer
    ELSE 0
END
$$;

-- Marca como cumpridas (e paga o ouro, uma vez) as missões de hoje e de ontem que fecharam.
CREATE OR REPLACE FUNCTION game.settle_missions(p_user_id integer) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    m record;
BEGIN
    FOR m IN
        UPDATE public.daily_missions d
        SET completed_at = NOW()
        WHERE d.user_id = p_user_id
          AND d.completed_at IS NULL
          AND d.mission_date >= CURRENT_DATE - 1
          AND game.mission_progress(p_user_id, d.kind, d.attribute, d.mission_date) >= d.target
        RETURNING d.title, d.gold
    LOOP
        PERFORM game.add_gold(p_user_id, m.gold, 'MISSION', 'Missão: ' || m.title);
    END LOOP;
END
$$;

-- ------------------------------------------------------------
-- Expedição
-- ------------------------------------------------------------

/*
 * ouro por hora = 5 × (1 + 0,02 × nível geral) × consistência, até 12 horas.
 * Consistência: 0,5 sem meta ontem; 1,0 com meta ontem; 1,2 com sequência de 7+; 1,4 com 30+.
 */
CREATE OR REPLACE FUNCTION game.expedition(p_user_id integer)
    RETURNS TABLE(gold_ready integer, hours numeric, cap_hours integer, gold_per_hour numeric,
                  multiplier numeric, reason text, collected_at timestamptz)
    LANGUAGE plpgsql STABLE
    AS $$
DECLARE
    v_level   integer;
    v_streak  integer;
    v_met     boolean;
    v_mult    numeric;
    v_reason  text;
    v_since   timestamptz;
    v_hours   numeric;
    v_rate    numeric;
BEGIN
    SELECT COALESCE(u.current_level, 1) INTO v_level FROM public.users u WHERE u.user_id = p_user_id;
    SELECT COALESCE(us.current_streak, 0) INTO v_streak FROM public.user_streaks us WHERE us.user_id = p_user_id;
    v_met := EXISTS (SELECT 1 FROM public.user_streak_days d WHERE d.user_id = p_user_id AND d.activity_date = CURRENT_DATE - 1);
    SELECT g.expedition_collected_at INTO v_since FROM public.user_gold g WHERE g.user_id = p_user_id;
    v_since := COALESCE(v_since, NOW());

    IF COALESCE(v_streak, 0) >= 30 THEN v_mult := 1.4; v_reason := 'Sequência de 30 dias ou mais';
    ELSIF COALESCE(v_streak, 0) >= 7 THEN v_mult := 1.2; v_reason := 'Sequência de 7 dias ou mais';
    ELSIF v_met THEN v_mult := 1.0; v_reason := 'Meta cumprida ontem';
    ELSE v_mult := 0.5; v_reason := 'Meta de ontem não cumprida';
    END IF;

    v_hours := LEAST(12, GREATEST(0, EXTRACT(EPOCH FROM (NOW() - v_since)) / 3600));
    v_rate := 5 * (1 + 0.02 * COALESCE(v_level, 1)) * v_mult;

    RETURN QUERY SELECT FLOOR(v_rate * v_hours)::integer, ROUND(v_hours, 2), 12, ROUND(v_rate, 2), v_mult, v_reason, v_since;
END
$$;

-- ------------------------------------------------------------
-- API
-- ------------------------------------------------------------

/*
 * Tudo da tela "Hoje" numa chamada: meta, missões (já acertadas), baú, expedição, ouro e
 * sequência. Sorteia as missões do dia na primeira chamada.
 */
CREATE OR REPLACE FUNCTION api.today()
    RETURNS TABLE(today date, goal text, goal_xp integer, goal_progress integer, goal_met boolean,
                  missions jsonb, chest jsonb, expedition jsonb, gold integer, current_streak integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_goal    text;
    v_xp      integer;
BEGIN
    PERFORM game.ensure_gold(v_user_id);
    PERFORM game.ensure_daily_missions(v_user_id, CURRENT_DATE);
    PERFORM game.settle_missions(v_user_id);

    v_goal := game.user_goal(v_user_id);
    v_xp := game.task_xp_on(v_user_id, CURRENT_DATE);

    RETURN QUERY
    SELECT
        CURRENT_DATE,
        v_goal,
        game.daily_goal_xp(v_goal),
        v_xp,
        v_xp >= game.daily_goal_xp(v_goal),
        (SELECT jsonb_agg(jsonb_build_object(
                    'slot', d.slot, 'title', d.title, 'kind', d.kind, 'attribute', d.attribute,
                    'target', d.target, 'gold', d.gold,
                    'progress', LEAST(game.mission_progress(v_user_id, d.kind, d.attribute, d.mission_date), d.target),
                    'completed', d.completed_at IS NOT NULL) ORDER BY d.slot)
         FROM public.daily_missions d WHERE d.user_id = v_user_id AND d.mission_date = CURRENT_DATE),
        jsonb_build_object(
            'available', NOT EXISTS (SELECT 1 FROM public.daily_missions d WHERE d.user_id = v_user_id
                                     AND d.mission_date = CURRENT_DATE AND d.completed_at IS NULL)
                         AND NOT EXISTS (SELECT 1 FROM public.daily_chests c WHERE c.user_id = v_user_id AND c.chest_date = CURRENT_DATE),
            'opened', (SELECT to_jsonb(c) - 'user_id' FROM public.daily_chests c WHERE c.user_id = v_user_id AND c.chest_date = CURRENT_DATE)),
        (SELECT to_jsonb(e) FROM game.expedition(v_user_id) e),
        (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user_id),
        COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = v_user_id), 0);
END
$$;

CREATE OR REPLACE FUNCTION api.set_daily_goal(p_goal text)
    RETURNS TABLE(goal text, goal_xp integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
BEGIN
    IF p_goal IS NULL OR p_goal NOT IN ('LEVE', 'REGULAR', 'INTENSA') THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Meta inválida. Use Leve, Regular ou Intensa.';
    END IF;

    INSERT INTO public.user_daily_goal AS g (user_id, goal) VALUES (v_user_id, p_goal)
    ON CONFLICT (user_id) DO UPDATE SET goal = EXCLUDED.goal, updated_at = NOW();

    RETURN QUERY SELECT p_goal, game.daily_goal_xp(p_goal);
END
$$;

-- Abre o baú de hoje, se as 3 missões estiverem cumpridas. Sorteio aqui no servidor:
-- 75% ouro (30 a 60), 25% um escudo (vira ouro se já tiver o máximo).
CREATE OR REPLACE FUNCTION api.open_daily_chest()
    RETURNS TABLE(reward_type text, amount integer, gold integer, available_shields integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_type    text;
    v_amount  integer;
    v_granted integer;
BEGIN
    PERFORM game.ensure_daily_missions(v_user_id, CURRENT_DATE);
    PERFORM game.settle_missions(v_user_id);
    PERFORM pg_advisory_xact_lock(hashtext('chest'), v_user_id);

    IF EXISTS (SELECT 1 FROM public.daily_chests c WHERE c.user_id = v_user_id AND c.chest_date = CURRENT_DATE) THEN
        RAISE EXCEPTION USING ERRCODE = '23505', MESSAGE = 'O baú de hoje já foi aberto.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.daily_missions d WHERE d.user_id = v_user_id
               AND d.mission_date = CURRENT_DATE AND d.completed_at IS NULL) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Cumpra as 3 missões de hoje para abrir o baú.';
    END IF;

    IF random() < 0.25 THEN
        SELECT s.granted_quantity INTO v_granted
        FROM game.grant_streak_shields(v_user_id, 1, 'REWARD', NULL, 'Baú do dia') s;
    END IF;

    IF COALESCE(v_granted, 0) > 0 THEN
        v_type := 'SHIELD';
        v_amount := 1;
    ELSE
        v_type := 'GOLD';
        v_amount := 30 + floor(random() * 31)::integer;
        PERFORM game.add_gold(v_user_id, v_amount, 'CHEST', 'Baú do dia');
    END IF;

    INSERT INTO public.daily_chests (user_id, chest_date, reward_type, amount) VALUES (v_user_id, CURRENT_DATE, v_type, v_amount);

    RETURN QUERY
    SELECT v_type, v_amount,
           (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user_id),
           COALESCE((SELECT s.available_shields FROM public.user_streak_shields s WHERE s.user_id = v_user_id), 0);
END
$$;

-- Coleta o ouro da expedição e manda o personagem de volta. Menos de 1 de ouro: não coleta.
CREATE OR REPLACE FUNCTION api.collect_expedition()
    RETURNS TABLE(gold_collected integer, gold integer, hours numeric, multiplier numeric, reason text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    e         record;
    v_gold    integer;
BEGIN
    PERFORM game.ensure_gold(v_user_id);
    PERFORM 1 FROM public.user_gold g WHERE g.user_id = v_user_id FOR UPDATE;

    SELECT * INTO e FROM game.expedition(v_user_id);

    IF e.gold_ready < 1 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'A expedição ainda não juntou ouro. Volte mais tarde.';
    END IF;

    v_gold := game.add_gold(v_user_id, e.gold_ready, 'EXPEDITION', format('Expedição de %s h', e.hours));
    UPDATE public.user_gold g SET expedition_collected_at = NOW() WHERE g.user_id = v_user_id;

    RETURN QUERY SELECT e.gold_ready, v_gold, e.hours, e.multiplier, e.reason;
END
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
