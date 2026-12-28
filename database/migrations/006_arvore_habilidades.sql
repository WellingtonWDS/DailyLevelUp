-- ============================================================
-- Daily Level Up
-- 006: árvore de habilidades (versão 1.3)
--
-- Pontos de habilidade (PH), árvore com 5 ramos de 3 camadas, refazer a árvore (300 de ouro),
-- marcos de sequência (7, 30, 100, 365) e recuperar a sequência (300 de ouro, 1 vez por mês,
-- até 24 h depois de quebrar). Regras em docs/personagem.md (seção 4). Precisa da 005.
-- Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Tabelas
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.skill_nodes (
    node_key        TEXT     PRIMARY KEY,
    attribute       TEXT     NOT NULL,
    tier            SMALLINT NOT NULL CHECK (tier BETWEEN 1 AND 3),
    title           TEXT     NOT NULL,
    min_attr_level  INTEGER  NOT NULL,
    -- Nós cuja mecânica ainda não existe ficam travados, com o aviso de quando chegam.
    coming_soon     TEXT,
    UNIQUE (attribute, tier)
);

INSERT INTO public.skill_nodes (node_key, attribute, tier, title, min_attr_level, coming_soon) VALUES
    ('VIGOR_1',      'VIGOR',      1, '+5% de XP de Vigor nas tarefas de Vigor',            1,  NULL),
    ('VIGOR_2',      'VIGOR',      2, '+1 escudo máximo (4)',                                5,  NULL),
    ('VIGOR_3',      'VIGOR',      3, 'Ganha 1 escudo a cada 30 dias de sequência',         15, NULL),
    ('INTELLECT_1',  'INTELLECT',  1, '+5% de XP de Intelecto nas tarefas de Intelecto',    1,  NULL),
    ('INTELLECT_2',  'INTELLECT',  2, 'Missões diárias mostram 1 opção extra para trocar',  5,  'Chega quando der para trocar missões'),
    ('INTELLECT_3',  'INTELLECT',  3, '+10% de XP do baú',                                  15, 'Chega quando o baú der XP'),
    ('SPIRIT_1',     'SPIRIT',     1, '+5% de XP de Espírito nas tarefas de Espírito',      1,  NULL),
    ('SPIRIT_2',     'SPIRIT',     2, 'Recuperar a sequência custa 30% menos',              5,  NULL),
    ('SPIRIT_3',     'SPIRIT',     3, 'A primeira tarefa do dia vale XP de atributo em dobro', 15, NULL),
    ('CHARISMA_1',   'CHARISMA',   1, '+5% de XP de Carisma nas tarefas de Carisma',        1,  NULL),
    ('CHARISMA_2',   'CHARISMA',   2, '+10% de ouro da expedição',                          5,  NULL),
    ('CHARISMA_3',   'CHARISMA',   3, 'Bônus de time +5%',                                  15, 'Chega com os Times'),
    ('DISCIPLINE_1', 'DISCIPLINE', 1, '+5% de XP de Disciplina nas tarefas de Disciplina',  1,  NULL),
    ('DISCIPLINE_2', 'DISCIPLINE', 2, 'Expedição acumula até 16 h (em vez de 12)',          5,  NULL),
    ('DISCIPLINE_3', 'DISCIPLINE', 3, 'Expedição acumula até 24 h',                         15, NULL)
ON CONFLICT (node_key) DO UPDATE SET title = EXCLUDED.title, min_attr_level = EXCLUDED.min_attr_level,
                                     coming_soon = EXCLUDED.coming_soon;

CREATE TABLE IF NOT EXISTS public.user_skills (
    user_id     INTEGER     NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    node_key    TEXT        NOT NULL REFERENCES public.skill_nodes (node_key),
    unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, node_key)
);

CREATE TABLE IF NOT EXISTS public.streak_recoveries (
    recovery_id    SERIAL      PRIMARY KEY,
    user_id        INTEGER     NOT NULL REFERENCES public.users (user_id) ON DELETE CASCADE,
    recovered_date DATE        NOT NULL,
    cost           INTEGER     NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, recovered_date)
);

REVOKE ALL ON public.skill_nodes, public.user_skills, public.streak_recoveries FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.skill_nodes, public.user_skills, public.streak_recoveries FROM %I', r);
        END IF;
    END LOOP;
END
$$;

-- Novas origens de gasto de ouro.
ALTER TABLE public.gold_history DROP CONSTRAINT IF EXISTS gold_history_source_check;
ALTER TABLE public.gold_history ADD CONSTRAINT gold_history_source_check
    CHECK (source IN ('EXPEDITION', 'MISSION', 'CHEST', 'SHOP', 'ADMIN', 'SKILL_TREE', 'STREAK_RECOVERY'));

-- O ramo Vigor permite até 4 escudos.
ALTER TABLE public.user_streak_shields DROP CONSTRAINT IF EXISTS user_streak_shields_available_check;
ALTER TABLE public.user_streak_shields ADD CONSTRAINT user_streak_shields_available_check
    CHECK (available_shields BETWEEN 0 AND 4);
ALTER TABLE public.streak_shield_transactions DROP CONSTRAINT IF EXISTS streak_shield_transactions_balance_check;
ALTER TABLE public.streak_shield_transactions ADD CONSTRAINT streak_shield_transactions_balance_check
    CHECK (balance_after BETWEEN 0 AND 4);

-- ------------------------------------------------------------
-- Regras
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.has_skill(p_user_id integer, p_node_key text) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$ SELECT EXISTS (SELECT 1 FROM public.user_skills s WHERE s.user_id = p_user_id AND s.node_key = p_node_key) $$;

CREATE OR REPLACE FUNCTION game.max_shields(p_user_id integer) RETURNS integer
    LANGUAGE sql STABLE
    AS $$ SELECT CASE WHEN game.has_skill(p_user_id, 'VIGOR_2') THEN 4 ELSE 3 END $$;

CREATE OR REPLACE FUNCTION game.streak_milestones() RETURNS integer[]
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT ARRAY[7, 30, 100, 365] $$;

CREATE OR REPLACE FUNCTION game.skill_tree_reset_cost() RETURNS integer
    LANGUAGE sql IMMUTABLE AS $$ SELECT 300 $$;

CREATE OR REPLACE FUNCTION game.attribute_levels(p_user_id integer)
    RETURNS TABLE(attribute text, level integer)
    LANGUAGE sql STABLE
    AS $$
SELECT k, COALESCE((SELECT l.level FROM game.attribute_level(ca.xp) l), 1)
FROM unnest(game.attribute_keys()) k
LEFT JOIN public.character_attributes ca ON ca.user_id = p_user_id AND ca.attribute = k
$$;

/*
 * PH ganhos são calculados, não guardados: 1 por nível geral (contas antigas contam o nível
 * atual), 1 a cada 5 níveis de cada atributo, 1 por marco de sequência atingido (pelo recorde).
 * Cada nó custa 1 PH.
 * shortcut: as conquistas ainda não dão PH; somar aqui quando houver conquistas marcadas para isso.
 */
CREATE OR REPLACE FUNCTION game.skill_points(p_user_id integer)
    RETURNS TABLE(from_level integer, from_attributes integer, from_milestones integer,
                  earned integer, spent integer, available integer)
    LANGUAGE sql STABLE
    AS $$
WITH p AS (
    SELECT
        COALESCE((SELECT u.current_level FROM public.users u WHERE u.user_id = p_user_id), 1) AS lvl,
        COALESCE((SELECT SUM(a.level / 5) FROM game.attribute_levels(p_user_id) a), 0)::integer AS attr,
        (SELECT COUNT(*) FROM unnest(game.streak_milestones()) m
          WHERE m <= COALESCE((SELECT us.longest_streak FROM public.user_streaks us WHERE us.user_id = p_user_id), 0))::integer AS mil,
        (SELECT COUNT(*) FROM public.user_skills s WHERE s.user_id = p_user_id)::integer AS spent
)
SELECT lvl, attr, mil, lvl + attr + mil, spent, lvl + attr + mil - spent FROM p
$$;

-- ------------------------------------------------------------
-- Escudos: o teto passa a depender do ramo Vigor (cópia da função da 001, só o teto mudou)
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.grant_streak_shields(p_user_id integer, p_quantity integer, p_source_type character varying, p_source_id bigint DEFAULT NULL::bigint, p_description text DEFAULT NULL::text) RETURNS TABLE(requested_quantity integer, granted_quantity integer, discarded_quantity integer, available_shields integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_source_type character varying(30);

    v_current_balance integer := 0;
    v_granted_quantity integer := 0;
    v_discarded_quantity integer := 0;
    v_final_balance integer := 0;
BEGIN
    /*
     * ========================================================
     * VALIDAÇÕES
     * ========================================================
     */

    IF p_user_id IS NULL
       OR p_user_id <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador do usuário é inválido.';

    END IF;

    IF p_quantity IS NULL
       OR p_quantity <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A quantidade de escudos deve ser maior que zero.';

    END IF;

    v_source_type :=
        UPPER(
            TRIM(
                COALESCE(
                    p_source_type,
                    ''
                )
            )
        );

    IF v_source_type NOT IN (
        'ACHIEVEMENT',
        'REWARD',
        'SKILL_TREE',
        'SPECIAL',
        'SYSTEM',
        'ADMIN'
    ) THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A origem da concessão dos escudos é inválida.';

    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.users AS u
        WHERE u.user_id = p_user_id
    ) THEN

        RAISE EXCEPTION USING
            ERRCODE = '23503',
            MESSAGE =
                'O usuário informado não existe.';

    END IF;

    /*
     * ========================================================
     * ESTADO DO USUÁRIO
     * ========================================================
     */

    INSERT INTO public.user_streak_shields (
        user_id
    )
    VALUES (
        p_user_id
    )
    ON CONFLICT ON CONSTRAINT
        user_streak_shields_pkey
    DO NOTHING;

    SELECT
        uss.available_shields
    INTO
        v_current_balance
    FROM public.user_streak_shields AS uss
    WHERE uss.user_id = p_user_id
    FOR UPDATE;

    /*
     * Só concede a quantidade que ainda cabe no limite.
     */
    v_granted_quantity :=
        LEAST(
            p_quantity,
            game.max_shields(p_user_id) - v_current_balance
        );

    v_discarded_quantity :=
        p_quantity -
        v_granted_quantity;

    /*
     * O saldo já está completo.
     */
    IF v_granted_quantity <= 0 THEN

        RETURN QUERY
        SELECT
            p_quantity,
            0,
            p_quantity,
            v_current_balance;

        RETURN;

    END IF;

    UPDATE public.user_streak_shields AS uss
    SET
        available_shields =
            uss.available_shields +
            v_granted_quantity,

        total_received =
            uss.total_received +
            v_granted_quantity,

        updated_at =
            CURRENT_TIMESTAMP
    WHERE uss.user_id =
        p_user_id
    RETURNING
        uss.available_shields
    INTO
        v_final_balance;

    INSERT INTO public.streak_shield_transactions (
        user_id,
        transaction_type,
        quantity,
        balance_after,
        source_type,
        source_id,
        description
    )
    VALUES (
        p_user_id,
        'GRANTED',
        v_granted_quantity,
        v_final_balance,
        v_source_type,
        p_source_id,
        COALESCE(
            NULLIF(
                TRIM(p_description),
                ''
            ),
            'Escudo de Sequência concedido.'
        )
    );

    RETURN QUERY
    SELECT
        p_quantity,
        v_granted_quantity,
        v_discarded_quantity,
        v_final_balance;
END;
$$;


-- ------------------------------------------------------------
-- Sequência: o ramo Vigor 3 dá 1 escudo a cada 30 dias (resto igual à 005)
-- ------------------------------------------------------------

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
    r           record;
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

    SELECT * INTO r FROM game.register_streak_activity_core(p_user_id, v_qualifier) LIMIT 1;

    IF r.registered_new_day AND r.current_streak > 0 AND r.current_streak % 30 = 0
       AND game.has_skill(p_user_id, 'VIGOR_3') THEN
        PERFORM game.grant_streak_shields(p_user_id, 1, 'SKILL_TREE', NULL,
                                          'Ramo Vigor: mais 30 dias de sequência.');
    END IF;

    RETURN QUERY SELECT r.qualified, r.registered_new_day, r.activity_date, r.current_streak,
                        r.longest_streak, r.previous_streak, r.streak_increased;
END
$$;

-- ------------------------------------------------------------
-- Expedição: Carisma 2 (+10% de ouro), Disciplina 2 e 3 (16 h e 24 h); resto igual à 005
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

    v_cap := CASE WHEN game.has_skill(p_user_id, 'DISCIPLINE_3') THEN 24
                  WHEN game.has_skill(p_user_id, 'DISCIPLINE_2') THEN 16 ELSE 12 END;
    v_hours := LEAST(v_cap, GREATEST(0, EXTRACT(EPOCH FROM (NOW() - v_since)) / 3600));
    v_rate := 5 * (1 + 0.02 * COALESCE(v_level, 1)) * v_mult
              * CASE WHEN game.has_skill(p_user_id, 'CHARISMA_2') THEN 1.1 ELSE 1 END;

    RETURN QUERY SELECT FLOOR(v_rate * v_hours)::integer, ROUND(v_hours, 2), v_cap, ROUND(v_rate, 2), v_mult, v_reason, v_since;
END
$$;

-- ------------------------------------------------------------
-- Conclusão: bônus da árvore no XP do atributo (resto igual à 003).
-- Os bônus somam: foco +10%, camada 1 do ramo +5%, Espírito 3 +100% na 1ª tarefa do dia.
-- O XP geral e o nível continuam só pelo peso das tarefas.
-- ------------------------------------------------------------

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

    IF v_focus THEN v_bonus := v_bonus + 0.10; END IF;
    IF game.has_skill(v_user_id, v_attribute || '_1') THEN v_bonus := v_bonus + 0.05; END IF;
    IF game.has_skill(v_user_id, 'SPIRIT_3')
       AND (SELECT COUNT(*) FROM public.xp_history h
            WHERE h.user_id = v_user_id AND h.source_type = 'TASK' AND h.transaction_type = 'EARNED'
              AND h.created_at::date = CURRENT_DATE) = 1 THEN
        v_bonus := v_bonus + 1;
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

-- ------------------------------------------------------------
-- Recuperar a sequência
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.day_covered(p_user_id integer, p_date date) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
SELECT EXISTS (SELECT 1 FROM public.user_streak_days d WHERE d.user_id = p_user_id AND d.activity_date = p_date)
    OR EXISTS (SELECT 1 FROM public.user_streak_protected_days p WHERE p.user_id = p_user_id AND p.protected_date = p_date)
$$;

/*
 * Dá para recuperar quando ontem ficou sem atividade e sem escudo e anteontem fazia parte de uma
 * sequência: só hoje (até 24 h depois de quebrar) e 1 vez por mês. Atualiza a sequência antes.
 */
CREATE OR REPLACE FUNCTION game.streak_recovery(p_user_id integer)
    RETURNS TABLE(available boolean, reason text, missed_date date, lost_streak integer,
                  run_start date, cost integer, gold integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_day   date := CURRENT_DATE - 2;
    v_lost  integer := 0;
    v_cost  integer := CASE WHEN game.has_skill(p_user_id, 'SPIRIT_2') THEN 210 ELSE 300 END;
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

CREATE OR REPLACE FUNCTION api.skill_tree()
    RETURNS TABLE(points jsonb, nodes jsonb, milestones jsonb, reset_cost integer, gold integer)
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
                    'key', n.node_key, 'attribute', n.attribute, 'tier', n.tier, 'title', n.title,
                    'min_attribute_level', n.min_attr_level, 'attribute_level', a.level,
                    'coming_soon', n.coming_soon,
                    'unlocked', game.has_skill(v_user, n.node_key),
                    'can_unlock', NOT game.has_skill(v_user, n.node_key) AND n.coming_soon IS NULL
                                  AND a.level >= n.min_attr_level AND v_points.available > 0
                                  AND (n.tier = 1 OR game.has_skill(v_user, n.attribute || '_' || (n.tier - 1))))
                ORDER BY array_position(game.attribute_keys(), n.attribute), n.tier)
         FROM public.skill_nodes n
         JOIN game.attribute_levels(v_user) a ON a.attribute = n.attribute),
        (SELECT jsonb_agg(jsonb_build_object('days', m, 'reached', m <= COALESCE(v_longest, 0)) ORDER BY m)
         FROM unnest(game.streak_milestones()) m),
        game.skill_tree_reset_cost(),
        (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_user);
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
    IF v_node.tier > 1 AND NOT game.has_skill(v_user, v_node.attribute || '_' || (v_node.tier - 1)) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Desbloqueie antes a camada anterior deste ramo.';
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

-- Devolve todos os PH por 300 de ouro. Quem perde o Vigor 2 com 4 escudos fica com 3.
CREATE OR REPLACE FUNCTION api.reset_skill_tree()
    RETURNS TABLE(available_points integer, gold integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user integer := game.require_user();
    v_cost integer := game.skill_tree_reset_cost();
    v_gold integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('skills'), v_user);
    PERFORM game.ensure_gold(v_user);

    IF NOT EXISTS (SELECT 1 FROM public.user_skills s WHERE s.user_id = v_user) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'A árvore já está vazia.';
    END IF;
    SELECT g.gold INTO v_gold FROM public.user_gold g WHERE g.user_id = v_user FOR UPDATE;
    IF v_gold < v_cost THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = format('Refazer a árvore custa %s de ouro.', v_cost);
    END IF;

    v_gold := game.add_gold(v_user, -v_cost, 'SKILL_TREE', 'Refez a árvore de habilidades');
    DELETE FROM public.user_skills s WHERE s.user_id = v_user;
    UPDATE public.user_streak_shields SET available_shields = 3, updated_at = CURRENT_TIMESTAMP
    WHERE user_id = v_user AND available_shields > 3;

    RETURN QUERY SELECT (SELECT p.available FROM game.skill_points(v_user) p), v_gold;
END
$$;

CREATE OR REPLACE FUNCTION api.streak_recovery()
    RETURNS TABLE(available boolean, reason text, missed_date date, lost_streak integer, cost integer, gold integer)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth', 'pg_temp'
    AS $$
SELECT r.available, r.reason, r.missed_date, r.lost_streak, r.cost, r.gold
FROM game.streak_recovery(game.require_user()) r
$$;

CREATE OR REPLACE FUNCTION api.recover_streak()
    RETURNS TABLE(current_streak integer, gold integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user integer := game.require_user();
    r record;
    v_gold integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('streak_recovery'), v_user);
    SELECT * INTO r FROM game.streak_recovery(v_user);

    IF NOT r.available THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = r.reason;
    END IF;
    IF r.gold < r.cost THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = format('Recuperar a sequência custa %s de ouro.', r.cost);
    END IF;

    v_gold := game.add_gold(v_user, -r.cost, 'STREAK_RECOVERY', 'Recuperou a sequência de ' || r.missed_date);
    INSERT INTO public.user_streak_days (user_id, activity_date) VALUES (v_user, r.missed_date);
    INSERT INTO public.streak_recoveries (user_id, recovered_date, cost) VALUES (v_user, r.missed_date, r.cost);
    -- Reabre a sequência que tinha sido encerrada ontem.
    UPDATE public.user_streaks us SET streak_reset_date = r.run_start - 1 WHERE us.user_id = v_user;

    RETURN QUERY SELECT game.refresh_user_streak(v_user, CURRENT_DATE), v_gold;
END
$$;

-- O PostgREST relê as funções sem precisar reiniciar.
NOTIFY pgrst, 'reload schema';

COMMIT;
