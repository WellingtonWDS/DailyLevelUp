-- ============================================================
-- Daily Level Up
-- 017: desempenho
--
-- game.attribute_level montava os 100 níveis a cada chamada (1,4 ms), e o PostgreSQL a embute
-- dentro de outras consultas: a árvore de habilidades fazia a conta 120 vezes (190 ms por
-- abertura, e a tela Hoje abre a árvore). Agora os níveis ficam numa tabela fixa, gerada uma
-- vez pela mesma fórmula, e a função só procura nela: o resultado é idêntico. A checagem de
-- conquistas também deixa de contar os tipos que a pessoa já completou.
-- Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS game.attribute_xp_levels (
    level   INTEGER PRIMARY KEY,
    xp      INTEGER NOT NULL UNIQUE,
    next_xp INTEGER
);

-- A mesma soma da 008: o nível n exige a soma de 20 × k^1,2 para k < n.
INSERT INTO game.attribute_xp_levels (level, xp, next_xp)
SELECT n, xp, LEAD(xp) OVER (ORDER BY n)
FROM (
    SELECT k + 1 AS n, ROUND(SUM(20 * POWER(k, 1.2)) OVER (ORDER BY k))::integer AS xp FROM generate_series(1, 99) AS k
    UNION ALL SELECT 1, 0
) soma
ON CONFLICT (level) DO UPDATE SET xp = EXCLUDED.xp, next_xp = EXCLUDED.next_xp;

REVOKE ALL ON game.attribute_xp_levels FROM PUBLIC;

CREATE OR REPLACE FUNCTION game.attribute_level(p_xp integer)
    RETURNS TABLE(level integer, level_xp integer, next_level_xp integer)
    LANGUAGE sql STABLE
    SET search_path TO 'game', 'pg_temp'
    AS $$
SELECT t.level, GREATEST(p_xp, 0) - t.xp, t.next_xp - t.xp
FROM game.attribute_xp_levels t
WHERE t.xp <= GREATEST(p_xp, 0)
ORDER BY t.xp DESC
LIMIT 1
$$;

-- Fora de 1..100 (não acontece no jogo) volta à soma de sempre.
CREATE OR REPLACE FUNCTION game.attribute_xp_for_level(p_level integer) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'game', 'pg_temp'
    AS $$
SELECT COALESCE((SELECT t.xp FROM game.attribute_xp_levels t WHERE t.level = p_level),
                (SELECT COALESCE(ROUND(SUM(20 * POWER(k, 1.2)))::integer, 0) FROM generate_series(1, GREATEST(p_level - 1, 0)) AS k))
$$;

-- ------------------------------------------------------------
-- Conquistas: a checagem roda a cada tarefa concluída e só precisa contar os tipos que ainda
-- têm conquista travada para a pessoa (o resto da 015 fica igual).
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.check_achievements(p_user_id integer, p_event_type character varying, p_context jsonb DEFAULT '{}'::jsonb)
    RETURNS TABLE(achievement_id integer, title character varying, description text, category character varying, requirement_type character varying,
                  requirement_value integer, rarity character varying, icon character varying, unlock_message text, xp_reward integer,
                  points_reward integer, achieved_at timestamp without time zone, claimed boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    IF p_user_id IS NULL OR p_user_id <= 0 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'O identificador do usuário é inválido.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.users u WHERE u.user_id = p_user_id) THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'O usuário informado não foi encontrado.';
    END IF;
    IF upper(btrim(COALESCE(p_event_type, ''))) NOT IN ('TASK_COMPLETED', 'MANUAL_CHECK') THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'O tipo de evento informado ainda não é suportado.';
    END IF;

    -- Sincroniza dias perdidos e escudos antes de olhar a sequência.
    PERFORM game.refresh_user_streak(p_user_id, CURRENT_DATE);

    RETURN QUERY
    WITH progress AS (
        SELECT t.rt, game.achievement_progress(p_user_id, t.rt) AS v
        -- Só os tipos que ainda têm conquista travada: os já completos não precisam de conta.
        FROM (SELECT DISTINCT a.requirement_type::text AS rt FROM public.achievements a
              WHERE a.is_active AND NOT EXISTS (SELECT 1 FROM public.user_achievements x
                                                WHERE x.user_id = p_user_id AND x.achievement_id = a.achievement_id)) t
    ),
    inserted AS (
        INSERT INTO public.user_achievements AS ua (user_id, achievement_id, achieved_at, notification_seen, claimed, claimed_at)
        SELECT p_user_id, a.achievement_id, CURRENT_TIMESTAMP, false, false, NULL
        FROM public.achievements a
        JOIN progress p ON p.rt = a.requirement_type
        WHERE a.is_active AND p.v >= a.requirement_value
          AND NOT EXISTS (SELECT 1 FROM public.user_achievements x WHERE x.user_id = p_user_id AND x.achievement_id = a.achievement_id)
        ON CONFLICT ON CONSTRAINT user_achievements_unique DO NOTHING
        RETURNING ua.achievement_id, ua.achieved_at, ua.claimed
    )
    SELECT a.achievement_id, a.title, a.description, a.category, a.requirement_type, a.requirement_value, a.rarity, a.icon,
           a.unlock_message, a.xp_reward, a.points_reward, i.achieved_at, i.claimed
    FROM inserted i JOIN public.achievements a ON a.achievement_id = i.achievement_id
    ORDER BY CASE a.rarity WHEN 'LEGENDARY' THEN 1 WHEN 'EPIC' THEN 2 WHEN 'RARE' THEN 3 WHEN 'UNCOMMON' THEN 4 WHEN 'COMMON' THEN 5 ELSE 6 END,
             a.achievement_id;
END
$$;

DROP FUNCTION IF EXISTS api.achievements();
CREATE FUNCTION api.achievements()
    RETURNS TABLE(achievement_id integer, title character varying, description text, category character varying, requirement_type character varying,
                  requirement_value integer, rarity character varying, icon character varying, unlock_message text, xp_reward integer,
                  points_reward integer, reward_streak_shields integer, is_unlocked boolean, achieved_at timestamp without time zone,
                  claimed boolean, claimed_at timestamp without time zone, notification_seen boolean, claimable boolean,
                  progress_current integer, progress_target integer, progress_percent numeric,
                  secret boolean, hint text, title_reward text, item_reward text, item_name text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    PERFORM game.check_achievements(v_me, 'MANUAL_CHECK');

    RETURN QUERY
    WITH progress AS (
        SELECT t.rt, game.achievement_progress(v_me, t.rt) AS v
        -- Só os tipos que ainda têm conquista travada: os já completos não precisam de conta.
        FROM (SELECT DISTINCT a.requirement_type::text AS rt FROM public.achievements a
              WHERE a.is_active AND NOT EXISTS (SELECT 1 FROM public.user_achievements x
                                                WHERE x.user_id = v_me AND x.achievement_id = a.achievement_id)) t
    ),
    ach AS (
        SELECT a.*, ua.achievement_id IS NOT NULL AS unlocked, ua.achieved_at AS at, COALESCE(ua.claimed, false) AS is_claimed,
               ua.claimed_at AS claimed_when, COALESCE(ua.notification_seen, false) AS seen,
               CASE WHEN ua.achievement_id IS NOT NULL THEN a.requirement_value
                    WHEN p.v IS NULL THEN NULL ELSE LEAST(p.v, a.requirement_value) END AS cur
        FROM public.achievements a
        LEFT JOIN public.user_achievements ua ON ua.achievement_id = a.achievement_id AND ua.user_id = v_me
        LEFT JOIN progress p ON p.rt = a.requirement_type
        WHERE a.is_active
    )
    SELECT r.achievement_id,
           CASE WHEN r.secret AND NOT r.unlocked THEN '???'::varchar ELSE r.title END,
           CASE WHEN r.secret AND NOT r.unlocked THEN NULL ELSE r.description END,
           r.category,
           CASE WHEN r.secret AND NOT r.unlocked THEN NULL ELSE r.requirement_type END,
           r.requirement_value, r.rarity, r.icon,
           CASE WHEN r.unlocked THEN r.unlock_message END,
           COALESCE(r.xp_reward, 0), COALESCE(r.points_reward, 0), COALESCE(r.reward_streak_shields, 0),
           r.unlocked, r.at, r.is_claimed, r.claimed_when, r.seen, r.unlocked AND NOT r.is_claimed,
           CASE WHEN r.secret AND NOT r.unlocked THEN NULL ELSE r.cur END,
           CASE WHEN r.secret AND NOT r.unlocked OR r.cur IS NULL THEN NULL ELSE r.requirement_value END,
           CASE WHEN r.unlocked THEN 100.00::numeric
                WHEN r.secret OR r.cur IS NULL OR r.requirement_value <= 0 THEN NULL
                ELSE ROUND(r.cur::numeric / r.requirement_value * 100, 2) END,
           r.secret, CASE WHEN r.secret AND NOT r.unlocked THEN r.hint END,
           CASE WHEN r.secret AND NOT r.unlocked THEN NULL ELSE r.title_reward END,
           CASE WHEN r.secret AND NOT r.unlocked THEN NULL ELSE r.item_reward END,
           CASE WHEN r.secret AND NOT r.unlocked THEN NULL ELSE (SELECT i.name FROM public.equipment_items i WHERE i.item_key = r.item_reward) END
    FROM ach r
    ORDER BY CASE WHEN r.unlocked AND NOT r.is_claimed THEN 1 WHEN r.unlocked THEN 2 ELSE 3 END,
             CASE r.rarity WHEN 'LEGENDARY' THEN 1 WHEN 'EPIC' THEN 2 WHEN 'RARE' THEN 3 WHEN 'UNCOMMON' THEN 4 WHEN 'COMMON' THEN 5 ELSE 6 END,
             r.achievement_id;
END
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
