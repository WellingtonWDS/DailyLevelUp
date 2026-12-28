-- ============================================================
-- Daily Level Up
-- 007: árvore de habilidades ampliada (versão 1.3)
--
-- 12 nós por ramo (60 no total). Cada ramo começa no marcante de camada I, passa por um nó
-- pequeno e se divide em 2 caminhos: A leva aos marcantes II e III de antes; B leva a 2
-- marcantes novos. Os efeitos viram dados (efeito + valor) somados por tipo, com teto em cada
-- tipo. Precisa da 006. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

ALTER TABLE public.skill_nodes DROP CONSTRAINT IF EXISTS skill_nodes_tier_check;
ALTER TABLE public.skill_nodes DROP CONSTRAINT IF EXISTS skill_nodes_attribute_tier_key;
ALTER TABLE public.skill_nodes ADD COLUMN IF NOT EXISTS parent_key   TEXT REFERENCES public.skill_nodes (node_key);
ALTER TABLE public.skill_nodes ADD COLUMN IF NOT EXISTS path         TEXT;
ALTER TABLE public.skill_nodes ADD COLUMN IF NOT EXISTS notable      BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.skill_nodes ADD COLUMN IF NOT EXISTS effect       TEXT;
ALTER TABLE public.skill_nodes ADD COLUMN IF NOT EXISTS effect_value NUMERIC;

-- tier passa a ser a profundidade no ramo (1 a 7).
INSERT INTO public.skill_nodes (node_key, attribute, tier, title, min_attr_level, coming_soon, parent_key, path, notable, effect, effect_value)
SELECT * FROM (VALUES
    ('VIGOR_1', 'VIGOR', 1, '+5% de XP de Vigor nas tarefas de Vigor', 1, NULL, NULL, 'T', TRUE, 'ATTR_XP_VIGOR', 5),
    ('VIGOR_S1', 'VIGOR', 2, '+1% de XP de Vigor', 2, NULL, 'VIGOR_1', 'T', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_A1', 'VIGOR', 3, '+1% de XP de Vigor', 3, NULL, 'VIGOR_S1', 'A', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_A2', 'VIGOR', 4, '+1% de XP de Vigor', 4, NULL, 'VIGOR_A1', 'A', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_2', 'VIGOR', 5, '+1 escudo máximo (4)', 5, NULL, 'VIGOR_A2', 'A', TRUE, NULL, NULL),
    ('VIGOR_A3', 'VIGOR', 6, '+1% de XP de Vigor', 10, NULL, 'VIGOR_2', 'A', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_3', 'VIGOR', 7, 'Ganha 1 escudo a cada 30 dias de sequência', 15, NULL, 'VIGOR_A3', 'A', TRUE, NULL, NULL),
    ('VIGOR_B1', 'VIGOR', 3, '+1% de XP de Vigor', 3, NULL, 'VIGOR_S1', 'B', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_B2', 'VIGOR', 4, '+1% de XP de Vigor', 6, NULL, 'VIGOR_B1', 'B', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_4', 'VIGOR', 5, '+5% de XP de Vigor', 8, NULL, 'VIGOR_B2', 'B', TRUE, 'ATTR_XP_VIGOR', 5),
    ('VIGOR_B3', 'VIGOR', 6, '+1% de XP de Vigor', 12, NULL, 'VIGOR_4', 'B', FALSE, 'ATTR_XP_VIGOR', 1),
    ('VIGOR_5', 'VIGOR', 7, '+5% de XP em todos os atributos', 20, NULL, 'VIGOR_B3', 'B', TRUE, 'ALL_ATTR_XP', 5),
    ('INTELLECT_1', 'INTELLECT', 1, '+5% de XP de Intelecto nas tarefas de Intelecto', 1, NULL, NULL, 'T', TRUE, 'ATTR_XP_INTELLECT', 5),
    ('INTELLECT_S1', 'INTELLECT', 2, '+1% de XP de Intelecto', 2, NULL, 'INTELLECT_1', 'T', FALSE, 'ATTR_XP_INTELLECT', 1),
    ('INTELLECT_A1', 'INTELLECT', 3, '+1% de XP de Intelecto', 3, NULL, 'INTELLECT_S1', 'A', FALSE, 'ATTR_XP_INTELLECT', 1),
    ('INTELLECT_A2', 'INTELLECT', 4, '+1% de XP de Intelecto', 4, NULL, 'INTELLECT_A1', 'A', FALSE, 'ATTR_XP_INTELLECT', 1),
    ('INTELLECT_2', 'INTELLECT', 5, 'Missões diárias mostram 1 opção extra para trocar', 5, 'Chega quando der para trocar missões', 'INTELLECT_A2', 'A', TRUE, NULL, NULL),
    ('INTELLECT_A3', 'INTELLECT', 6, '+1% de XP de Intelecto', 10, NULL, 'INTELLECT_2', 'A', FALSE, 'ATTR_XP_INTELLECT', 1),
    ('INTELLECT_3', 'INTELLECT', 7, '+10% de XP do baú', 15, 'Chega quando o baú der XP', 'INTELLECT_A3', 'A', TRUE, NULL, NULL),
    ('INTELLECT_B1', 'INTELLECT', 3, '+3% de ouro do baú', 3, NULL, 'INTELLECT_S1', 'B', FALSE, 'CHEST_GOLD', 3),
    ('INTELLECT_B2', 'INTELLECT', 4, '+3% de ouro do baú', 6, NULL, 'INTELLECT_B1', 'B', FALSE, 'CHEST_GOLD', 3),
    ('INTELLECT_4', 'INTELLECT', 5, '+10% de ouro do baú', 8, NULL, 'INTELLECT_B2', 'B', TRUE, 'CHEST_GOLD', 10),
    ('INTELLECT_B3', 'INTELLECT', 6, '+3% de ouro do baú', 12, NULL, 'INTELLECT_4', 'B', FALSE, 'CHEST_GOLD', 3),
    ('INTELLECT_5', 'INTELLECT', 7, '+10% de XP de Intelecto', 20, NULL, 'INTELLECT_B3', 'B', TRUE, 'ATTR_XP_INTELLECT', 10),
    ('SPIRIT_1', 'SPIRIT', 1, '+5% de XP de Espírito nas tarefas de Espírito', 1, NULL, NULL, 'T', TRUE, 'ATTR_XP_SPIRIT', 5),
    ('SPIRIT_S1', 'SPIRIT', 2, '+1% de XP de Espírito', 2, NULL, 'SPIRIT_1', 'T', FALSE, 'ATTR_XP_SPIRIT', 1),
    ('SPIRIT_A1', 'SPIRIT', 3, '+1% de XP de Espírito', 3, NULL, 'SPIRIT_S1', 'A', FALSE, 'ATTR_XP_SPIRIT', 1),
    ('SPIRIT_A2', 'SPIRIT', 4, '+1% de XP de Espírito', 4, NULL, 'SPIRIT_A1', 'A', FALSE, 'ATTR_XP_SPIRIT', 1),
    ('SPIRIT_2', 'SPIRIT', 5, 'Recuperar a sequência custa 30% menos', 5, NULL, 'SPIRIT_A2', 'A', TRUE, 'RECOVERY_DISCOUNT', 30),
    ('SPIRIT_A3', 'SPIRIT', 6, '+1% de XP de Espírito', 10, NULL, 'SPIRIT_2', 'A', FALSE, 'ATTR_XP_SPIRIT', 1),
    ('SPIRIT_3', 'SPIRIT', 7, 'A primeira tarefa do dia vale XP de atributo em dobro', 15, NULL, 'SPIRIT_A3', 'A', TRUE, 'FIRST_TASK_XP', 100),
    ('SPIRIT_B1', 'SPIRIT', 3, 'Recuperar a sequência custa 5% menos', 3, NULL, 'SPIRIT_S1', 'B', FALSE, 'RECOVERY_DISCOUNT', 5),
    ('SPIRIT_B2', 'SPIRIT', 4, 'Recuperar a sequência custa 5% menos', 6, NULL, 'SPIRIT_B1', 'B', FALSE, 'RECOVERY_DISCOUNT', 5),
    ('SPIRIT_4', 'SPIRIT', 5, '+10% de ouro das missões', 8, NULL, 'SPIRIT_B2', 'B', TRUE, 'MISSION_GOLD', 10),
    ('SPIRIT_B3', 'SPIRIT', 6, 'Recuperar a sequência custa 5% menos', 12, NULL, 'SPIRIT_4', 'B', FALSE, 'RECOVERY_DISCOUNT', 5),
    ('SPIRIT_5', 'SPIRIT', 7, 'A primeira tarefa do dia vale +50% de XP de atributo', 20, NULL, 'SPIRIT_B3', 'B', TRUE, 'FIRST_TASK_XP', 50),
    ('CHARISMA_1', 'CHARISMA', 1, '+5% de XP de Carisma nas tarefas de Carisma', 1, NULL, NULL, 'T', TRUE, 'ATTR_XP_CHARISMA', 5),
    ('CHARISMA_S1', 'CHARISMA', 2, '+1% de XP de Carisma', 2, NULL, 'CHARISMA_1', 'T', FALSE, 'ATTR_XP_CHARISMA', 1),
    ('CHARISMA_A1', 'CHARISMA', 3, '+2% de ouro da expedição', 3, NULL, 'CHARISMA_S1', 'A', FALSE, 'EXPEDITION_GOLD', 2),
    ('CHARISMA_A2', 'CHARISMA', 4, '+2% de ouro da expedição', 4, NULL, 'CHARISMA_A1', 'A', FALSE, 'EXPEDITION_GOLD', 2),
    ('CHARISMA_2', 'CHARISMA', 5, '+10% de ouro da expedição', 5, NULL, 'CHARISMA_A2', 'A', TRUE, 'EXPEDITION_GOLD', 10),
    ('CHARISMA_A3', 'CHARISMA', 6, '+2% de ouro da expedição', 10, NULL, 'CHARISMA_2', 'A', FALSE, 'EXPEDITION_GOLD', 2),
    ('CHARISMA_3', 'CHARISMA', 7, 'Bônus de time +5%', 15, 'Chega com os Times', 'CHARISMA_A3', 'A', TRUE, NULL, NULL),
    ('CHARISMA_B1', 'CHARISMA', 3, '+3% de ouro das missões', 3, NULL, 'CHARISMA_S1', 'B', FALSE, 'MISSION_GOLD', 3),
    ('CHARISMA_B2', 'CHARISMA', 4, '+3% de ouro das missões', 6, NULL, 'CHARISMA_B1', 'B', FALSE, 'MISSION_GOLD', 3),
    ('CHARISMA_4', 'CHARISMA', 5, '+10% de ouro das missões', 8, NULL, 'CHARISMA_B2', 'B', TRUE, 'MISSION_GOLD', 10),
    ('CHARISMA_B3', 'CHARISMA', 6, '+3% de ouro das missões', 12, NULL, 'CHARISMA_4', 'B', FALSE, 'MISSION_GOLD', 3),
    ('CHARISMA_5', 'CHARISMA', 7, '+10% de ouro da expedição', 20, NULL, 'CHARISMA_B3', 'B', TRUE, 'EXPEDITION_GOLD', 10),
    ('DISCIPLINE_1', 'DISCIPLINE', 1, '+5% de XP de Disciplina nas tarefas de Disciplina', 1, NULL, NULL, 'T', TRUE, 'ATTR_XP_DISCIPLINE', 5),
    ('DISCIPLINE_S1', 'DISCIPLINE', 2, '+1% de XP de Disciplina', 2, NULL, 'DISCIPLINE_1', 'T', FALSE, 'ATTR_XP_DISCIPLINE', 1),
    ('DISCIPLINE_A1', 'DISCIPLINE', 3, '+1 h no teto da expedição', 3, NULL, 'DISCIPLINE_S1', 'A', FALSE, 'EXPEDITION_HOURS', 1),
    ('DISCIPLINE_A2', 'DISCIPLINE', 4, '+1 h no teto da expedição', 4, NULL, 'DISCIPLINE_A1', 'A', FALSE, 'EXPEDITION_HOURS', 1),
    ('DISCIPLINE_2', 'DISCIPLINE', 5, '+4 h no teto da expedição', 5, NULL, 'DISCIPLINE_A2', 'A', TRUE, 'EXPEDITION_HOURS', 4),
    ('DISCIPLINE_A3', 'DISCIPLINE', 6, '+1 h no teto da expedição', 10, NULL, 'DISCIPLINE_2', 'A', FALSE, 'EXPEDITION_HOURS', 1),
    ('DISCIPLINE_3', 'DISCIPLINE', 7, '+8 h no teto da expedição', 15, NULL, 'DISCIPLINE_A3', 'A', TRUE, 'EXPEDITION_HOURS', 8),
    ('DISCIPLINE_B1', 'DISCIPLINE', 3, '+2% de ouro da expedição', 3, NULL, 'DISCIPLINE_S1', 'B', FALSE, 'EXPEDITION_GOLD', 2),
    ('DISCIPLINE_B2', 'DISCIPLINE', 4, '+2% de ouro da expedição', 6, NULL, 'DISCIPLINE_B1', 'B', FALSE, 'EXPEDITION_GOLD', 2),
    ('DISCIPLINE_4', 'DISCIPLINE', 5, '+10% de XP de Disciplina', 8, NULL, 'DISCIPLINE_B2', 'B', TRUE, 'ATTR_XP_DISCIPLINE', 10),
    ('DISCIPLINE_B3', 'DISCIPLINE', 6, '+2% de ouro da expedição', 12, NULL, 'DISCIPLINE_4', 'B', FALSE, 'EXPEDITION_GOLD', 2),
    ('DISCIPLINE_5', 'DISCIPLINE', 7, '+5% de XP em todos os atributos', 20, NULL, 'DISCIPLINE_B3', 'B', TRUE, 'ALL_ATTR_XP', 5)
) AS v(node_key, attribute, tier, title, min_attr_level, coming_soon, parent_key, path, notable, effect, effect_value)
ORDER BY tier  -- pais antes dos filhos, por causa da chave estrangeira
ON CONFLICT (node_key) DO UPDATE SET
    attribute = EXCLUDED.attribute, tier = EXCLUDED.tier, title = EXCLUDED.title,
    min_attr_level = EXCLUDED.min_attr_level, coming_soon = EXCLUDED.coming_soon,
    parent_key = EXCLUDED.parent_key, path = EXCLUDED.path, notable = EXCLUDED.notable,
    effect = EXCLUDED.effect, effect_value = EXCLUDED.effect_value;

-- Quem desbloqueou II ou III na 006 sem os nós pequenos que agora vêm antes: o nó volta a ficar
-- livre e o PH é devolvido (os PH são calculados, então basta apagar).
DO $$
BEGIN
    LOOP
        DELETE FROM public.user_skills s
        USING public.skill_nodes n
        WHERE n.node_key = s.node_key AND n.parent_key IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM public.user_skills p WHERE p.user_id = s.user_id AND p.node_key = n.parent_key);
        EXIT WHEN NOT FOUND;
    END LOOP;
END
$$;

-- ------------------------------------------------------------
-- Bônus somados por tipo, com teto
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.skill_bonus_cap(p_effect text) RETURNS numeric
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE
    WHEN p_effect LIKE 'ATTR_XP_%' THEN 25
    WHEN p_effect = 'ALL_ATTR_XP' THEN 10
    WHEN p_effect = 'FIRST_TASK_XP' THEN 150
    WHEN p_effect = 'EXPEDITION_GOLD' THEN 30
    WHEN p_effect = 'EXPEDITION_HOURS' THEN 12
    WHEN p_effect = 'RECOVERY_DISCOUNT' THEN 50
    WHEN p_effect = 'MISSION_GOLD' THEN 30
    WHEN p_effect = 'CHEST_GOLD' THEN 30
    ELSE 0 END
$$;

CREATE OR REPLACE FUNCTION game.skill_bonus(p_user_id integer, p_effect text) RETURNS numeric
    LANGUAGE sql STABLE
    AS $$
SELECT LEAST(COALESCE(SUM(n.effect_value), 0), game.skill_bonus_cap(p_effect))
FROM public.user_skills s
JOIN public.skill_nodes n ON n.node_key = s.node_key
WHERE s.user_id = p_user_id AND n.effect = p_effect
$$;

-- ------------------------------------------------------------
-- Onde os bônus valem (cópias da 005 e da 006; só o cálculo do bônus mudou)
-- ------------------------------------------------------------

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
    v_cap     integer;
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

    v_cap := 12 + game.skill_bonus(p_user_id, 'EXPEDITION_HOURS')::integer;
    v_hours := LEAST(v_cap, GREATEST(0, EXTRACT(EPOCH FROM (NOW() - v_since)) / 3600));
    v_rate := 5 * (1 + 0.02 * COALESCE(v_level, 1)) * v_mult * (1 + game.skill_bonus(p_user_id, 'EXPEDITION_GOLD') / 100);

    RETURN QUERY SELECT FLOOR(v_rate * v_hours)::integer, ROUND(v_hours, 2), v_cap, ROUND(v_rate, 2), v_mult, v_reason, v_since;
END
$$;

CREATE OR REPLACE FUNCTION game.settle_missions(p_user_id integer) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    m record;
    v_bonus numeric := 1 + game.skill_bonus(p_user_id, 'MISSION_GOLD') / 100;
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
        PERFORM game.add_gold(p_user_id, ROUND(m.gold * v_bonus)::integer, 'MISSION', 'Missão: ' || m.title);
    END LOOP;
END
$$;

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
        v_amount := ROUND((30 + floor(random() * 31)) * (1 + game.skill_bonus(v_user_id, 'CHEST_GOLD') / 100))::integer;
        PERFORM game.add_gold(v_user_id, v_amount, 'CHEST', 'Baú do dia');
    END IF;

    INSERT INTO public.daily_chests (user_id, chest_date, reward_type, amount) VALUES (v_user_id, CURRENT_DATE, v_type, v_amount);

    RETURN QUERY
    SELECT v_type, v_amount,
           (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user_id),
           COALESCE((SELECT s.available_shields FROM public.user_streak_shields s WHERE s.user_id = v_user_id), 0);
END
$$;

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

    v_gain := ROUND(COALESCE(r.xp_awarded, 0) * (1 + v_bonus))::integer;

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

CREATE OR REPLACE FUNCTION game.streak_recovery(p_user_id integer)
    RETURNS TABLE(available boolean, reason text, missed_date date, lost_streak integer,
                  run_start date, cost integer, gold integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_day   date := CURRENT_DATE - 2;
    v_lost  integer := 0;
    v_cost  integer := ROUND(300 * (1 - game.skill_bonus(p_user_id, 'RECOVERY_DISCOUNT') / 100))::integer;
    v_gold  integer;
BEGIN
    PERFORM game.refresh_user_streak(p_user_id, CURRENT_DATE);
    PERFORM game.ensure_gold(p_user_id);
    SELECT g.gold INTO v_gold FROM public.user_gold g WHERE g.user_id = p_user_id;

    IF game.day_covered(p_user_id, CURRENT_DATE - 1) OR NOT game.day_covered(p_user_id, v_day) THEN
        RETURN QUERY SELECT FALSE, 'Não há sequência quebrada ontem para recuperar.', NULL::date, 0, NULL::date, v_cost, v_gold;
        RETURN;
    END IF;

    WHILE game.day_covered(p_user_id, v_day) LOOP
        IF EXISTS (SELECT 1 FROM public.user_streak_days d WHERE d.user_id = p_user_id AND d.activity_date = v_day) THEN
            v_lost := v_lost + 1;
        END IF;
        v_day := v_day - 1;
    END LOOP;

    IF EXISTS (SELECT 1 FROM public.streak_recoveries sr
               WHERE sr.user_id = p_user_id AND date_trunc('month', sr.created_at) = date_trunc('month', NOW())) THEN
        RETURN QUERY SELECT FALSE, 'Você já recuperou a sequência este mês.', CURRENT_DATE - 1, v_lost, v_day + 1, v_cost, v_gold;
        RETURN;
    END IF;

    RETURN QUERY SELECT TRUE, NULL::text, CURRENT_DATE - 1, v_lost, v_day + 1, v_cost, v_gold;
END
$$;

-- ------------------------------------------------------------
-- API
-- ------------------------------------------------------------

DROP FUNCTION IF EXISTS api.skill_tree();
CREATE FUNCTION api.skill_tree()
    RETURNS TABLE(points jsonb, nodes jsonb, milestones jsonb, reset_cost integer, gold integer, bonuses jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user integer := game.require_user();
    v_points record;
    v_longest integer;
BEGIN
    PERFORM game.ensure_gold(v_user);
    SELECT * INTO v_points FROM game.skill_points(v_user);
    SELECT COALESCE(us.longest_streak, 0) INTO v_longest FROM public.user_streaks us WHERE us.user_id = v_user;

    RETURN QUERY
    SELECT
        to_jsonb(v_points),
        (SELECT jsonb_agg(jsonb_build_object(
                    'key', n.node_key, 'attribute', n.attribute, 'tier', n.tier, 'path', n.path,
                    'parent', n.parent_key, 'notable', n.notable, 'title', n.title,
                    'min_attribute_level', n.min_attr_level, 'attribute_level', a.level,
                    'coming_soon', n.coming_soon,
                    'unlocked', game.has_skill(v_user, n.node_key),
                    'can_unlock', NOT game.has_skill(v_user, n.node_key) AND n.coming_soon IS NULL
                                  AND a.level >= n.min_attr_level AND v_points.available > 0
                                  AND (n.parent_key IS NULL OR game.has_skill(v_user, n.parent_key)))
                ORDER BY array_position(game.attribute_keys(), n.attribute), n.tier, n.path)
         FROM public.skill_nodes n
         JOIN game.attribute_levels(v_user) a ON a.attribute = n.attribute),
        (SELECT jsonb_agg(jsonb_build_object('days', m, 'reached', m <= COALESCE(v_longest, 0)) ORDER BY m)
         FROM unnest(game.streak_milestones()) m),
        game.skill_tree_reset_cost(),
        (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user),
        (SELECT jsonb_agg(jsonb_build_object('effect', e.effect, 'value', game.skill_bonus(v_user, e.effect),
                                             'cap', game.skill_bonus_cap(e.effect)) ORDER BY e.effect)
         FROM (SELECT DISTINCT n.effect FROM public.skill_nodes n WHERE n.effect IS NOT NULL) e
         WHERE game.skill_bonus(v_user, e.effect) > 0);
END
$$;

CREATE OR REPLACE FUNCTION api.unlock_skill(p_node_key text)
    RETURNS TABLE(node_key text, available_points integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user integer := game.require_user();
    v_node public.skill_nodes%ROWTYPE;
    v_level integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('skills'), v_user);

    SELECT * INTO v_node FROM public.skill_nodes n WHERE n.node_key = p_node_key;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Habilidade inválida.';
    END IF;
    IF v_node.coming_soon IS NOT NULL THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = v_node.coming_soon || '.';
    END IF;
    IF game.has_skill(v_user, v_node.node_key) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Você já tem essa habilidade.';
    END IF;
    IF v_node.parent_key IS NOT NULL AND NOT game.has_skill(v_user, v_node.parent_key) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Desbloqueie antes o nó ligado a este.';
    END IF;
    SELECT a.level INTO v_level FROM game.attribute_levels(v_user) a WHERE a.attribute = v_node.attribute;
    IF v_level < v_node.min_attr_level THEN
        RAISE EXCEPTION USING ERRCODE = '22023',
            MESSAGE = format('Precisa de %s no nível %s.', game.attribute_label(v_node.attribute), v_node.min_attr_level);
    END IF;
    IF (SELECT p.available FROM game.skill_points(v_user) p) < 1 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Você não tem pontos de habilidade livres.';
    END IF;

    INSERT INTO public.user_skills (user_id, node_key) VALUES (v_user, v_node.node_key);
    RETURN QUERY SELECT v_node.node_key, (SELECT p.available FROM game.skill_points(v_user) p);
END
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
