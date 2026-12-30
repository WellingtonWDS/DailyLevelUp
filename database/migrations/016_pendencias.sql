-- ============================================================
-- Daily Level Up
-- 016: pendências da árvore, das conquistas e do baú
--
-- Fecha o que as versões anteriores deixaram travado: trocar missão (1 por dia para todos, +1
-- com o nó de Intelecto), o nó "+10% de XP do baú" vira "+10% de chance de item no baú" (o baú
-- não dá XP), conquistas épicas e lendárias dão 1 PH, e o item que sai do baú fica registrado
-- no baú do dia para a tela avisar. Exige a 015. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Nós que estavam esperando mecânica
-- ------------------------------------------------------------

UPDATE public.skill_nodes
SET title = '+1 troca de missão por dia', coming_soon = NULL, effect = 'MISSION_SWAP', effect_value = 1
WHERE node_key = 'INTELLECT_2';

UPDATE public.skill_nodes
SET title = '+10% de chance de item no baú', coming_soon = NULL, effect = 'CHEST_ITEM', effect_value = 10
WHERE node_key = 'INTELLECT_3';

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
    WHEN p_effect = 'BOSS_DAMAGE' THEN 5
    WHEN p_effect = 'MISSION_SWAP' THEN 1
    WHEN p_effect = 'CHEST_ITEM' THEN 10
    ELSE 0 END
$$;

-- ------------------------------------------------------------
-- Trocar missão
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.mission_swaps (
    user_id      INTEGER NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    mission_date DATE    NOT NULL,
    used         INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, mission_date)
);
REVOKE ALL ON public.mission_swaps FROM PUBLIC;
DO $$
DECLARE r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.mission_swaps FROM %I', r);
        END IF;
    END LOOP;
END
$$;

CREATE OR REPLACE FUNCTION game.mission_swaps_left(p_user_id integer) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT GREATEST(1 + game.skill_bonus(p_user_id, 'MISSION_SWAP')::integer
    - COALESCE((SELECT s.used FROM public.mission_swaps s WHERE s.user_id = p_user_id AND s.mission_date = CURRENT_DATE), 0), 0)
$$;

-- Troca uma missão de hoje (a 2ª ou a 3ª; a 1ª é sempre do atributo mais fraco) por outra de
-- tipo diferente. Só entram as que ainda não estão cumpridas, senão a troca pagaria ouro na hora.
CREATE OR REPLACE FUNCTION api.swap_mission(p_slot integer)
    RETURNS TABLE(slot integer, title text, swaps_left integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user integer := game.require_user();
    v_new  public.mission_catalog%ROWTYPE;
BEGIN
    PERFORM game.ensure_daily_missions(v_user, CURRENT_DATE);
    PERFORM game.settle_missions(v_user);
    PERFORM pg_advisory_xact_lock(hashtext('missions'), v_user);

    IF p_slot NOT IN (2, 3) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Só a 2ª e a 3ª missão podem ser trocadas.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.daily_missions d WHERE d.user_id = v_user AND d.mission_date = CURRENT_DATE
                   AND d.slot = p_slot AND d.completed_at IS NULL) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Essa missão já foi cumprida.';
    END IF;
    IF game.mission_swaps_left(v_user) < 1 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'As trocas de hoje acabaram. Amanhã tem mais.';
    END IF;

    SELECT c.* INTO v_new FROM public.mission_catalog c
    WHERE c.is_active AND c.kind <> 'ATTRIBUTE_TASK'
      AND c.kind NOT IN (SELECT d.kind FROM public.daily_missions d WHERE d.user_id = v_user AND d.mission_date = CURRENT_DATE)
      AND (c.kind <> 'RECURRENT' OR EXISTS (SELECT 1 FROM public.recurrent_tasks r WHERE r.user_id = v_user AND r.is_active))
      AND game.mission_progress(v_user, c.kind, NULL, CURRENT_DATE) < c.target
    ORDER BY random() LIMIT 1;
    IF v_new.mission_key IS NULL THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Não há outra missão para trocar agora.';
    END IF;

    UPDATE public.daily_missions d
    SET mission_key = v_new.mission_key, kind = v_new.kind, title = replace(v_new.title, '{n}', v_new.target::text),
        target = v_new.target, gold = v_new.gold, attribute = NULL
    WHERE d.user_id = v_user AND d.mission_date = CURRENT_DATE AND d.slot = p_slot;

    INSERT INTO public.mission_swaps AS s (user_id, mission_date, used) VALUES (v_user, CURRENT_DATE, 1)
    ON CONFLICT (user_id, mission_date) DO UPDATE SET used = s.used + 1;

    RETURN QUERY SELECT p_slot, replace(v_new.title, '{n}', v_new.target::text), game.mission_swaps_left(v_user);
END
$$;

-- A tela Hoje passa a saber quantas trocas restam (o resto é igual à 010).
CREATE OR REPLACE FUNCTION api.today()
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
    v_swaps   integer;
BEGIN
    PERFORM game.ensure_gold(v_user_id);
    PERFORM game.ensure_daily_missions(v_user_id, CURRENT_DATE);
    PERFORM game.settle_missions(v_user_id);
    PERFORM game.take_snapshot(v_user_id);

    v_goal := game.user_goal(v_user_id);
    v_xp := game.task_xp_on(v_user_id, CURRENT_DATE);
    v_away := game.comeback_days(v_user_id);
    v_swaps := game.mission_swaps_left(v_user_id);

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
                    'completed', d.completed_at IS NOT NULL,
                    'swappable', d.slot > 1 AND d.completed_at IS NULL AND v_swaps > 0) ORDER BY d.slot)
         FROM public.daily_missions d WHERE d.user_id = v_user_id AND d.mission_date = CURRENT_DATE),
        jsonb_build_object(
            'available', NOT EXISTS (SELECT 1 FROM public.daily_missions d WHERE d.user_id = v_user_id
                                     AND d.mission_date = CURRENT_DATE AND d.completed_at IS NULL)
                         AND NOT EXISTS (SELECT 1 FROM public.daily_chests c WHERE c.user_id = v_user_id AND c.chest_date = CURRENT_DATE),
            'opened', (SELECT to_jsonb(c) - 'user_id' FROM public.daily_chests c WHERE c.user_id = v_user_id AND c.chest_date = CURRENT_DATE),
            'swaps_left', v_swaps),
        (SELECT to_jsonb(e) FROM game.expedition(v_user_id) e),
        (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user_id),
        COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = v_user_id), 0),
        CASE WHEN v_away IS NOT NULL THEN jsonb_build_object('days_away', v_away) END;
END
$$;

-- ------------------------------------------------------------
-- Item do baú: chance maior com o nó e registro no baú do dia
-- ------------------------------------------------------------

ALTER TABLE public.daily_chests ADD COLUMN IF NOT EXISTS item_name TEXT;

-- Agora antes de gravar o baú, para o nome do item ir junto no registro.
CREATE OR REPLACE FUNCTION game.chest_item() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_item public.equipment_items%ROWTYPE;
BEGIN
    IF random() >= COALESCE(NULLIF(current_setting('dlu.chest_item_chance', true), '')::numeric, 0.15)
                   + game.skill_bonus(NEW.user_id, 'CHEST_ITEM') / 100 THEN
        RETURN NEW;
    END IF;
    SELECT i.* INTO v_item FROM public.equipment_items i
    WHERE i.source = 'CHEST' AND NOT EXISTS (SELECT 1 FROM public.user_items ui WHERE ui.user_id = NEW.user_id AND ui.item_key = i.item_key)
    ORDER BY random() LIMIT 1;
    IF v_item.item_key IS NOT NULL THEN
        PERFORM game.grant_item(NEW.user_id, v_item.item_key);
        NEW.item_name := v_item.name;
    END IF;
    RETURN NEW;
END
$$;
DROP TRIGGER IF EXISTS chest_item ON public.daily_chests;
CREATE TRIGGER chest_item BEFORE INSERT ON public.daily_chests FOR EACH ROW EXECUTE FUNCTION game.chest_item();

-- Mesma abertura da 007, devolvendo também o item que saiu.
DROP FUNCTION IF EXISTS api.open_daily_chest();
CREATE FUNCTION api.open_daily_chest()
    RETURNS TABLE(reward_type text, amount integer, gold integer, available_shields integer, item_name text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_user_id integer := game.require_user();
    v_type    text;
    v_amount  integer;
    v_granted integer;
    v_item    text;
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

    INSERT INTO public.daily_chests AS c (user_id, chest_date, reward_type, amount) VALUES (v_user_id, CURRENT_DATE, v_type, v_amount)
    RETURNING c.item_name INTO v_item;

    RETURN QUERY
    SELECT v_type, v_amount,
           (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user_id),
           COALESCE((SELECT s.available_shields FROM public.user_streak_shields s WHERE s.user_id = v_user_id), 0),
           v_item;
END
$$;

-- ------------------------------------------------------------
-- PH por conquistas: 1 por conquista épica ou lendária
-- ------------------------------------------------------------

DROP FUNCTION IF EXISTS game.skill_points(integer);
CREATE FUNCTION game.skill_points(p_user_id integer)
    RETURNS TABLE(from_level integer, from_attributes integer, from_milestones integer, from_achievements integer,
                  earned integer, spent integer, available integer)
    LANGUAGE sql STABLE
    AS $$
WITH p AS (
    SELECT
        COALESCE((SELECT u.current_level FROM public.users u WHERE u.user_id = p_user_id), 1) AS lvl,
        COALESCE((SELECT SUM(a.level / 5) FROM game.attribute_levels(p_user_id) a), 0)::integer AS attr,
        (SELECT COUNT(*) FROM unnest(game.streak_milestones()) m
          WHERE m <= COALESCE((SELECT us.longest_streak FROM public.user_streaks us WHERE us.user_id = p_user_id), 0))::integer AS mil,
        (SELECT COUNT(*) FROM public.user_achievements ua JOIN public.achievements a ON a.achievement_id = ua.achievement_id
          WHERE ua.user_id = p_user_id AND a.rarity IN ('EPIC', 'LEGENDARY'))::integer AS ach,
        (SELECT COUNT(*) FROM public.user_skills s WHERE s.user_id = p_user_id)::integer AS spent
)
SELECT lvl, attr, mil, ach, lvl + attr + mil + ach, spent, lvl + attr + mil + ach - spent FROM p
$$;
REVOKE EXECUTE ON FUNCTION game.skill_points(integer), game.mission_swaps_left(integer) FROM PUBLIC;

NOTIFY pgrst, 'reload schema';

COMMIT;
