-- ============================================================
-- Daily Level Up
-- 010: a história da evolução (versão 1.5)
--
-- Diário do herói (marcos gravados sozinhos), retrato do mês, "volta por cima" (o dia da volta
-- depois de 3+ dias fora dá XP de atributo em dobro e missões com ouro em dobro), resumo
-- semanal por notificação e os dados da tela Jornada (antes × hoje e retrospectiva do ano).
-- Exige a 009. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Tabelas
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.hero_journal (
    entry_id    SERIAL      PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    kind        TEXT        NOT NULL CHECK (kind IN ('ACCOUNT', 'CHARACTER', 'LEVEL', 'RANK', 'ATTRIBUTE', 'STREAK',
                                                     'ACHIEVEMENT', 'SKILL', 'REWARD', 'RECOVERY', 'COMEBACK')),
    ref         TEXT        NOT NULL,  -- evita o mesmo marco duas vezes (ex.: o nível "13")
    title       TEXT        NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, kind, ref)
);
CREATE INDEX IF NOT EXISTS hero_journal_user_idx ON public.hero_journal(user_id, occurred_at DESC);

-- A ficha guardada uma vez por mês (na primeira visita do mês).
CREATE TABLE IF NOT EXISTS public.character_snapshots (
    user_id    INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    month      DATE        NOT NULL,
    appearance JSONB       NOT NULL,
    level      INTEGER     NOT NULL,
    rank       TEXT        NOT NULL,
    attributes JSONB       NOT NULL,
    stats      JSONB       NOT NULL,
    taken_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, month)
);

ALTER TABLE public.user_reminders ADD COLUMN IF NOT EXISTS weekly_summary BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.push_log DROP CONSTRAINT IF EXISTS push_log_kind_check;
ALTER TABLE public.push_log ADD CONSTRAINT push_log_kind_check CHECK (kind IN ('REMINDER', 'NIGHT', 'WEEKLY'));

REVOKE ALL ON public.hero_journal, public.character_snapshots FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.hero_journal_entry_id_seq FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.hero_journal, public.character_snapshots FROM %I', r);
        END IF;
    END LOOP;
END
$$;

-- ------------------------------------------------------------
-- Diário do herói: textos e gravação
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.rank_label(p_rank text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE p_rank WHEN 'APRENDIZ' THEN 'Aprendiz' WHEN 'AVENTUREIRO' THEN 'Aventureiro' WHEN 'VETERANO' THEN 'Veterano'
                   WHEN 'MESTRE' THEN 'Mestre' WHEN 'LENDA' THEN 'Lenda' ELSE 'Novato' END
$$;

CREATE OR REPLACE FUNCTION game.journal(p_user_id integer, p_kind text, p_ref text, p_title text, p_at timestamptz DEFAULT NOW())
    RETURNS void
    LANGUAGE sql
    SET search_path TO 'public', 'pg_temp'
    AS $$
INSERT INTO public.hero_journal (user_id, kind, ref, title, occurred_at)
VALUES (p_user_id, p_kind, p_ref, p_title, COALESCE(p_at, NOW()))
ON CONFLICT (user_id, kind, ref) DO NOTHING
$$;

-- Marcos de sequência que entram no diário (o primeiro de cada).
CREATE OR REPLACE FUNCTION game.journal_streak_marks() RETURNS integer[]
    LANGUAGE sql IMMUTABLE AS $$ SELECT ARRAY[7, 14, 30, 60, 100, 180, 365] $$;

-- Gatilhos: cada um grava o marco do evento que o banco acabou de registrar.
CREATE OR REPLACE FUNCTION game.journal_on_level() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    n integer;
BEGIN
    FOR n IN COALESCE(OLD.current_level, 1) + 1 .. COALESCE(NEW.current_level, 1) LOOP
        PERFORM game.journal(NEW.user_id, 'LEVEL', n::text, format('Chegou ao nível %s', n));
        IF game.rank_for_level(n) <> game.rank_for_level(n - 1) THEN
            PERFORM game.journal(NEW.user_id, 'RANK', game.rank_for_level(n),
                                 format('Virou %s', game.rank_label(game.rank_for_level(n))));
        END IF;
    END LOOP;
    RETURN NEW;
END
$$;

CREATE OR REPLACE FUNCTION game.journal_on_attribute() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_old integer := (SELECT l.level FROM game.attribute_level(CASE WHEN TG_OP = 'UPDATE' THEN OLD.xp ELSE 0 END) l);
    v_new integer := (SELECT l.level FROM game.attribute_level(NEW.xp) l);
    n integer;
BEGIN
    -- De 5 em 5 níveis, para o diário não virar uma lista de todos os níveis.
    FOR n IN v_old + 1 .. v_new LOOP
        IF n % 5 = 0 THEN
            PERFORM game.journal(NEW.user_id, 'ATTRIBUTE', NEW.attribute || ':' || n,
                                 format('%s chegou ao nível %s', game.attribute_label(NEW.attribute), n));
        END IF;
    END LOOP;
    RETURN NEW;
END
$$;

CREATE OR REPLACE FUNCTION game.journal_on_streak() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    m integer;
BEGIN
    FOREACH m IN ARRAY game.journal_streak_marks() LOOP
        IF NEW.current_streak >= m AND (TG_OP = 'INSERT' OR OLD.current_streak < m) THEN
            PERFORM game.journal(NEW.user_id, 'STREAK', m::text, format('🔥 Sequência de %s dias', m));
        END IF;
    END LOOP;
    RETURN NEW;
END
$$;

CREATE OR REPLACE FUNCTION game.journal_on_event() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    CASE TG_TABLE_NAME
    WHEN 'characters' THEN
        PERFORM game.journal(NEW.user_id, 'CHARACTER', '1', format('%s começou a jornada', NEW.name), NEW.created_at);
    WHEN 'user_achievements' THEN
        PERFORM game.journal(NEW.user_id, 'ACHIEVEMENT', NEW.achievement_id::text,
            '🏆 Conquista: ' || (SELECT a.title FROM public.achievements a WHERE a.achievement_id = NEW.achievement_id),
            COALESCE(NEW.achieved_at, NOW()));
    WHEN 'user_skills' THEN
        IF (SELECT n.notable FROM public.skill_nodes n WHERE n.node_key = NEW.node_key) THEN
            PERFORM game.journal(NEW.user_id, 'SKILL', NEW.node_key,
                '🌳 Habilidade: ' || (SELECT n.title FROM public.skill_nodes n WHERE n.node_key = NEW.node_key), NEW.unlocked_at);
        END IF;
    WHEN 'user_rewards' THEN
        PERFORM game.journal(NEW.user_id, 'REWARD', NEW.user_reward_id::text,
            '🎁 Resgatou: ' || (SELECT r.title FROM public.rewards r WHERE r.reward_id = NEW.reward_id),
            COALESCE(NEW.purchased_at, NOW()));
    WHEN 'streak_recoveries' THEN
        PERFORM game.journal(NEW.user_id, 'RECOVERY', NEW.recovered_date::text, '🔥 Recuperou a sequência', NEW.created_at);
    END CASE;
    RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS journal_level ON public.users;
CREATE TRIGGER journal_level AFTER UPDATE OF current_level ON public.users
    FOR EACH ROW WHEN (NEW.current_level > OLD.current_level) EXECUTE FUNCTION game.journal_on_level();
DROP TRIGGER IF EXISTS journal_attribute ON public.character_attributes;
CREATE TRIGGER journal_attribute AFTER INSERT OR UPDATE OF xp ON public.character_attributes
    FOR EACH ROW EXECUTE FUNCTION game.journal_on_attribute();
DROP TRIGGER IF EXISTS journal_streak ON public.user_streaks;
CREATE TRIGGER journal_streak AFTER INSERT OR UPDATE OF current_streak ON public.user_streaks
    FOR EACH ROW EXECUTE FUNCTION game.journal_on_streak();
DROP TRIGGER IF EXISTS journal_character ON public.characters;
CREATE TRIGGER journal_character AFTER INSERT ON public.characters FOR EACH ROW EXECUTE FUNCTION game.journal_on_event();
DROP TRIGGER IF EXISTS journal_achievement ON public.user_achievements;
CREATE TRIGGER journal_achievement AFTER INSERT ON public.user_achievements FOR EACH ROW EXECUTE FUNCTION game.journal_on_event();
DROP TRIGGER IF EXISTS journal_skill ON public.user_skills;
CREATE TRIGGER journal_skill AFTER INSERT ON public.user_skills FOR EACH ROW EXECUTE FUNCTION game.journal_on_event();
DROP TRIGGER IF EXISTS journal_reward ON public.user_rewards;
CREATE TRIGGER journal_reward AFTER INSERT ON public.user_rewards FOR EACH ROW EXECUTE FUNCTION game.journal_on_event();
DROP TRIGGER IF EXISTS journal_recovery ON public.streak_recoveries;
CREATE TRIGGER journal_recovery AFTER INSERT ON public.streak_recoveries FOR EACH ROW EXECUTE FUNCTION game.journal_on_event();

-- Preenche o diário com o que já aconteceu e tem data guardada. Os níveis de atributo do
-- passado não têm data e ficam de fora; os próximos entram pelo gatilho.
CREATE OR REPLACE FUNCTION game.backfill_journal() RETURNS void
    LANGUAGE sql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
INSERT INTO public.hero_journal (user_id, kind, ref, title, occurred_at)
SELECT u.user_id, 'ACCOUNT', '1', 'Criou a conta', u.created_at FROM public.users u WHERE u.created_at IS NOT NULL
UNION ALL
SELECT c.user_id, 'CHARACTER', '1', format('%s começou a jornada', c.name), c.created_at FROM public.characters c
UNION ALL
SELECT ua.user_id, 'ACHIEVEMENT', ua.achievement_id::text, '🏆 Conquista: ' || a.title, COALESCE(ua.achieved_at, NOW())
FROM public.user_achievements ua JOIN public.achievements a ON a.achievement_id = ua.achievement_id
UNION ALL
SELECT us.user_id, 'SKILL', us.node_key, '🌳 Habilidade: ' || n.title, us.unlocked_at
FROM public.user_skills us JOIN public.skill_nodes n ON n.node_key = us.node_key WHERE n.notable
UNION ALL
SELECT ur.user_id, 'REWARD', ur.user_reward_id::text, '🎁 Resgatou: ' || r.title, COALESCE(ur.purchased_at, NOW())
FROM public.user_rewards ur JOIN public.rewards r ON r.reward_id = ur.reward_id
UNION ALL
SELECT sr.user_id, 'RECOVERY', sr.recovered_date::text, '🔥 Recuperou a sequência', sr.created_at FROM public.streak_recoveries sr
UNION ALL
-- Níveis: a primeira vez que o XP acumulado passou do mínimo de cada nível.
SELECT x.user_id, 'LEVEL', l.level_number::text, format('Chegou ao nível %s', l.level_number), MIN(x.created_at)
FROM public.xp_history x
JOIN public.users u ON u.user_id = x.user_id
JOIN public.levels l ON l.level_number BETWEEN 2 AND u.current_level AND x.accumulated_xp >= l.xp_required
WHERE x.created_at IS NOT NULL
GROUP BY x.user_id, l.level_number
UNION ALL
-- Sequências: o dia em que cada trecho de dias seguidos bateu cada marco (o primeiro).
SELECT s.user_id, 'STREAK', m::text, format('🔥 Sequência de %s dias', m), MIN(s.run_start + m - 1)::timestamptz
FROM (
    SELECT d.user_id, MIN(d.activity_date) AS run_start, COUNT(*) AS run_length
    FROM (SELECT usd.user_id, usd.activity_date,
                 usd.activity_date - (ROW_NUMBER() OVER (PARTITION BY usd.user_id ORDER BY usd.activity_date))::integer AS grp
          FROM public.user_streak_days usd) d
    GROUP BY d.user_id, d.grp
) s
CROSS JOIN unnest(game.journal_streak_marks()) AS m
WHERE s.run_length >= m
GROUP BY s.user_id, m
ON CONFLICT (user_id, kind, ref) DO NOTHING;

-- Patentes a partir dos níveis já preenchidos.

INSERT INTO public.hero_journal (user_id, kind, ref, title, occurred_at)
SELECT j.user_id, 'RANK', game.rank_for_level(j.ref::integer),
       format('Virou %s', game.rank_label(game.rank_for_level(j.ref::integer))), j.occurred_at
FROM public.hero_journal j
WHERE j.kind = 'LEVEL' AND j.ref::integer IN (5, 10, 20, 35, 50)
ON CONFLICT (user_id, kind, ref) DO NOTHING;
$$;
REVOKE EXECUTE ON FUNCTION game.backfill_journal() FROM PUBLIC;

SELECT game.backfill_journal();

-- ------------------------------------------------------------
-- Volta por cima
-- ------------------------------------------------------------

-- Dias inteiros fora antes de hoje (3 ou mais = volta por cima), contando a última tarefa
-- concluída antes de hoje. NULL se não é dia de volta ou se a pessoa nunca concluiu nada.
CREATE OR REPLACE FUNCTION game.comeback_days(p_user_id integer, p_day date DEFAULT CURRENT_DATE) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT CASE WHEN last IS NOT NULL AND p_day - last - 1 >= 3 THEN p_day - last - 1 END
FROM (SELECT MAX(t.completed_at::date) AS last FROM public.active_tasks t
      WHERE t.user_id = p_user_id AND t.status = 'COMPLETED' AND t.completed_at::date < p_day) x
$$;

-- Missões: igual à 007, com ouro em dobro nas missões do dia da volta.
CREATE OR REPLACE FUNCTION game.settle_missions(p_user_id integer) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    m record;
    v_bonus numeric := 1 + game.skill_bonus(p_user_id, 'MISSION_GOLD') / 100;
    v_comeback boolean := game.comeback_days(p_user_id) IS NOT NULL;
BEGIN
    FOR m IN
        UPDATE public.daily_missions d
        SET completed_at = NOW()
        WHERE d.user_id = p_user_id
          AND d.completed_at IS NULL
          AND d.mission_date >= CURRENT_DATE - 1
          AND game.mission_progress(p_user_id, d.kind, d.attribute, d.mission_date) >= d.target
        RETURNING d.title, d.gold, d.mission_date
    LOOP
        PERFORM game.add_gold(p_user_id,
            ROUND(m.gold * v_bonus * CASE WHEN v_comeback AND m.mission_date = CURRENT_DATE THEN 2 ELSE 1 END)::integer,
            'MISSION', 'Missão: ' || m.title);
    END LOOP;
END
$$;

-- Concluir tarefa: igual à 007, com XP de atributo em dobro no dia da volta. As colunas não
-- mudam (o app sabe da volta por api.today).
CREATE OR REPLACE FUNCTION api.complete_task(p_task_id integer)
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
    v_comeback integer := game.comeback_days(game.require_user());  -- antes de concluir: a tarefa de agora não conta
    v_character public.characters%ROWTYPE;
    v_focus boolean := false;
    v_bonus numeric := 0;
    v_gain integer;
    v_before integer;
    v_after integer;
BEGIN
    SELECT * INTO r FROM game.complete_task_core(p_task_id) LIMIT 1;

    SELECT * INTO v_character FROM public.characters c WHERE c.user_id = v_user_id;
    v_focus := FOUND AND v_attribute = ANY (v_character.focus) AND NOW() < v_character.created_at + INTERVAL '28 days';

    -- Os bônus somam: foco +10%, árvore (do atributo e de todos), 1ª tarefa do dia.
    IF v_focus THEN v_bonus := v_bonus + 0.10; END IF;
    v_bonus := v_bonus + (game.skill_bonus(v_user_id, 'ATTR_XP_' || v_attribute)
                          + game.skill_bonus(v_user_id, 'ALL_ATTR_XP')) / 100;
    IF (SELECT COUNT(*) FROM public.xp_history h
        WHERE h.user_id = v_user_id AND h.source_type = 'TASK' AND h.transaction_type = 'EARNED'
          AND h.created_at::date = CURRENT_DATE) = 1 THEN
        v_bonus := v_bonus + game.skill_bonus(v_user_id, 'FIRST_TASK_XP') / 100;
    END IF;

    -- Volta por cima: o dobro em cima de tudo, só no XP do atributo.
    v_gain := ROUND(COALESCE(r.xp_awarded, 0) * (1 + v_bonus) * CASE WHEN v_comeback IS NOT NULL THEN 2 ELSE 1 END)::integer;
    IF v_comeback IS NOT NULL THEN
        PERFORM game.journal(v_user_id, 'COMEBACK', CURRENT_DATE::text, format('💥 Volta por cima depois de %s dias fora', v_comeback));
    END IF;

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

-- ------------------------------------------------------------
-- Retrato do mês
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.take_snapshot(p_user_id integer) RETURNS void
    LANGUAGE sql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
INSERT INTO public.character_snapshots (user_id, month, appearance, level, rank, attributes, stats)
SELECT c.user_id, date_trunc('month', CURRENT_DATE)::date, c.appearance, COALESCE(u.current_level, 1),
       game.rank_for_level(COALESCE(u.current_level, 1)), game.character_attributes_json(c.user_id),
       jsonb_build_object(
           'tasks_completed', (SELECT COUNT(*) FROM public.active_tasks t WHERE t.user_id = c.user_id AND t.status = 'COMPLETED'),
           'current_streak', COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = c.user_id), 0),
           'xp', COALESCE(u.current_xp, 0))
FROM public.characters c JOIN public.users u ON u.user_id = c.user_id
WHERE c.user_id = p_user_id
ON CONFLICT (user_id, month) DO NOTHING
$$;

-- Tela Hoje: igual à 005, mais o retrato do mês e a volta por cima.
DROP FUNCTION IF EXISTS api.today();
CREATE FUNCTION api.today()
    RETURNS TABLE(today date, goal text, goal_xp integer, goal_progress integer, goal_met boolean,
                  missions jsonb, chest jsonb, expedition jsonb, gold integer, current_streak integer,
                  comeback jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_goal    text;
    v_xp      integer;
    v_away    integer;
BEGIN
    PERFORM game.ensure_gold(v_user_id);
    PERFORM game.ensure_daily_missions(v_user_id, CURRENT_DATE);
    PERFORM game.settle_missions(v_user_id);
    PERFORM game.take_snapshot(v_user_id);

    v_goal := game.user_goal(v_user_id);
    v_xp := game.task_xp_on(v_user_id, CURRENT_DATE);
    v_away := game.comeback_days(v_user_id);

    RETURN QUERY
    SELECT
        CURRENT_DATE,
        v_goal,
        game.daily_goal_xp(v_goal),
        v_xp,
        v_xp >= game.daily_goal_xp(v_goal),
        (SELECT jsonb_agg(jsonb_build_object(
                    'slot', d.slot, 'title', d.title, 'kind', d.kind, 'attribute', d.attribute,
                    'target', d.target, 'gold', d.gold * CASE WHEN v_away IS NOT NULL THEN 2 ELSE 1 END,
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
        COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = v_user_id), 0),
        CASE WHEN v_away IS NOT NULL THEN jsonb_build_object('days_away', v_away) END;
END
$$;

-- ------------------------------------------------------------
-- Tela Jornada
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION api.journey(p_year integer DEFAULT NULL)
    RETURNS TABLE(day_one jsonb, now jsonb, stats jsonb, journal jsonb, snapshots jsonb, year jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_year    integer := COALESCE(p_year, EXTRACT(YEAR FROM CURRENT_DATE)::integer);
    v_from    date := make_date(v_year, 1, 1);
    v_to      date := make_date(v_year + 1, 1, 1);
BEGIN
    PERFORM game.take_snapshot(v_user_id);

    RETURN QUERY
    SELECT
        c.day_one,
        jsonb_build_object('appearance', c.appearance, 'name', c.name, 'level', COALESCE(u.current_level, 1),
                           'rank', game.rank_for_level(COALESCE(u.current_level, 1)),
                           'attributes', game.character_attributes_json(v_user_id)),
        jsonb_build_object(
            'tasks_completed', (SELECT COUNT(*) FROM public.active_tasks t WHERE t.user_id = v_user_id AND t.status = 'COMPLETED'),
            'active_days', (SELECT COUNT(DISTINCT t.completed_at::date) FROM public.active_tasks t
                            WHERE t.user_id = v_user_id AND t.status = 'COMPLETED'),
            'longest_streak', COALESCE((SELECT us.longest_streak FROM public.user_streaks us WHERE us.user_id = v_user_id), 0),
            'current_streak', COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = v_user_id), 0),
            'achievements', (SELECT COUNT(*) FROM public.user_achievements ua WHERE ua.user_id = v_user_id),
            'days_since_start', CURRENT_DATE - COALESCE(c.created_at, u.created_at)::date),
        COALESCE((SELECT jsonb_agg(jsonb_build_object('kind', j.kind, 'title', j.title, 'at', j.occurred_at)
                                   ORDER BY j.occurred_at DESC, j.entry_id DESC)
                  FROM (SELECT * FROM public.hero_journal j WHERE j.user_id = v_user_id
                        ORDER BY j.occurred_at DESC, j.entry_id DESC LIMIT 200) j), '[]'),
        COALESCE((SELECT jsonb_agg(jsonb_build_object('month', s.month, 'appearance', s.appearance, 'level', s.level,
                                                      'rank', s.rank, 'attributes', s.attributes, 'stats', s.stats)
                                   ORDER BY s.month)
                  FROM public.character_snapshots s WHERE s.user_id = v_user_id), '[]'),
        jsonb_build_object(
            'year', v_year,
            'tasks_completed', (SELECT COUNT(*) FROM public.active_tasks t WHERE t.user_id = v_user_id
                                AND t.status = 'COMPLETED' AND t.completed_at >= v_from AND t.completed_at < v_to),
            'xp', COALESCE((SELECT SUM(h.xp_amount) FROM public.xp_history h WHERE h.user_id = v_user_id
                            AND h.transaction_type = 'EARNED' AND h.created_at >= v_from AND h.created_at < v_to), 0),
            'active_days', (SELECT COUNT(DISTINCT t.completed_at::date) FROM public.active_tasks t WHERE t.user_id = v_user_id
                            AND t.status = 'COMPLETED' AND t.completed_at >= v_from AND t.completed_at < v_to),
            'levels_gained', (SELECT COUNT(*) FROM public.hero_journal j WHERE j.user_id = v_user_id AND j.kind = 'LEVEL'
                              AND j.occurred_at >= v_from AND j.occurred_at < v_to),
            'achievements', (SELECT COUNT(*) FROM public.user_achievements ua WHERE ua.user_id = v_user_id
                             AND ua.achieved_at >= v_from AND ua.achieved_at < v_to),
            'top_attribute', (SELECT COALESCE(t.attribute, 'DISCIPLINE') FROM public.active_tasks t WHERE t.user_id = v_user_id
                              AND t.status = 'COMPLETED' AND t.completed_at >= v_from AND t.completed_at < v_to
                              GROUP BY 1 ORDER BY COUNT(*) DESC LIMIT 1),
            'best_month', (SELECT EXTRACT(MONTH FROM t.completed_at)::integer FROM public.active_tasks t WHERE t.user_id = v_user_id
                           AND t.status = 'COMPLETED' AND t.completed_at >= v_from AND t.completed_at < v_to
                           GROUP BY 1 ORDER BY COUNT(*) DESC, 1 LIMIT 1))
    FROM public.users u
    LEFT JOIN public.characters c ON c.user_id = u.user_id
    WHERE u.user_id = v_user_id;
END
$$;

-- ------------------------------------------------------------
-- Resumo semanal por notificação (domingo, a partir das 18 h)
-- ------------------------------------------------------------

DROP FUNCTION IF EXISTS api.push_config();
CREATE FUNCTION api.push_config()
    RETURNS TABLE(public_key text, enabled boolean, reminder_hour smallint, night_warning boolean, devices integer,
                  weekly_summary boolean)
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
        (SELECT COUNT(*)::integer FROM public.push_subscriptions p WHERE p.user_id = v_user_id),
        COALESCE(r.weekly_summary, TRUE)
    FROM (SELECT 1) one
    LEFT JOIN public.user_reminders r ON r.user_id = v_user_id;
END
$$;

DROP FUNCTION IF EXISTS api.set_reminders(boolean, integer, boolean);
CREATE OR REPLACE FUNCTION api.set_reminders(p_enabled boolean, p_reminder_hour integer, p_night_warning boolean,
                                             p_weekly_summary boolean DEFAULT TRUE)
    RETURNS TABLE(enabled boolean, reminder_hour smallint, night_warning boolean, weekly_summary boolean)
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
    INSERT INTO public.user_reminders AS r (user_id, enabled, reminder_hour, night_warning, weekly_summary)
    VALUES (v_user_id, COALESCE(p_enabled, TRUE), p_reminder_hour, COALESCE(p_night_warning, TRUE), COALESCE(p_weekly_summary, TRUE))
    ON CONFLICT (user_id) DO UPDATE
        SET enabled = EXCLUDED.enabled, reminder_hour = EXCLUDED.reminder_hour,
            night_warning = EXCLUDED.night_warning, weekly_summary = EXCLUDED.weekly_summary
    RETURNING r.enabled, r.reminder_hour, r.night_warning, r.weekly_summary;
END
$$;

-- Fila: igual à 009, mais o resumo da semana no domingo.
CREATE OR REPLACE FUNCTION game.push_due_users(p_now timestamp DEFAULT LOCALTIMESTAMP)
    RETURNS TABLE(user_id integer, kind text, title text, body text, url text)
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
WITH base AS (
    SELECT
        r.user_id, r.reminder_hour, r.night_warning, r.weekly_summary,
        EXTRACT(HOUR FROM p_now)::integer AS hour,
        GREATEST(game.daily_goal_xp(game.user_goal(r.user_id)) - game.task_xp_on(r.user_id, p_now::date), 0) AS missing,
        COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = r.user_id), 0) AS streak,
        (SELECT COUNT(*) FROM public.active_tasks t
         WHERE t.user_id = r.user_id AND t.status = 'PENDING' AND t.due_date::date = p_now::date)::integer AS due_today
    FROM public.user_reminders r
    WHERE r.enabled AND EXISTS (SELECT 1 FROM public.push_subscriptions p WHERE p.user_id = r.user_id)
),
week AS (
    SELECT b.user_id, b.streak,
        (SELECT COUNT(*) FROM public.active_tasks t WHERE t.user_id = b.user_id AND t.status = 'COMPLETED'
           AND t.completed_at >= date_trunc('week', p_now) AND t.completed_at <= p_now)::integer AS tasks,
        (SELECT COUNT(*) FROM public.active_tasks t WHERE t.user_id = b.user_id AND t.status = 'COMPLETED'
           AND t.completed_at >= date_trunc('week', p_now) - INTERVAL '7 days' AND t.completed_at < date_trunc('week', p_now))::integer AS last_tasks,
        COALESCE((SELECT SUM(h.xp_amount) FROM public.xp_history h WHERE h.user_id = b.user_id AND h.transaction_type = 'EARNED'
           AND h.created_at >= date_trunc('week', p_now) AND h.created_at <= p_now), 0)::integer AS xp
    FROM base b
    WHERE b.weekly_summary AND EXTRACT(DOW FROM p_now) = 0 AND b.hour BETWEEN 18 AND 23
),
due AS (
    SELECT b.user_id, 'REMINDER'::text AS kind,
           '⚡ Sua meta de hoje está esperando' AS title,
           format('Faltam %s XP para a meta.', b.missing)
               || CASE WHEN b.due_today > 0 THEN format(' %s %s para hoje.', b.due_today,
                       CASE WHEN b.due_today = 1 THEN 'tarefa vence' ELSE 'tarefas vencem' END) ELSE '' END AS body,
           './dashboard.html#today' AS url
    FROM base b WHERE b.missing > 0 AND b.hour BETWEEN b.reminder_hour AND 20
    UNION ALL
    SELECT b.user_id, 'NIGHT',
           format('🔥 Sua sequência de %s %s acaba à meia-noite', b.streak, CASE WHEN b.streak = 1 THEN 'dia' ELSE 'dias' END),
           format('Faltam %s XP para a meta.', b.missing)
               || CASE WHEN b.due_today > 0 THEN format(' %s %s para hoje.', b.due_today,
                       CASE WHEN b.due_today = 1 THEN 'tarefa vence' ELSE 'tarefas vencem' END) ELSE '' END,
           './dashboard.html#today'
    FROM base b WHERE b.night_warning AND b.missing > 0 AND b.streak > 0 AND b.hour BETWEEN 21 AND 23
    UNION ALL
    SELECT w.user_id, 'WEEKLY', '📜 Sua semana no Daily Level Up',
           format('%s %s e +%s XP', w.tasks, CASE WHEN w.tasks = 1 THEN 'tarefa' ELSE 'tarefas' END, w.xp)
               || CASE WHEN w.tasks > w.last_tasks THEN format(' (%s a mais que a semana passada)', w.tasks - w.last_tasks)
                       WHEN w.last_tasks > 0 THEN format(' (semana passada: %s)', w.last_tasks) ELSE '' END
               || CASE WHEN w.streak > 0 THEN format('. Sequência: %s %s.', w.streak, CASE WHEN w.streak = 1 THEN 'dia' ELSE 'dias' END) ELSE '.' END,
           './dashboard.html#journey'
    FROM week w
)
SELECT d.user_id, d.kind, d.title, d.body, d.url
FROM due d
WHERE NOT EXISTS (SELECT 1 FROM public.push_log l WHERE l.user_id = d.user_id AND l.kind = d.kind AND l.sent_date = p_now::date)
$$;
REVOKE EXECUTE ON FUNCTION game.push_due_users(timestamp) FROM PUBLIC;

NOTIFY pgrst, 'reload schema';

COMMIT;
