-- ============================================================
-- Daily Level Up
-- 001: estrutura base do banco (retrato de 18/12/2026)
--
-- NÃO rode na VPS: o banco de lá já tem tudo isto. Este arquivo é o ponto de partida do
-- banco versionado e serve para montar um banco de teste do zero. Daqui em diante, cada
-- mudança é uma migração numerada (002, 003...).
--
-- Exportado do pgAdmin só com a estrutura, sem dados e sem permissões (GRANT).
-- ============================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.10 (Debian 17.10-1.pgdg13+1)
-- Dumped by pg_dump version 17.10

-- Started on 2026-12-18 10:12:21 -03

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 7 (class 2615 OID 16821)
-- Name: api; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA api;


ALTER SCHEMA api OWNER TO postgres;

--
-- TOC entry 6 (class 2615 OID 16814)
-- Name: auth; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA auth;


ALTER SCHEMA auth OWNER TO postgres;

--
-- TOC entry 8 (class 2615 OID 16840)
-- Name: game; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA game;


ALTER SCHEMA game OWNER TO postgres;

--
-- TOC entry 308 (class 1255 OID 17121)
-- Name: achievements(); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.achievements() RETURNS TABLE(achievement_id integer, title character varying, description text, category character varying, requirement_type character varying, requirement_value integer, rarity character varying, icon character varying, unlock_message text, xp_reward integer, points_reward integer, reward_streak_shields integer, is_unlocked boolean, achieved_at timestamp without time zone, claimed boolean, claimed_at timestamp without time zone, notification_seen boolean, claimable boolean, progress_current integer, progress_target integer, progress_percent numeric)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
	
	v_current_streak integer := 0;
    v_completed_tasks integer := 0;
    v_current_level integer := 1;
    v_current_xp integer := 0;
    v_total_points_earned integer := 0;

BEGIN
    /*
     * ========================================================
     * USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;


    /*
     * ========================================================
     * VALIDAÇÃO DO USUÁRIO
     * ========================================================
     */

    IF NOT EXISTS (
        SELECT 1
        FROM public.users AS u
        WHERE u.user_id = v_user_id
    ) THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'O usuário autenticado não foi encontrado.';

    END IF;

	/*
	 * ========================================================
	 * SEQUÊNCIA ATUAL
	 * ========================================================
	 *
	 * Sincroniza dias perdidos, consumo de escudos
	 * e dias protegidos antes de calcular o progresso.
	 */
	
	v_current_streak :=
	    game.refresh_user_streak(
	        v_user_id,
	        CURRENT_DATE
	    );


    /*
     * ========================================================
     * INDICADORES DE PROGRESSO
     * ========================================================
     */

    SELECT
        COALESCE(
            u.current_level,
            1
        ),
        COALESCE(
            u.current_xp,
            0
        )
    INTO
        v_current_level,
        v_current_xp
    FROM public.users AS u
    WHERE u.user_id =
        v_user_id;


    SELECT
        COUNT(*)::integer
    INTO
        v_completed_tasks
    FROM public.active_tasks AS t
    WHERE t.user_id =
            v_user_id
      AND t.status =
            'COMPLETED';


    /*
     * Total histórico de pontos ganhos.
     *
     * Não utiliza users.total_points, pois esse campo representa
     * o saldo atual e pode diminuir quando o usuário gastar pontos.
     */

    SELECT
        COALESCE(
            SUM(ph.points_amount)
                FILTER (
                    WHERE ph.transaction_type =
                        'EARNED'
                ),
            0
        )::integer
    INTO
        v_total_points_earned
    FROM public.points_history AS ph
    WHERE ph.user_id =
        v_user_id;


    /*
     * ========================================================
     * RETORNO DAS CONQUISTAS
     * ========================================================
     */

    RETURN QUERY

    WITH achievement_progress AS (
	    SELECT
	        a.achievement_id,
	        a.title,
	        a.description,
	        a.category,
	        a.requirement_type,
	        a.requirement_value,
	        a.rarity,
	        a.icon,
	        a.unlock_message,
	
	        COALESCE(
	            a.xp_reward,
	            0
	        ) AS xp_reward,
	
	        COALESCE(
	            a.points_reward,
	            0
	        ) AS points_reward,
	
	        COALESCE(
	            a.reward_streak_shields,
	            0
	        ) AS reward_streak_shields,
	
	        ua.achievement_id IS NOT NULL
	            AS is_unlocked,
	
	        ua.achieved_at,
	
	        COALESCE(
	            ua.claimed,
	            FALSE
	        ) AS claimed,
	
	        ua.claimed_at,
	
	        COALESCE(
	            ua.notification_seen,
	            FALSE
	        ) AS notification_seen,
	
	        (
	            ua.achievement_id IS NOT NULL
	            AND COALESCE(
	                ua.claimed,
	                FALSE
	            ) IS FALSE
	        ) AS claimable,
	
	        CASE a.requirement_type
	
	            WHEN 'TASK_COMPLETED' THEN
	                v_completed_tasks
	
	            WHEN 'LEVEL_REACHED' THEN
	                v_current_level
	
	            WHEN 'XP_TOTAL' THEN
	                v_current_xp
	
	            WHEN 'POINTS_EARNED' THEN
	                v_total_points_earned
	
	            WHEN 'STREAK_DAYS' THEN
	                v_current_streak
	
	            ELSE
	                NULL::integer
	
	        END AS progress_current,
	
	        CASE
	            WHEN a.requirement_type IN (
	                'TASK_COMPLETED',
	                'LEVEL_REACHED',
	                'XP_TOTAL',
	                'POINTS_EARNED',
	                'STREAK_DAYS'
	            )
	            THEN
	                a.requirement_value
	
	            ELSE
	                NULL::integer
	        END AS progress_target
	
	    FROM public.achievements AS a
	
	    LEFT JOIN public.user_achievements AS ua
	        ON ua.achievement_id =
	            a.achievement_id
	       AND ua.user_id =
	            v_user_id
	
	    WHERE a.is_active IS TRUE
	)

    SELECT
        ap.achievement_id,
        ap.title,
        ap.description,
        ap.category,
        ap.requirement_type,
        ap.requirement_value,
        ap.rarity,
        ap.icon,
        ap.unlock_message,

        ap.xp_reward,
        ap.points_reward,
        ap.reward_streak_shields,

        ap.is_unlocked,
        ap.achieved_at,

        ap.claimed,
        ap.claimed_at,
        ap.notification_seen,

        ap.claimable,

        ap.progress_current,
        ap.progress_target,

        CASE
            /*
             * Conquistas desbloqueadas sempre aparecem como 100%.
             */

            WHEN ap.is_unlocked IS TRUE THEN
                100.00::numeric

            /*
             * Tipos ainda sem cálculo automático.
             */

            WHEN ap.progress_current IS NULL
              OR ap.progress_target IS NULL
              OR ap.progress_target <= 0 THEN
                NULL

            ELSE
                LEAST(
                    ROUND(
                        (
                            ap.progress_current::numeric
                            / ap.progress_target::numeric
                        ) * 100,
                        2
                    ),
                    100.00::numeric
                )
        END AS progress_percent

    FROM achievement_progress AS ap

    ORDER BY
        /*
         * Primeiro: recompensas disponíveis para resgate.
         */

        CASE
            WHEN ap.claimable IS TRUE THEN
                1

            WHEN ap.is_unlocked IS TRUE THEN
                2

            ELSE
                3
        END,

        /*
         * Depois: maior raridade.
         */

        CASE ap.rarity
            WHEN 'LEGENDARY' THEN 1
            WHEN 'EPIC' THEN 2
            WHEN 'RARE' THEN 3
            WHEN 'UNCOMMON' THEN 4
            WHEN 'COMMON' THEN 5
            ELSE 6
        END,

        ap.achievement_id;

END;
$$;


ALTER FUNCTION api.achievements() OWNER TO postgres;

--
-- TOC entry 304 (class 1255 OID 17116)
-- Name: claim_achievement(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.claim_achievement(p_achievement_id integer) RETURNS TABLE(achievement_id integer, title character varying, claimed_at timestamp without time zone, base_xp_reward integer, xp_awarded integer, points_awarded integer, daily_xp_cap integer, daily_xp_before integer, daily_xp_after integer, current_xp integer, total_points integer, previous_level integer, current_level integer, leveled_up boolean, achievements_unlocked jsonb, streak_shields_reward integer, streak_shields_awarded integer, streak_shields_discarded integer, available_streak_shields integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    /*
     * ========================================================
     * ENTIDADES PRINCIPAIS
     * ========================================================
     */

    v_user_id integer;

    v_user_achievement
        public.user_achievements%ROWTYPE;

    v_achievement
        public.achievements%ROWTYPE;

    v_user
        public.users%ROWTYPE;


    /*
     * ========================================================
     * LIMITE DIÁRIO
     * ========================================================
     */

    v_daily_cap integer;
    v_daily_xp_before integer;


    /*
     * ========================================================
     * PIPELINE: XP
     * ========================================================
     */

    v_xp_awarded integer := 0;
    v_new_xp integer;


    /*
     * ========================================================
     * PIPELINE: PONTOS
     * ========================================================
     */

    v_points_awarded integer := 0;
    v_new_points integer;


    /*
     * ========================================================
     * PIPELINE: ESCUDOS
     * ========================================================
     */

    v_streak_shields_reward integer := 0;
    v_streak_shields_awarded integer := 0;
    v_streak_shields_discarded integer := 0;
    v_available_streak_shields integer := 0;


    /*
     * ========================================================
     * PROGRESSÃO
     * ========================================================
     */

    v_new_level integer;
    v_claimed_at timestamp without time zone;


    /*
     * ========================================================
     * CONQUISTAS DESBLOQUEADAS EM CASCATA
     * ========================================================
     */

    v_achievements_unlocked jsonb :=
        '[]'::jsonb;

BEGIN
    /*
     * ========================================================
     * 1. USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;


    /*
     * ========================================================
     * 2. IDENTIFICADOR DA CONQUISTA
     * ========================================================
     */

    IF p_achievement_id IS NULL
       OR p_achievement_id <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da conquista é inválido.';

    END IF;


    /*
     * ========================================================
     * 3. CONQUISTA DESBLOQUEADA PELO USUÁRIO
     * ========================================================
     *
     * O FOR UPDATE bloqueia este registro durante o resgate.
     * Isso evita dois resgates simultâneos da mesma conquista.
     */

    SELECT
        ua.*
    INTO
        v_user_achievement
    FROM public.user_achievements AS ua
    WHERE ua.user_id =
            v_user_id
      AND ua.achievement_id =
            p_achievement_id
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A conquista não foi desbloqueada por este usuário.';

    END IF;


    /*
     * ========================================================
     * 4. PROTEÇÃO CONTRA RESGATE DUPLICADO
     * ========================================================
     */

    IF v_user_achievement.claimed IS TRUE THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A recompensa desta conquista já foi resgatada.';

    END IF;


    /*
     * ========================================================
     * 5. CONFIGURAÇÃO DA CONQUISTA
     * ========================================================
     */

    SELECT
        a.*
    INTO
        v_achievement
    FROM public.achievements AS a
    WHERE a.achievement_id =
            p_achievement_id
      AND a.is_active IS TRUE;

    IF NOT FOUND THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A conquista não foi encontrada ou está desativada.';

    END IF;


    /*
     * ========================================================
     * 6. USUÁRIO E PROGRESSO
     * ========================================================
     */

    SELECT
        u.*
    INTO
        v_user
    FROM public.users AS u
    WHERE u.user_id =
            v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'O usuário autenticado não foi encontrado.';

    END IF;


    /*
     * ========================================================
     * 7. CONFIGURAÇÃO DO NÍVEL ATUAL
     * ========================================================
     */

    SELECT
        l.daily_xp_cap
    INTO
        v_daily_cap
    FROM public.levels AS l
    WHERE l.level_number =
            v_user.current_level;

    IF NOT FOUND THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A configuração do nível atual não foi encontrada.';

    END IF;


    /*
     * ========================================================
     * 8. XP DIÁRIO SUJEITO AO LIMITE
     * ========================================================
     *
     * Apenas XP proveniente de tarefas consome o limite diário.
     * Recompensas de conquistas continuam fora desse limite.
     */

    SELECT
        COALESCE(
            SUM(xh.xp_amount),
            0
        )::integer
    INTO
        v_daily_xp_before
    FROM public.xp_history AS xh
    WHERE xh.user_id =
            v_user_id
      AND xh.transaction_type =
            'EARNED'
      AND xh.source_type =
            'TASK'
      AND xh.created_at::date =
            CURRENT_DATE;


    /*
     * ========================================================
     * 9. PIPELINE DE RECOMPENSAS
     * ========================================================
     */


    /*
     * --------------------------------------------------------
     * 9.1. RECOMPENSA DE XP
     * --------------------------------------------------------
     */

    v_xp_awarded :=
        COALESCE(
            v_achievement.xp_reward,
            0
        );

    v_new_xp :=
        COALESCE(
            v_user.current_xp,
            0
        )
        + v_xp_awarded;


    /*
     * --------------------------------------------------------
     * 9.2. RECOMPENSA DE PONTOS
     * --------------------------------------------------------
     */

    v_points_awarded :=
        COALESCE(
            v_achievement.points_reward,
            0
        );

    v_new_points :=
        COALESCE(
            v_user.total_points,
            0
        )
        + v_points_awarded;


    /*
     * --------------------------------------------------------
     * 9.3. RECOMPENSA DE ESCUDOS
     * --------------------------------------------------------
     *
     * reward_streak_shields representa a quantidade configurada
     * na conquista.
     *
     * granted_quantity representa a quantidade realmente
     * adicionada ao saldo.
     *
     * discarded_quantity representa a quantidade que não pôde
     * ser adicionada por causa do limite máximo de três.
     */

    v_streak_shields_reward :=
        COALESCE(
            v_achievement.reward_streak_shields,
            0
        );

    IF v_streak_shields_reward > 0 THEN

        SELECT
            grant_result.granted_quantity,
            grant_result.discarded_quantity,
            grant_result.available_shields
        INTO
            v_streak_shields_awarded,
            v_streak_shields_discarded,
            v_available_streak_shields
        FROM game.grant_streak_shields(
            v_user_id,
            v_streak_shields_reward,
            'ACHIEVEMENT',
            v_achievement.achievement_id::bigint,
            'Escudo recebido pelo resgate da conquista: '
                || v_achievement.title
        ) AS grant_result;

    ELSE

        SELECT
            COALESCE(
                uss.available_shields,
                0
            )
        INTO
            v_available_streak_shields
        FROM public.user_streak_shields AS uss
        WHERE uss.user_id =
                v_user_id;

        v_available_streak_shields :=
            COALESCE(
                v_available_streak_shields,
                0
            );

    END IF;


    /*
     * ========================================================
     * 10. CÁLCULO DO NOVO NÍVEL
     * ========================================================
     */

    SELECT
        MAX(l.level_number)
    INTO
        v_new_level
    FROM public.levels AS l
    WHERE l.xp_required <=
            v_new_xp;

    v_new_level :=
        COALESCE(
            v_new_level,
            v_user.current_level,
            1
        );

    v_claimed_at :=
        CURRENT_TIMESTAMP;


    /*
     * ========================================================
     * 11. MARCAÇÃO COMO RESGATADA
     * ========================================================
     */

    UPDATE public.user_achievements
    SET
        claimed =
            TRUE,

        claimed_at =
            v_claimed_at,

        notification_seen =
            TRUE
    WHERE user_achievements.user_id =
            v_user_id
      AND user_achievements.achievement_id =
            p_achievement_id;


    /*
     * ========================================================
     * 12. ATUALIZAÇÃO DO USUÁRIO
     * ========================================================
     */

    UPDATE public.users
    SET
        current_xp =
            v_new_xp,

        total_points =
            v_new_points,

        current_level =
            v_new_level,

        updated_at =
            CURRENT_TIMESTAMP
    WHERE users.user_id =
            v_user_id;


    /*
     * ========================================================
     * 13. HISTÓRICO DE XP
     * ========================================================
     */

    IF v_xp_awarded > 0 THEN

        INSERT INTO public.xp_history (
            user_id,
            transaction_type,
            source_type,
            description,
            xp_amount,
            accumulated_xp
        )
        VALUES (
            v_user_id,
            'EARNED',
            'ACHIEVEMENT',
            'XP recebido pelo resgate da conquista: '
                || v_achievement.title,
            v_xp_awarded,
            v_new_xp
        );

    END IF;


    /*
     * ========================================================
     * 14. HISTÓRICO DE PONTOS
     * ========================================================
     */

    IF v_points_awarded > 0 THEN

        INSERT INTO public.points_history (
            user_id,
            transaction_type,
            description,
            points_amount,
            accumulated_points
        )
        VALUES (
            v_user_id,
            'EARNED',
            'Pontos recebidos pelo resgate da conquista: '
                || v_achievement.title,
            v_points_awarded,
            v_new_points
        );

    END IF;


    /*
     * ========================================================
     * 15. NOVAS CONQUISTAS DESBLOQUEADAS
     * ========================================================
     */

    SELECT
        COALESCE(
            jsonb_agg(
                to_jsonb(unlocked)
                ORDER BY
                    unlocked.achievement_id
            ),
            '[]'::jsonb
        )
    INTO
        v_achievements_unlocked
    FROM game.check_achievements(
        v_user_id,
        'MANUAL_CHECK',
        jsonb_build_object(
            'source',
                'ACHIEVEMENT_CLAIMED',

            'achievement_id',
                v_achievement.achievement_id,

            'xp_awarded',
                v_xp_awarded,

            'points_awarded',
                v_points_awarded,

            'streak_shields_reward',
                v_streak_shields_reward,

            'streak_shields_awarded',
                v_streak_shields_awarded,

            'streak_shields_discarded',
                v_streak_shields_discarded,

            'available_streak_shields',
                v_available_streak_shields,

            'daily_cap_consumed',
                false,

            'current_xp',
                v_new_xp,

            'total_points',
                v_new_points,

            'previous_level',
                v_user.current_level,

            'current_level',
                v_new_level
        )
    ) AS unlocked;


    /*
     * ========================================================
     * 16. RETORNO CONSOLIDADO
     * ========================================================
     *
     * daily_xp_after permanece igual a daily_xp_before porque
     * XP de conquista não consome o limite diário.
     */

    RETURN QUERY
    SELECT
        v_achievement.achievement_id,
        v_achievement.title,
        v_claimed_at,

        COALESCE(
            v_achievement.xp_reward,
            0
        ),
        v_xp_awarded,
        v_points_awarded,

        v_daily_cap,
        v_daily_xp_before,
        v_daily_xp_before,

        v_new_xp,
        v_new_points,

        v_user.current_level,
        v_new_level,
        v_new_level >
            v_user.current_level,

        v_achievements_unlocked,

        v_streak_shields_reward,
        v_streak_shields_awarded,
        v_streak_shields_discarded,
        v_available_streak_shields;

END;
$$;


ALTER FUNCTION api.claim_achievement(p_achievement_id integer) OWNER TO postgres;

--
-- TOC entry 315 (class 1255 OID 17024)
-- Name: complete_task(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.complete_task(p_task_id integer) RETURNS TABLE(task_id integer, title character varying, status character varying, completed_at timestamp without time zone, weight_name character varying, base_xp_reward integer, base_points_reward integer, streak_days integer, streak_bonus_rule_id integer, streak_bonus_title character varying, streak_xp_bonus_percent numeric, streak_points_bonus_percent numeric, streak_xp_bonus integer, streak_points_bonus integer, xp_before_daily_cap integer, xp_awarded integer, points_awarded integer, daily_xp_cap integer, daily_xp_before integer, daily_xp_after integer, current_xp integer, total_points integer, previous_level integer, current_level integer, leveled_up boolean, achievements_unlocked jsonb, streak jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;

    v_task public.active_tasks%ROWTYPE;
    v_weight public.task_weights%ROWTYPE;
    v_user public.users%ROWTYPE;

    v_daily_cap integer;
    v_daily_xp_before integer;
    v_daily_xp_available integer;

    v_base_xp_reward integer;
    v_base_points_reward integer;

    v_streak_days integer := 0;

    v_streak_bonus_rule_id integer;
    v_streak_bonus_title varchar;

    v_streak_xp_bonus_percent numeric := 0;
    v_streak_points_bonus_percent numeric := 0;

    v_streak_xp_bonus integer := 0;
    v_streak_points_bonus integer := 0;

    v_xp_before_daily_cap integer;
    v_xp_awarded integer;
    v_points_awarded integer;

    v_new_xp integer;
    v_new_points integer;
    v_new_level integer;

    v_completed_at timestamp without time zone;

    v_achievements_unlocked jsonb :=
        '[]'::jsonb;

    v_streak jsonb :=
        jsonb_build_object(
            'qualified', false,
            'registered_new_day', false,
            'activity_date', null,
            'current_streak', 0,
            'longest_streak', 0,
            'previous_streak', 0,
            'streak_increased', false
        );

BEGIN
    /*
     * ========================================================
     * USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * ========================================================
     * IDENTIFICADOR DA TAREFA
     * ========================================================
     */

    IF p_task_id IS NULL
       OR p_task_id <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da tarefa é inválido.';
    END IF;

    /*
     * ========================================================
     * BUSCA E BLOQUEIO DA TAREFA
     * ========================================================
     */

    SELECT
        t.*
    INTO
        v_task
    FROM public.active_tasks AS t
    WHERE t.task_id = p_task_id
      AND t.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A tarefa não foi encontrada ou não pertence ao usuário autenticado.';
    END IF;

    IF v_task.status = 'COMPLETED' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Esta tarefa já foi concluída anteriormente.';
    END IF;

    IF v_task.status <> 'PENDING' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Somente tarefas pendentes podem ser concluídas.';
    END IF;

    /*
     * ========================================================
     * DIFICULDADE E RECOMPENSAS BASE
     * ========================================================
     */

    SELECT
        w.*
    INTO
        v_weight
    FROM public.task_weights AS w
    WHERE w.weight_id =
        v_task.weight_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A configuração de dificuldade da tarefa não foi encontrada.';
    END IF;

    v_base_xp_reward :=
        COALESCE(
            v_weight.xp_value,
            0
        );

    v_base_points_reward :=
        COALESCE(
            v_weight.points_value,
            0
        );

    /*
     * ========================================================
     * USUÁRIO E PROGRESSO
     * ========================================================
     */

    SELECT
        u.*
    INTO
        v_user
    FROM public.users AS u
    WHERE u.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'O usuário autenticado não foi encontrado.';
    END IF;

    /*
     * ========================================================
     * CONCLUSÃO DA TAREFA
     * ========================================================
     *
     * A tarefa precisa ser concluída antes do registro do
     * streak, pois register_streak_activity consulta novamente
     * a tarefa e verifica status e completed_at.
     */

    v_completed_at :=
        CURRENT_TIMESTAMP;

    UPDATE public.active_tasks AS at
    SET
        status =
            'COMPLETED',

        completed_at =
            v_completed_at

    WHERE at.task_id =
        v_task.task_id;

    /*
     * ========================================================
     * REGISTRO DO STREAK
     * ========================================================
     */

    SELECT
        to_jsonb(streak_result)
    INTO
        v_streak
    FROM game.register_streak_activity(
        v_user_id,
        v_task.task_id
    ) AS streak_result;

    v_streak :=
        COALESCE(
            v_streak,
            jsonb_build_object(
                'qualified', false,
                'registered_new_day', false,
                'activity_date', null,
                'current_streak', 0,
                'longest_streak', 0,
                'previous_streak', 0,
                'streak_increased', false
            )
        );

    v_streak_days :=
        COALESCE(
            NULLIF(
                v_streak ->> 'current_streak',
                ''
            )::integer,
            0
        );

    /*
     * ========================================================
     * FAIXA DE BÔNUS DO STREAK
     * ========================================================
     *
     * O LEFT JOIN LATERAL garante uma linha mesmo quando o
     * usuário ainda não alcançou a primeira faixa.
     */

    SELECT
        bonus.streak_bonus_rule_id,
        bonus.title,

        COALESCE(
            bonus.xp_bonus_percent,
            0
        ),

        COALESCE(
            bonus.points_bonus_percent,
            0
        )

    INTO
        v_streak_bonus_rule_id,
        v_streak_bonus_title,
        v_streak_xp_bonus_percent,
        v_streak_points_bonus_percent

    FROM (
        SELECT
            1 AS seed
    ) AS source

    LEFT JOIN LATERAL
        game.get_streak_bonus(
            v_streak_days
        ) AS bonus
        ON true;

    /*
     * ========================================================
     * CÁLCULO DOS BÔNUS
     * ========================================================
     *
     * Os percentuais incidem exclusivamente sobre as
     * recompensas base da tarefa.
     */

    v_streak_xp_bonus :=
	    CASE
	        WHEN v_streak_bonus_rule_id IS NOT NULL
	             AND v_streak_xp_bonus_percent > 0
	             AND v_base_xp_reward > 0
	        THEN
	            GREATEST(
	                ROUND(
	                    v_base_xp_reward *
	                    v_streak_xp_bonus_percent /
	                    100.0
	                )::integer,
	                1
	            )
	        ELSE
	            0
	    END;

    v_streak_points_bonus :=
	    CASE
	        WHEN v_streak_bonus_rule_id IS NOT NULL
	             AND v_streak_points_bonus_percent > 0
	             AND v_base_points_reward > 0
	        THEN
	            GREATEST(
	                ROUND(
	                    v_base_points_reward *
	                    v_streak_points_bonus_percent /
	                    100.0
	                )::integer,
	                1
	            )
	        ELSE
	            0
	    END;

    v_xp_before_daily_cap :=
        v_base_xp_reward +
        v_streak_xp_bonus;

    v_points_awarded :=
        v_base_points_reward +
        v_streak_points_bonus;

    /*
     * ========================================================
     * LIMITE DIÁRIO DE XP
     * ========================================================
     */

    SELECT
        l.daily_xp_cap
    INTO
        v_daily_cap
    FROM public.levels AS l
    WHERE l.level_number =
        v_user.current_level;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A configuração do nível atual não foi encontrada.';
    END IF;

    SELECT
	    COALESCE(
	        SUM(xh.xp_amount),
	        0
	    )::integer
	INTO
	    v_daily_xp_before
	FROM public.xp_history AS xh
	WHERE xh.user_id = v_user_id
	  AND xh.transaction_type = 'EARNED'
	  AND xh.source_type = 'TASK'
	  AND xh.created_at::date = CURRENT_DATE;

    v_daily_xp_available :=
        GREATEST(
            v_daily_cap -
            v_daily_xp_before,
            0
        );

    /*
     * O XP base somado ao bônus respeita o limite diário.
     * Os pontos base e o bônus de pontos são integrais.
     */

    v_xp_awarded :=
        LEAST(
            v_xp_before_daily_cap,
            v_daily_xp_available
        );

    v_new_xp :=
        COALESCE(
            v_user.current_xp,
            0
        ) +
        v_xp_awarded;

    v_new_points :=
        COALESCE(
            v_user.total_points,
            0
        ) +
        v_points_awarded;

    /*
     * ========================================================
     * CÁLCULO DO NÍVEL
     * ========================================================
     */

    SELECT
        MAX(l.level_number)
    INTO
        v_new_level
    FROM public.levels AS l
    WHERE l.xp_required <=
        v_new_xp;

    v_new_level :=
        COALESCE(
            v_new_level,
            v_user.current_level,
            1
        );

    /*
     * ========================================================
     * ATUALIZAÇÃO DO USUÁRIO
     * ========================================================
     */

    UPDATE public.users AS u
    SET
        current_xp =
            v_new_xp,

        total_points =
            v_new_points,

        current_level =
            v_new_level,

        updated_at =
            CURRENT_TIMESTAMP

    WHERE u.user_id =
        v_user_id;

    /*
     * ========================================================
     * HISTÓRICO DE XP
     * ========================================================
     */

    IF v_xp_awarded > 0 THEN

        INSERT INTO public.xp_history (
		    user_id,
		    transaction_type,
		    source_type,
		    description,
		    xp_amount,
		    accumulated_xp
		)
		VALUES (
		    v_user_id,
		    'EARNED',
		    'TASK',
		
		    'XP recebido pela conclusão da tarefa: '
		        || v_task.title
		        || CASE
		            WHEN v_streak_xp_bonus > 0 THEN
		                ' (bônus de streak calculado: +'
		                || v_streak_xp_bonus
		                || ' XP)'
		            ELSE
		                ''
		        END,
		
		    v_xp_awarded,
		    v_new_xp
		);

    END IF;

    /*
     * ========================================================
     * HISTÓRICO DE PONTOS
     * ========================================================
     */

    INSERT INTO public.points_history (
        user_id,
        transaction_type,
        description,
        points_amount,
        accumulated_points
    )
    VALUES (
        v_user_id,
        'EARNED',

        'Pontos recebidos pela conclusão da tarefa: '
            || v_task.title
            || CASE
                WHEN v_streak_points_bonus > 0 THEN
                    ' (bônus de streak: +'
                    || v_streak_points_bonus
                    || ' pontos)'
                ELSE
                    ''
            END,

        v_points_awarded,
        v_new_points
    );

    /*
     * ========================================================
     * CONQUISTAS
     * ========================================================
     *
     * O contexto informa os bônus da tarefa, mas esta função
     * não multiplica recompensas concedidas por conquistas.
     */

    SELECT
        COALESCE(
            jsonb_agg(
                to_jsonb(unlocked)
                ORDER BY
                    unlocked.achievement_id
            ),
            '[]'::jsonb
        )
    INTO
        v_achievements_unlocked
    FROM game.check_achievements(
        v_user_id,
        'TASK_COMPLETED',
        jsonb_build_object(
            'task_id',
                v_task.task_id,

            'weight_id',
                v_task.weight_id,

            'weight_name',
                v_weight.weight_name,

            'due_date',
                v_task.due_date,

            'completed_at',
                v_completed_at,

            'was_overdue',
                (
                    v_task.due_date IS NOT NULL
                    AND
                    v_task.due_date <
                        v_completed_at
                ),

            'base_xp_reward',
                v_base_xp_reward,

            'base_points_reward',
                v_base_points_reward,

            'streak_days',
                v_streak_days,

            'streak_bonus_rule_id',
                v_streak_bonus_rule_id,

            'streak_bonus_title',
                v_streak_bonus_title,

            'streak_xp_bonus_percent',
                v_streak_xp_bonus_percent,

            'streak_points_bonus_percent',
                v_streak_points_bonus_percent,

            'streak_xp_bonus',
                v_streak_xp_bonus,

            'streak_points_bonus',
                v_streak_points_bonus,

            'xp_before_daily_cap',
                v_xp_before_daily_cap,

            'xp_awarded',
                v_xp_awarded,

            'points_awarded',
                v_points_awarded,

            'current_xp',
                v_new_xp,

            'total_points',
                v_new_points,

            'previous_level',
                v_user.current_level,

            'current_level',
                v_new_level,

            'streak',
                v_streak
        )
    ) AS unlocked;

    /*
     * ========================================================
     * RETORNO
     * ========================================================
     */

    RETURN QUERY
    SELECT
        v_task.task_id,
        v_task.title,
        'COMPLETED'::varchar,
        v_completed_at,
        v_weight.weight_name,

        v_base_xp_reward,
        v_base_points_reward,

        v_streak_days,
        v_streak_bonus_rule_id,
        v_streak_bonus_title,
        v_streak_xp_bonus_percent,
        v_streak_points_bonus_percent,
        v_streak_xp_bonus,
        v_streak_points_bonus,

        v_xp_before_daily_cap,
        v_xp_awarded,
        v_points_awarded,

        v_daily_cap,
        v_daily_xp_before,
        v_daily_xp_before +
            v_xp_awarded,

        v_new_xp,
        v_new_points,

        v_user.current_level,
        v_new_level,
        v_new_level >
            v_user.current_level,

        v_achievements_unlocked,
        v_streak;

END;
$$;


ALTER FUNCTION api.complete_task(p_task_id integer) OWNER TO postgres;

--
-- TOC entry 319 (class 1255 OID 17108)
-- Name: consistency_calendar(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.consistency_calendar(p_history_days integer DEFAULT 371) RETURNS TABLE(start_date date, end_date date, current_streak integer, longest_streak integer, available_shields integer, max_shields integer, total_shields_received integer, total_shields_used integer, active_days integer, qualified_days integer, protected_days integer, total_tasks_completed integer, total_task_xp integer, days jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_history_days integer;

    v_start_date date;
    v_end_date date;

    v_current_streak integer := 0;
    v_longest_streak integer := 0;

    v_available_shields integer := 0;
    v_total_shields_received integer := 0;
    v_total_shields_used integer := 0;

    v_active_days integer := 0;
    v_qualified_days integer := 0;
    v_protected_days integer := 0;

    v_total_tasks_completed integer := 0;
    v_total_task_xp integer := 0;

    v_days jsonb := '[]'::jsonb;
BEGIN
    /*
     * ========================================================
     * USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;

    /*
     * ========================================================
     * PERÍODO
     * ========================================================
     *
     * 371 dias representam 53 semanas completas.
     */

    v_history_days :=
        LEAST(
            GREATEST(
                COALESCE(
                    p_history_days,
                    371
                ),
                7
            ),
            400
        );

    v_end_date :=
        CURRENT_DATE;

    v_start_date :=
        v_end_date -
        (v_history_days - 1);

    /*
     * ========================================================
     * SINCRONIZAÇÃO DO STREAK
     * ========================================================
     */

    v_current_streak :=
        game.refresh_user_streak(
            v_user_id,
            CURRENT_DATE
        );

    /*
     * ========================================================
     * ESTADOS CONSOLIDADOS
     * ========================================================
     */

    SELECT
        COALESCE(
            us.longest_streak,
            0
        )

    INTO
        v_longest_streak

    FROM public.user_streaks AS us
    WHERE us.user_id =
        v_user_id;

    SELECT
        COALESCE(
            uss.available_shields,
            0
        ),

        COALESCE(
            uss.total_received,
            0
        ),

        COALESCE(
            uss.total_used,
            0
        )

    INTO
        v_available_shields,
        v_total_shields_received,
        v_total_shields_used

    FROM public.user_streak_shields AS uss
    WHERE uss.user_id =
        v_user_id;

    /*
     * ========================================================
     * CALENDÁRIO DIÁRIO
     * ========================================================
     */

    WITH calendar AS (
        SELECT
            generated_date::date AS activity_date

        FROM generate_series(
            v_start_date,
            v_end_date,
            INTERVAL '1 day'
        ) AS generated(generated_date)
    ),

    task_activity AS (
        SELECT
            at.completed_at::date AS activity_date,

            COUNT(*)::integer AS tasks_completed

        FROM public.active_tasks AS at

        WHERE at.user_id =
                v_user_id

          AND at.status =
                'COMPLETED'

          AND at.completed_at IS NOT NULL

          AND at.completed_at::date
                BETWEEN
                    v_start_date
                AND
                    v_end_date

        GROUP BY
            at.completed_at::date
    ),

    xp_activity AS (
        SELECT
            xh.created_at::date AS activity_date,

            COALESCE(
                SUM(
                    xh.xp_amount
                ),
                0
            )::integer AS task_xp

        FROM public.xp_history AS xh

        WHERE xh.user_id =
                v_user_id

          AND xh.transaction_type =
                'EARNED'

          AND xh.source_type =
                'TASK'

          AND xh.created_at::date
                BETWEEN
                    v_start_date
                AND
                    v_end_date

        GROUP BY
            xh.created_at::date
    ),

    daily_activity AS (
        SELECT
            calendar.activity_date,

            COALESCE(
                task_activity.tasks_completed,
                0
            ) AS tasks_completed,

            COALESCE(
                xp_activity.task_xp,
                0
            ) AS task_xp,

            /*
             * Dia realmente qualificado por atividade.
             */
            usd.activity_date IS NOT NULL
                AS qualified,

            /*
             * Dia em que um escudo foi consumido.
             */
            uspd.protected_date IS NOT NULL
                AS protected,

            /*
             * Continuidade coberta por atividade ou escudo.
             */
            (
                usd.activity_date IS NOT NULL
                OR
                uspd.protected_date IS NOT NULL
            ) AS covered,

            usd.source_task_id,

            usd.first_qualified_at,

            uspd.protected_at,

            uspd.shield_transaction_id,

            CASE
                WHEN COALESCE(
                    task_activity.tasks_completed,
                    0
                ) = 0
                    THEN 0

                WHEN task_activity.tasks_completed = 1
                    THEN 1

                WHEN task_activity.tasks_completed
                     BETWEEN 2 AND 3
                    THEN 2

                WHEN task_activity.tasks_completed
                     BETWEEN 4 AND 5
                    THEN 3

                ELSE 4
            END AS intensity

        FROM calendar

        LEFT JOIN task_activity
            ON task_activity.activity_date =
                calendar.activity_date

        LEFT JOIN xp_activity
            ON xp_activity.activity_date =
                calendar.activity_date

        LEFT JOIN public.user_streak_days AS usd
            ON usd.user_id =
                v_user_id

           AND usd.activity_date =
                calendar.activity_date

        LEFT JOIN public.user_streak_protected_days AS uspd
            ON uspd.user_id =
                v_user_id

           AND uspd.protected_date =
                calendar.activity_date
    ),

    summary AS (
        SELECT
            COUNT(*) FILTER (
                WHERE daily_activity.tasks_completed > 0
            )::integer AS active_days,

            /*
             * Apenas dias de atividade real.
             */
            COUNT(*) FILTER (
                WHERE daily_activity.qualified IS TRUE
            )::integer AS qualified_days,

            /*
             * Apenas dias em que houve uso de escudo.
             */
            COUNT(*) FILTER (
                WHERE daily_activity.protected IS TRUE
            )::integer AS protected_days,

            COALESCE(
                SUM(
                    daily_activity.tasks_completed
                ),
                0
            )::integer AS total_tasks_completed,

            COALESCE(
                SUM(
                    daily_activity.task_xp
                ),
                0
            )::integer AS total_task_xp

        FROM daily_activity
    )

    SELECT
        summary.active_days,
        summary.qualified_days,
        summary.protected_days,
        summary.total_tasks_completed,
        summary.total_task_xp,

        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'activity_date',
                        daily_activity.activity_date,

                    'tasks_completed',
                        daily_activity.tasks_completed,

                    'task_xp',
                        daily_activity.task_xp,

                    'qualified',
                        daily_activity.qualified,

                    'protected',
                        daily_activity.protected,

                    'covered',
                        daily_activity.covered,

                    'intensity',
                        daily_activity.intensity,

                    'source_task_id',
                        daily_activity.source_task_id,

                    'first_qualified_at',
                        daily_activity.first_qualified_at,

                    'protected_at',
                        daily_activity.protected_at,

                    'shield_transaction_id',
                        daily_activity.shield_transaction_id
                )
                ORDER BY
                    daily_activity.activity_date
            ),
            '[]'::jsonb
        )

    INTO
        v_active_days,
        v_qualified_days,
        v_protected_days,
        v_total_tasks_completed,
        v_total_task_xp,
        v_days

    FROM daily_activity
    CROSS JOIN summary

    GROUP BY
        summary.active_days,
        summary.qualified_days,
        summary.protected_days,
        summary.total_tasks_completed,
        summary.total_task_xp;

    /*
     * ========================================================
     * RETORNO
     * ========================================================
     */

    RETURN QUERY
    SELECT
        v_start_date,
        v_end_date,

        v_current_streak,
        v_longest_streak,

        v_available_shields,
        3::integer,
        v_total_shields_received,
        v_total_shields_used,

        v_active_days,
        v_qualified_days,
        v_protected_days,

        v_total_tasks_completed,
        v_total_task_xp,

        v_days;
END;
$$;


ALTER FUNCTION api.consistency_calendar(p_history_days integer) OWNER TO postgres;

--
-- TOC entry 305 (class 1255 OID 16919)
-- Name: create_recurrent_task(character varying, text, character varying, integer, integer, smallint[], smallint, smallint, time without time zone, date); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.create_recurrent_task(p_title character varying, p_description text, p_frequency character varying, p_weight_id integer, p_interval_value integer DEFAULT 1, p_days_of_week smallint[] DEFAULT NULL::smallint[], p_day_of_month smallint DEFAULT NULL::smallint, p_month_of_year smallint DEFAULT NULL::smallint, p_scheduled_time time without time zone DEFAULT '23:59:59'::time without time zone, p_start_date date DEFAULT CURRENT_DATE) RETURNS TABLE(recurrent_task_id integer, title character varying, description text, frequency character varying, interval_value integer, days_of_week smallint[], day_of_month smallint, month_of_year smallint, scheduled_time time without time zone, start_date date, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, is_active boolean, created_at timestamp without time zone, last_creation timestamp without time zone, frequency_label text, next_occurrence_date date, next_due_date timestamp without time zone, generated_tasks_count integer, last_generated_date date)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;

    v_title varchar;
    v_description text;
    v_frequency varchar;

    v_interval_value integer;
    v_days_of_week smallint[];
    v_day_of_month smallint;
    v_month_of_year smallint;
    v_scheduled_time time without time zone;
    v_start_date date;

    v_weight public.task_weights%ROWTYPE;
    v_recurrent_task public.recurrent_tasks%ROWTYPE;
BEGIN
    /*
     * Identifica o usuário autenticado.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Normalização dos campos.
     */
    v_title :=
        btrim(
            COALESCE(p_title, '')
        );

    v_description :=
        NULLIF(
            btrim(
                COALESCE(p_description, '')
            ),
            ''
        );

    v_frequency :=
        upper(
            btrim(
                COALESCE(p_frequency, '')
            )
        );

    v_interval_value :=
        COALESCE(
            p_interval_value,
            1
        );

    v_days_of_week :=
        p_days_of_week;

    v_day_of_month :=
        p_day_of_month;

    v_month_of_year :=
        p_month_of_year;

    v_scheduled_time :=
        COALESCE(
            p_scheduled_time,
            '23:59:59'::time
        );

    v_start_date :=
        COALESCE(
            p_start_date,
            CURRENT_DATE
        );

    /*
     * Validação do título.
     */
    IF v_title = '' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título da tarefa recorrente é obrigatório.';
    END IF;

    IF char_length(v_title) < 3
       OR char_length(v_title) > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título deve ter entre 3 e 100 caracteres.';
    END IF;

    /*
     * Validação da frequência.
     */
    IF v_frequency NOT IN (
        'DAILY',
        'WEEKLY',
        'BIWEEKLY',
        'MONTHLY',
        'YEARLY'
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A frequência informada é inválida.';
    END IF;

    /*
     * Validação do peso.
     */
    SELECT tw.*
    INTO v_weight
    FROM public.task_weights AS tw
    WHERE tw.weight_id = p_weight_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O peso informado para a tarefa recorrente é inválido.';
    END IF;

    /*
     * Regras específicas por frequência.
     */
    CASE v_frequency

        WHEN 'DAILY' THEN

            IF v_interval_value < 1
               OR v_interval_value > 365 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O intervalo diário deve estar entre 1 e 365 dias.';
            END IF;

            v_days_of_week := NULL;
            v_day_of_month := NULL;
            v_month_of_year := NULL;

        WHEN 'WEEKLY' THEN

            v_interval_value := 1;
            v_day_of_month := NULL;
            v_month_of_year := NULL;

            IF v_days_of_week IS NULL
               OR cardinality(v_days_of_week) = 0 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Selecione pelo menos um dia da semana.';
            END IF;

            IF NOT (
                v_days_of_week
                <@ ARRAY[
                    1, 2, 3, 4, 5, 6, 7
                ]::smallint[]
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana informados são inválidos.';
            END IF;

            IF game.has_duplicate_smallints(
                v_days_of_week
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana não podem se repetir.';
            END IF;

        WHEN 'BIWEEKLY' THEN

            v_interval_value := 1;
            v_day_of_month := NULL;
            v_month_of_year := NULL;

            IF v_days_of_week IS NULL
               OR cardinality(v_days_of_week) = 0 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Selecione pelo menos um dia da semana.';
            END IF;

            IF NOT (
                v_days_of_week
                <@ ARRAY[
                    1, 2, 3, 4, 5, 6, 7
                ]::smallint[]
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana informados são inválidos.';
            END IF;

            IF game.has_duplicate_smallints(
                v_days_of_week
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana não podem se repetir.';
            END IF;

        WHEN 'MONTHLY' THEN

            v_interval_value := 1;
            v_days_of_week := NULL;
            v_month_of_year := NULL;

            IF v_day_of_month IS NULL
               OR v_day_of_month < 1
               OR v_day_of_month > 31 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O dia do mês deve estar entre 1 e 31.';
            END IF;

        WHEN 'YEARLY' THEN

            v_interval_value := 1;
            v_days_of_week := NULL;

            IF v_day_of_month IS NULL
               OR v_day_of_month < 1
               OR v_day_of_month > 31 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O dia do mês deve estar entre 1 e 31.';
            END IF;

            IF v_month_of_year IS NULL
               OR v_month_of_year < 1
               OR v_month_of_year > 12 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O mês do ano deve estar entre 1 e 12.';
            END IF;

    END CASE;

    /*
     * Cria a recorrência.
     */
    INSERT INTO public.recurrent_tasks (
        user_id,
        title,
        description,
        frequency,
        weight_id,
        is_active,
        created_at,
        last_creation,
        interval_value,
        days_of_week,
        day_of_month,
        scheduled_time,
        start_date,
        month_of_year
    )
    VALUES (
        v_user_id,
        v_title,
        v_description,
        v_frequency,
        v_weight.weight_id,
        TRUE,
        CURRENT_TIMESTAMP,
        NULL,
        v_interval_value,
        v_days_of_week,
        v_day_of_month,
        v_scheduled_time,
        v_start_date,
        v_month_of_year
    )
    RETURNING *
    INTO v_recurrent_task;

    /*
     * Retorna a recorrência criada no mesmo formato
     * utilizado pela RPC de listagem.
     */
    RETURN QUERY
	SELECT listed_task.*
	FROM api.recurrent_tasks() AS listed_task
	WHERE listed_task.recurrent_task_id =
	    v_recurrent_task.recurrent_task_id;
END;
$$;


ALTER FUNCTION api.create_recurrent_task(p_title character varying, p_description text, p_frequency character varying, p_weight_id integer, p_interval_value integer, p_days_of_week smallint[], p_day_of_month smallint, p_month_of_year smallint, p_scheduled_time time without time zone, p_start_date date) OWNER TO postgres;

--
-- TOC entry 292 (class 1255 OID 16882)
-- Name: create_reward(character varying, text, integer, character varying, character varying, integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.create_reward(p_title character varying, p_description text, p_points_cost integer, p_category character varying DEFAULT NULL::character varying, p_reward_type character varying DEFAULT NULL::character varying, p_minimum_level integer DEFAULT 1) RETURNS TABLE(reward_id integer, title character varying, description text, points_cost integer, category character varying, reward_type character varying, minimum_level integer, is_active boolean, created_at timestamp without time zone, is_custom boolean, is_owner boolean, can_edit boolean, can_delete boolean, can_hide boolean, user_points integer, user_level integer, has_enough_points boolean, meets_level_requirement boolean, can_redeem boolean, redemption_count integer, last_redeemed_at timestamp without time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_user_points integer;
    v_user_level integer;

    v_title varchar;
    v_description text;
    v_category varchar;
    v_reward_type varchar;
    v_minimum_level integer;

    v_reward public.rewards%ROWTYPE;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE = 'Não foi possível identificar o usuário autenticado.';
    END IF;

    SELECT
        COALESCE(u.total_points, 0),
        COALESCE(u.current_level, 1)
    INTO
        v_user_points,
        v_user_level
    FROM public.users AS u
    WHERE u.user_id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'O usuário autenticado não foi encontrado.';
    END IF;

    v_title :=
        btrim(
            COALESCE(p_title, '')
        );

    v_description :=
        NULLIF(
            btrim(
                COALESCE(p_description, '')
            ),
            ''
        );

    v_category :=
        NULLIF(
            upper(
                btrim(
                    COALESCE(p_category, '')
                )
            ),
            ''
        );

    v_reward_type :=
        NULLIF(
            upper(
                btrim(
                    COALESCE(p_reward_type, '')
                )
            ),
            ''
        );

    v_minimum_level :=
        COALESCE(
            p_minimum_level,
            1
        );

    IF v_title = '' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da recompensa é obrigatório.';
    END IF;

    IF char_length(v_title) < 3 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da recompensa deve ter pelo menos 3 caracteres.';
    END IF;

    IF char_length(v_title) > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da recompensa deve ter no máximo 100 caracteres.';
    END IF;

    IF p_points_cost IS NULL
       OR p_points_cost <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O custo da recompensa deve ser maior que zero.';
    END IF;

    IF p_points_cost > 100000000 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O custo informado para a recompensa é muito alto.';
    END IF;

    IF v_minimum_level < 1
       OR v_minimum_level > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O nível mínimo deve estar entre 1 e 100.';
    END IF;

    INSERT INTO public.rewards (
        title,
        description,
        points_cost,
        is_active,
        category,
        user_id,
        reward_type,
        minimum_level,
        created_by_user
    )
    VALUES (
        v_title,
        v_description,
        p_points_cost,
        TRUE,
        v_category,
        v_user_id,
        v_reward_type,
        v_minimum_level,
        TRUE
    )
    RETURNING *
    INTO v_reward;

    RETURN QUERY
    SELECT
        v_reward.reward_id,
        v_reward.title,
        v_reward.description,
        v_reward.points_cost,
        v_reward.category,
        v_reward.reward_type,
        COALESCE(v_reward.minimum_level, 1),

        COALESCE(v_reward.is_active, TRUE),
        v_reward.created_at,

        TRUE,
        TRUE,
        TRUE,
        TRUE,
        FALSE,

        v_user_points,
        v_user_level,

        (
            v_user_points >=
            v_reward.points_cost
        ),

        (
            v_user_level >=
            COALESCE(
                v_reward.minimum_level,
                1
            )
        ),

        (
            COALESCE(
                v_reward.is_active,
                TRUE
            ) IS TRUE
            AND v_user_points >=
                v_reward.points_cost
            AND v_user_level >=
                COALESCE(
                    v_reward.minimum_level,
                    1
                )
        ),

        0,
        NULL::timestamp without time zone;
END;
$$;


ALTER FUNCTION api.create_reward(p_title character varying, p_description text, p_points_cost integer, p_category character varying, p_reward_type character varying, p_minimum_level integer) OWNER TO postgres;

--
-- TOC entry 293 (class 1255 OID 16828)
-- Name: create_task(character varying, text, integer, timestamp without time zone); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.create_task(p_title character varying, p_description text, p_weight_id integer, p_due_date timestamp without time zone) RETURNS TABLE(task_id integer, title character varying, description text, status character varying, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, recurrent_task_id integer, created_at timestamp without time zone, due_date timestamp without time zone, completed_at timestamp without time zone, is_overdue boolean, is_recurrent boolean)
    LANGUAGE plpgsql
    SET search_path TO 'public', 'api', 'auth'
    AS $$
DECLARE
    v_user_id integer;
    v_title varchar;
    v_task public.active_tasks%ROWTYPE;
    v_weight public.task_weights%ROWTYPE;
BEGIN
    /*
     * Identifica o usuário pelo JWT.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE = 'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Remove espaços excedentes do título.
     */
    v_title := btrim(COALESCE(p_title, ''));

    /*
     * Validação do título.
     */
    IF v_title = '' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da tarefa é obrigatório.';
    END IF;

    IF char_length(v_title) < 3 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da tarefa deve ter pelo menos 3 caracteres.';
    END IF;

    IF char_length(v_title) > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da tarefa deve ter no máximo 100 caracteres.';
    END IF;

    /*
     * O prazo é obrigatório, mas pode estar no passado.
     */
    IF p_due_date IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O prazo da tarefa é obrigatório.';
    END IF;

    /*
     * Confirma que o peso existe.
     */
    SELECT *
    INTO v_weight
    FROM public.task_weights
    WHERE task_weights.weight_id = p_weight_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O peso informado para a tarefa é inválido.';
    END IF;

    /*
     * Cria a tarefa vinculada ao usuário autenticado.
     */
    INSERT INTO public.active_tasks (
        user_id,
        recurrent_task_id,
        title,
        description,
        weight_id,
        status,
        due_date,
        completed_at
    )
    VALUES (
        v_user_id,
        NULL,
        v_title,
        NULLIF(btrim(COALESCE(p_description, '')), ''),
        p_weight_id,
        'PENDING',
        p_due_date,
        NULL
    )
    RETURNING *
    INTO v_task;

    /*
     * Retorna a tarefa já no formato esperado pelo frontend.
     */
    RETURN QUERY
    SELECT
        v_task.task_id,
        v_task.title,
        v_task.description,
        v_task.status,
        v_task.weight_id,
        v_weight.weight_name,
        v_weight.xp_value,
        v_weight.points_value,
        v_weight.penalty_value,
        v_task.recurrent_task_id,
        v_task.created_at,
        v_task.due_date,
        v_task.completed_at,

        (
            v_task.status = 'PENDING'
            AND v_task.due_date < NOW()
        ) AS is_overdue,

        FALSE AS is_recurrent;
END;
$$;


ALTER FUNCTION api.create_task(p_title character varying, p_description text, p_weight_id integer, p_due_date timestamp without time zone) OWNER TO postgres;

--
-- TOC entry 290 (class 1255 OID 16822)
-- Name: dashboard(); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.dashboard() RETURNS TABLE(user_id integer, username character varying, current_level integer, current_xp integer, current_level_xp integer, next_level_xp integer, xp_remaining integer, xp_percent numeric, total_points integer, budget numeric, streak_count integer, title_name character varying, pending_tasks bigint, completed_today bigint, overdue_tasks bigint, achievements bigint)
    LANGUAGE sql STABLE
    AS $$

SELECT

    u.user_id,

    u.username,

    u.current_level,

    u.current_xp,

    lvl.xp_required,

    nxt.xp_required,

    (nxt.xp_required-u.current_xp),

    ROUND(

        (

            (u.current_xp-lvl.xp_required)::numeric

            /

            NULLIF(

                nxt.xp_required-lvl.xp_required,

                0

            )

        )*100,

        2

    ),

    u.total_points,

    u.budget,

    u.streak_count,

    t.title_name,

    (

        SELECT COUNT(*)

        FROM active_tasks a

        WHERE

            a.user_id=u.user_id

            AND a.status='PENDING'

    ),

    (

        SELECT COUNT(*)

        FROM active_tasks a

        WHERE

            a.user_id=u.user_id

            AND a.status='COMPLETED'

            AND DATE(a.completed_at)=CURRENT_DATE

    ),

    (

        SELECT COUNT(*)

        FROM active_tasks a

        WHERE

            a.user_id=u.user_id

            AND a.status='PENDING'

            AND a.due_date<NOW()

    ),

    (

        SELECT COUNT(*)

        FROM user_achievements ua

        WHERE ua.user_id=u.user_id

    )

FROM users u

LEFT JOIN levels lvl

ON lvl.level_number=u.current_level

LEFT JOIN levels nxt

ON nxt.level_number=u.current_level+1

LEFT JOIN titles t

ON t.title_id=u.current_title_id

WHERE

u.user_id=auth.uid();

$$;


ALTER FUNCTION api.dashboard() OWNER TO postgres;

--
-- TOC entry 310 (class 1255 OID 16930)
-- Name: delete_recurrent_task(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.delete_recurrent_task(p_recurrent_task_id integer) RETURNS TABLE(recurrent_task_id integer, title character varying, deleted boolean, deletion_type character varying, generated_tasks_count integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_recurrent_task public.recurrent_tasks%ROWTYPE;
    v_generated_tasks_count integer := 0;
BEGIN
    /*
     * Usuário autenticado.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Validação do identificador.
     */
    IF p_recurrent_task_id IS NULL
       OR p_recurrent_task_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da tarefa recorrente é inválido.';
    END IF;

    /*
     * Busca somente uma recorrência visível
     * pertencente ao usuário.
     */
    SELECT rt.*
    INTO v_recurrent_task
    FROM public.recurrent_tasks AS rt
    WHERE rt.recurrent_task_id =
            p_recurrent_task_id
      AND rt.user_id =
            v_user_id
      AND COALESCE(
            rt.is_archived,
            FALSE
          ) IS FALSE
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A tarefa recorrente não foi encontrada ou não pertence ao usuário autenticado.';
    END IF;

    /*
     * Verifica quantas tarefas já foram geradas.
     */
    SELECT COUNT(*)::integer
    INTO v_generated_tasks_count
    FROM public.active_tasks AS at
    WHERE at.recurrent_task_id =
        v_recurrent_task.recurrent_task_id;

    /*
     * Com histórico: arquivamento lógico.
     */
    IF v_generated_tasks_count > 0 THEN

        UPDATE public.recurrent_tasks AS rt
        SET
            is_active =
                FALSE,

            is_archived =
                TRUE,

            archived_at =
                CURRENT_TIMESTAMP

        WHERE rt.recurrent_task_id =
                v_recurrent_task.recurrent_task_id
          AND rt.user_id =
                v_user_id;

        RETURN QUERY
        SELECT
            v_recurrent_task.recurrent_task_id,
            v_recurrent_task.title,
            TRUE,
            'ARCHIVED'::varchar,
            v_generated_tasks_count;

        RETURN;

    END IF;

    /*
     * Sem histórico: exclusão física.
     */
    DELETE FROM public.recurrent_tasks AS rt
    WHERE rt.recurrent_task_id =
            v_recurrent_task.recurrent_task_id
      AND rt.user_id =
            v_user_id;

    RETURN QUERY
    SELECT
        v_recurrent_task.recurrent_task_id,
        v_recurrent_task.title,
        TRUE,
        'PERMANENT'::varchar,
        0;
END;
$$;


ALTER FUNCTION api.delete_recurrent_task(p_recurrent_task_id integer) OWNER TO postgres;

--
-- TOC entry 300 (class 1255 OID 16891)
-- Name: delete_reward(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.delete_reward(p_reward_id integer) RETURNS TABLE(reward_id integer, title character varying, deleted boolean, deletion_type character varying)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_reward public.rewards%ROWTYPE;
    v_redemption_count integer;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE = 'Não foi possível identificar o usuário autenticado.';
    END IF;

    IF p_reward_id IS NULL OR p_reward_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O identificador da recompensa é inválido.';
    END IF;

    SELECT r.*
    INTO v_reward
    FROM public.rewards AS r
    WHERE r.reward_id = p_reward_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'A recompensa não foi encontrada.';
    END IF;

    IF COALESCE(v_reward.created_by_user, FALSE) IS FALSE
       OR v_reward.user_id IS DISTINCT FROM v_user_id THEN
        RAISE EXCEPTION USING
            ERRCODE = '42501',
            MESSAGE = 'Somente recompensas personalizadas do próprio usuário podem ser excluídas.';
    END IF;

    SELECT COUNT(*)::integer
    INTO v_redemption_count
    FROM public.user_rewards AS ur
    WHERE ur.reward_id = v_reward.reward_id;

    IF v_redemption_count > 0 THEN

        UPDATE public.rewards AS r
        SET is_active = FALSE
        WHERE r.reward_id = v_reward.reward_id;

        RETURN QUERY
        SELECT
            v_reward.reward_id,
            v_reward.title,
            TRUE,
            'DEACTIVATED'::varchar;

        RETURN;
    END IF;

    DELETE FROM public.rewards AS r
    WHERE r.reward_id = v_reward.reward_id;

    RETURN QUERY
    SELECT
        v_reward.reward_id,
        v_reward.title,
        TRUE,
        'PERMANENT'::varchar;
END;
$$;


ALTER FUNCTION api.delete_reward(p_reward_id integer) OWNER TO postgres;

--
-- TOC entry 294 (class 1255 OID 16833)
-- Name: delete_task(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.delete_task(p_task_id integer) RETURNS TABLE(task_id integer, title character varying, deleted boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth'
    AS $$
DECLARE
    v_user_id integer;
    v_task public.active_tasks%ROWTYPE;
BEGIN
    /*
     * Identifica o usuário pelo JWT.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE = 'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Valida o ID recebido.
     */
    IF p_task_id IS NULL OR p_task_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O identificador da tarefa é inválido.';
    END IF;

    /*
     * Busca e bloqueia a tarefa durante a operação.
     *
     * O filtro pelo usuário impede exclusão de tarefas alheias.
     */
    SELECT t.*
    INTO v_task
    FROM public.active_tasks t
    WHERE t.task_id = p_task_id
      AND t.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'A tarefa não foi encontrada ou não pertence ao usuário autenticado.';
    END IF;

    /*
     * Apenas tarefas pendentes podem ser excluídas.
     */
    IF v_task.status = 'COMPLETED' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Uma tarefa concluída não pode ser excluída.';
    END IF;

    IF v_task.status <> 'PENDING' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'Somente tarefas pendentes podem ser excluídas.';
    END IF;

    /*
     * Exclui definitivamente.
     */
    DELETE FROM public.active_tasks
    WHERE active_tasks.task_id = v_task.task_id;

    /*
     * Retorno para o frontend.
     */
    RETURN QUERY
    SELECT
        v_task.task_id,
        v_task.title,
        TRUE;
END;
$$;


ALTER FUNCTION api.delete_task(p_task_id integer) OWNER TO postgres;

--
-- TOC entry 299 (class 1255 OID 16896)
-- Name: hidden_rewards(); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.hidden_rewards() RETURNS TABLE(reward_id integer, title character varying, description text, points_cost integer, category character varying, reward_type character varying, minimum_level integer, hidden_at timestamp without time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    RETURN QUERY
    SELECT
        r.reward_id,
        r.title,
        r.description,
        r.points_cost,
        r.category,
        r.reward_type,
        COALESCE(r.minimum_level, 1),
        hidden.hidden_at
    FROM public.user_hidden_rewards AS hidden
    INNER JOIN public.rewards AS r
        ON r.reward_id = hidden.reward_id
    WHERE hidden.user_id = v_user_id
      AND COALESCE(r.created_by_user, FALSE) IS FALSE
      AND r.user_id IS NULL
      AND COALESCE(r.is_active, TRUE) IS TRUE
    ORDER BY
        hidden.hidden_at DESC,
        r.reward_id;
END;
$$;


ALTER FUNCTION api.hidden_rewards() OWNER TO postgres;

--
-- TOC entry 297 (class 1255 OID 16879)
-- Name: hide_reward(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.hide_reward(p_reward_id integer) RETURNS TABLE(reward_id integer, title character varying, hidden boolean, hidden_at timestamp without time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_reward public.rewards%ROWTYPE;
    v_hidden_at timestamp without time zone;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    IF p_reward_id IS NULL
       OR p_reward_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da recompensa é inválido.';
    END IF;

    SELECT r.*
    INTO v_reward
    FROM public.rewards AS r
    WHERE r.reward_id = p_reward_id
      AND COALESCE(r.is_active, TRUE) IS TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A recompensa não foi encontrada ou está desativada.';
    END IF;

    IF COALESCE(v_reward.created_by_user, FALSE) IS TRUE
       OR v_reward.user_id IS NOT NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Somente recompensas predefinidas podem ser ocultadas.';
    END IF;

    v_hidden_at := CURRENT_TIMESTAMP;

    INSERT INTO public.user_hidden_rewards AS hidden_reward (
        user_id,
        reward_id,
        hidden_at
    )
    VALUES (
        v_user_id,
        v_reward.reward_id,
        v_hidden_at
    )
    ON CONFLICT ON CONSTRAINT user_hidden_rewards_pkey
    DO UPDATE
    SET hidden_at = EXCLUDED.hidden_at
    RETURNING hidden_reward.hidden_at
    INTO v_hidden_at;

    RETURN QUERY
    SELECT
        v_reward.reward_id,
        v_reward.title,
        TRUE,
        v_hidden_at;
END;
$$;


ALTER FUNCTION api.hide_reward(p_reward_id integer) OWNER TO postgres;

--
-- TOC entry 320 (class 1255 OID 17150)
-- Name: onboarding_status(character varying, integer, integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.onboarding_status(p_tutorial_key character varying DEFAULT 'INITIAL_GUIDE'::character varying, p_total_steps integer DEFAULT 10, p_tutorial_version integer DEFAULT 1) RETURNS TABLE(tutorial_key character varying, tutorial_version integer, status character varying, current_step integer, total_steps integer, last_route character varying, started_at timestamp without time zone, completed_at timestamp without time zone, skipped_at timestamp without time zone, created_at timestamp without time zone, updated_at timestamp without time zone, should_start boolean, should_resume boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $_$
DECLARE
    v_user_id integer;
    v_tutorial_key character varying(50);
    v_total_steps integer;
    v_tutorial_version integer;
BEGIN
    /*
     * ========================================================
     * USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;

    /*
     * ========================================================
     * PARÂMETROS
     * ========================================================
     */

    v_tutorial_key :=
        upper(
            btrim(
                COALESCE(
                    p_tutorial_key,
                    ''
                )
            )
        );

    IF v_tutorial_key = '' THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A identificação do tutorial é obrigatória.';

    END IF;

    IF v_tutorial_key !~
       '^[A-Z0-9_]+$' THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A identificação do tutorial possui formato inválido.';

    END IF;

    v_total_steps :=
        COALESCE(
            p_total_steps,
            10
        );

    IF v_total_steps < 1
       OR v_total_steps > 100 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A quantidade de etapas do tutorial é inválida.';

    END IF;

    v_tutorial_version :=
        COALESCE(
            p_tutorial_version,
            1
        );

    IF v_tutorial_version < 1 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A versão do tutorial é inválida.';

    END IF;

    /*
     * ========================================================
     * ESTADO INICIAL
     * ========================================================
     */

    INSERT INTO public.user_onboarding_progress (
        user_id,
        tutorial_key,
        tutorial_version,
        status,
        current_step,
        total_steps,
        last_route
    )
    VALUES (
        v_user_id,
        v_tutorial_key,
        v_tutorial_version,
        'NOT_STARTED',
        1,
        v_total_steps,
        'dashboard'
    )

    ON CONFLICT ON CONSTRAINT
        user_onboarding_progress_pkey

    DO NOTHING;

    /*
     * ========================================================
     * RETORNO
     * ========================================================
     */

    RETURN QUERY
    SELECT
        progress.tutorial_key,
        progress.tutorial_version,
        progress.status,
        progress.current_step,
        progress.total_steps,
        progress.last_route,
        progress.started_at,
        progress.completed_at,
        progress.skipped_at,
        progress.created_at,
        progress.updated_at,

        progress.status =
            'NOT_STARTED'
            AS should_start,

        progress.status =
            'IN_PROGRESS'
            AS should_resume

    FROM public.user_onboarding_progress
        AS progress

    WHERE progress.user_id =
            v_user_id

      AND progress.tutorial_key =
            v_tutorial_key;
END;
$_$;


ALTER FUNCTION api.onboarding_status(p_tutorial_key character varying, p_total_steps integer, p_tutorial_version integer) OWNER TO postgres;

--
-- TOC entry 302 (class 1255 OID 16915)
-- Name: recurrent_tasks(); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.recurrent_tasks() RETURNS TABLE(recurrent_task_id integer, title character varying, description text, frequency character varying, interval_value integer, days_of_week smallint[], day_of_month smallint, month_of_year smallint, scheduled_time time without time zone, start_date date, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, is_active boolean, created_at timestamp without time zone, last_creation timestamp without time zone, frequency_label text, next_occurrence_date date, next_due_date timestamp without time zone, generated_tasks_count integer, last_generated_date date)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    RETURN QUERY

    WITH recurrent_data AS (
        SELECT
            rt.recurrent_task_id,
            rt.title,
            rt.description,

            rt.frequency,
            rt.interval_value,
            rt.days_of_week,
            rt.day_of_month,
            rt.month_of_year,
            rt.scheduled_time,
            rt.start_date,

            rt.weight_id,
            tw.weight_name,
            tw.xp_value,
            tw.points_value,
            tw.penalty_value,

            COALESCE(rt.is_active, TRUE)
                AS is_active,

            rt.created_at,
            rt.last_creation,

            generated.generated_tasks_count,
            generated.last_generated_date

        FROM public.recurrent_tasks AS rt

        INNER JOIN public.task_weights AS tw
            ON tw.weight_id = rt.weight_id

        LEFT JOIN LATERAL (
            SELECT
                COUNT(*)::integer
                    AS generated_tasks_count,

                MAX(at.recurrence_date)
                    AS last_generated_date

            FROM public.active_tasks AS at

            WHERE at.recurrent_task_id =
                rt.recurrent_task_id
        ) AS generated
            ON TRUE

        WHERE rt.user_id = v_user_id
		  AND COALESCE(
		      rt.is_archived,
		      FALSE
		  ) IS FALSE
    )

    SELECT
        rd.recurrent_task_id,
        rd.title,
        rd.description,

        rd.frequency,
        rd.interval_value,
        rd.days_of_week,
        rd.day_of_month,
        rd.month_of_year,
        rd.scheduled_time,
        rd.start_date,

        rd.weight_id,
        rd.weight_name,
        rd.xp_value,
        rd.points_value,
        rd.penalty_value,

        rd.is_active,
        rd.created_at,
        rd.last_creation,

        CASE rd.frequency
            WHEN 'DAILY' THEN
                CASE
                    WHEN rd.interval_value = 1
                        THEN 'Todos os dias'
                    ELSE
                        format(
                            'A cada %s dias',
                            rd.interval_value
                        )
                END

            WHEN 'WEEKLY' THEN
                'Semanalmente nos dias selecionados'

            WHEN 'BIWEEKLY' THEN
                'A cada duas semanas nos dias selecionados'

            WHEN 'MONTHLY' THEN
                format(
                    'Mensalmente no dia %s',
                    rd.day_of_month
                )

            WHEN 'YEARLY' THEN
                format(
                    'Anualmente em %s/%s',
                    lpad(
                        rd.day_of_month::text,
                        2,
                        '0'
                    ),
                    lpad(
                        rd.month_of_year::text,
                        2,
                        '0'
                    )
                )

            ELSE
                rd.frequency::text
        END AS frequency_label,

        CASE
            WHEN rd.is_active IS FALSE
                THEN NULL::date
            ELSE
                next_occurrence.next_date::date
        END AS next_occurrence_date,

        CASE
            WHEN rd.is_active IS FALSE
                THEN NULL::timestamp without time zone

            WHEN next_occurrence.next_date IS NULL
                THEN NULL::timestamp without time zone

            ELSE
                (
                    next_occurrence.next_date::date
                    + rd.scheduled_time
                )::timestamp without time zone
        END AS next_due_date,

        COALESCE(
            rd.generated_tasks_count,
            0
        )::integer,

        rd.last_generated_date

    FROM recurrent_data AS rd

    LEFT JOIN LATERAL (
        SELECT
            candidate.candidate_date
                AS next_date

        FROM generate_series(
            GREATEST(
                CURRENT_DATE,
                rd.start_date
            ),
            GREATEST(
                CURRENT_DATE,
                rd.start_date
            ) + INTERVAL '400 days',
            INTERVAL '1 day'
        ) AS series(candidate_timestamp)

        CROSS JOIN LATERAL (
            SELECT
                series.candidate_timestamp::date
                    AS candidate_date
        ) AS candidate

        WHERE
            (
                rd.frequency = 'DAILY'
                AND (
                    candidate.candidate_date
                    - rd.start_date
                ) % rd.interval_value = 0
            )

            OR

            (
                rd.frequency = 'WEEKLY'
                AND EXTRACT(
                    ISODOW
                    FROM candidate.candidate_date
                )::smallint = ANY(
                    rd.days_of_week
                )
            )

            OR

            (
                rd.frequency = 'BIWEEKLY'
                AND EXTRACT(
                    ISODOW
                    FROM candidate.candidate_date
                )::smallint = ANY(
                    rd.days_of_week
                )
                AND (
                    (
                        candidate.candidate_date
                        - rd.start_date
                    ) / 7
                ) % 2 = 0
            )

            OR

            (
                rd.frequency = 'MONTHLY'
                AND EXTRACT(
                    DAY
                    FROM candidate.candidate_date
                )::smallint =
                    LEAST(
                        rd.day_of_month,
                        EXTRACT(
                            DAY
                            FROM (
                                date_trunc(
                                    'month',
                                    candidate.candidate_date
                                )
                                + INTERVAL '1 month'
                                - INTERVAL '1 day'
                            )
                        )::smallint
                    )
            )

            OR

            (
                rd.frequency = 'YEARLY'
                AND EXTRACT(
                    MONTH
                    FROM candidate.candidate_date
                )::smallint =
                    rd.month_of_year

                AND EXTRACT(
                    DAY
                    FROM candidate.candidate_date
                )::smallint =
                    LEAST(
                        rd.day_of_month,
                        EXTRACT(
                            DAY
                            FROM (
                                date_trunc(
                                    'month',
                                    candidate.candidate_date
                                )
                                + INTERVAL '1 month'
                                - INTERVAL '1 day'
                            )
                        )::smallint
                    )
            )

        ORDER BY
            candidate.candidate_date

        LIMIT 1
    ) AS next_occurrence
        ON TRUE

    ORDER BY
        rd.is_active DESC,
        next_occurrence.next_date,
        rd.scheduled_time,
        rd.recurrent_task_id;
END;
$$;


ALTER FUNCTION api.recurrent_tasks() OWNER TO postgres;

--
-- TOC entry 301 (class 1255 OID 16892)
-- Name: redeem_reward(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.redeem_reward(p_reward_id integer) RETURNS TABLE(user_reward_id integer, reward_id integer, title character varying, points_spent integer, remaining_points integer, purchased_at timestamp without time zone, redemption_count integer, achievements_unlocked jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;

    v_user public.users%ROWTYPE;
    v_reward public.rewards%ROWTYPE;
    v_user_reward public.user_rewards%ROWTYPE;

    v_points_spent integer;
    v_remaining_points integer;
    v_redemption_count integer;

    v_purchased_at timestamp without time zone;

    v_achievements_unlocked jsonb :=
        '[]'::jsonb;
BEGIN
    /*
     * Identifica o usuário autenticado pelo JWT.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Valida o identificador recebido.
     */
    IF p_reward_id IS NULL
       OR p_reward_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da recompensa é inválido.';
    END IF;

    /*
     * Busca a recompensa.
     *
     * Ela precisa ser:
     * - global; ou
     * - personalizada e pertencente ao usuário.
     */
    SELECT r.*
    INTO v_reward
    FROM public.rewards AS r
    WHERE r.reward_id = p_reward_id
      AND (
          (
              COALESCE(
                  r.created_by_user,
                  FALSE
              ) IS FALSE
              AND r.user_id IS NULL
          )
          OR
          (
              r.created_by_user IS TRUE
              AND r.user_id = v_user_id
          )
      )
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A recompensa não foi encontrada ou não está disponível para este usuário.';
    END IF;

    /*
     * Recompensas desativadas não podem ser resgatadas.
     */
    IF COALESCE(
        v_reward.is_active,
        TRUE
    ) IS FALSE THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Esta recompensa está desativada.';
    END IF;

    /*
     * Recompensas globais ocultadas também não podem ser
     * resgatadas enquanto estiverem ocultas.
     */
    IF COALESCE(
        v_reward.created_by_user,
        FALSE
    ) IS FALSE
    AND EXISTS (
        SELECT 1
        FROM public.user_hidden_rewards AS hidden_reward
        WHERE hidden_reward.user_id = v_user_id
          AND hidden_reward.reward_id =
              v_reward.reward_id
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Esta recompensa está oculta para o usuário.';
    END IF;

    /*
     * Valida o custo configurado.
     */
    IF v_reward.points_cost IS NULL
       OR v_reward.points_cost <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A recompensa possui um custo inválido.';
    END IF;

    /*
     * Bloqueia o usuário.
     *
     * Isso impede que duas requisições simultâneas gastem
     * o mesmo saldo de pontos.
     */
    SELECT u.*
    INTO v_user
    FROM public.users AS u
    WHERE u.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'O usuário autenticado não foi encontrado.';
    END IF;

    /*
     * Verifica o nível mínimo.
     */
    IF COALESCE(
        v_user.current_level,
        1
    ) < COALESCE(
        v_reward.minimum_level,
        1
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                format(
                    'Esta recompensa exige o nível mínimo %s.',
                    COALESCE(
                        v_reward.minimum_level,
                        1
                    )
                );
    END IF;

    /*
     * Verifica o saldo disponível.
     */
    IF COALESCE(
        v_user.total_points,
        0
    ) < v_reward.points_cost THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                format(
                    'Pontos insuficientes. Você possui %s pontos e precisa de %s.',
                    COALESCE(
                        v_user.total_points,
                        0
                    ),
                    v_reward.points_cost
                );
    END IF;

    v_points_spent :=
        v_reward.points_cost;

    v_remaining_points :=
        COALESCE(
            v_user.total_points,
            0
        ) - v_points_spent;

    v_purchased_at :=
        CURRENT_TIMESTAMP;

    /*
     * Debita os pontos do usuário.
     */
    UPDATE public.users AS updated_user
    SET
        total_points =
            v_remaining_points,

        updated_at =
            CURRENT_TIMESTAMP
    WHERE updated_user.user_id =
        v_user_id;

    /*
     * Registra o gasto.
     *
     * points_amount é negativo para representar
     * a saída de pontos.
     */
    INSERT INTO public.points_history (
        user_id,
        transaction_type,
        description,
        points_amount,
        accumulated_points
    )
    VALUES (
        v_user_id,
        'SPENT',
        'Pontos utilizados no resgate da recompensa: '
            || v_reward.title,
        -v_points_spent,
        v_remaining_points
    );

    /*
     * Registra o resgate.
     *
     * A tabela permite múltiplos resgates da mesma
     * recompensa pelo mesmo usuário.
     */
    INSERT INTO public.user_rewards (
        user_id,
        reward_id,
        purchased_at,
        points_spent
    )
    VALUES (
        v_user_id,
        v_reward.reward_id,
        v_purchased_at,
        v_points_spent
    )
    RETURNING *
    INTO v_user_reward;

    /*
     * Quantidade total de vezes que o usuário
     * resgatou esta recompensa.
     */
    SELECT COUNT(*)::integer
    INTO v_redemption_count
    FROM public.user_rewards AS reward_history
    WHERE reward_history.user_id =
            v_user_id
      AND reward_history.reward_id =
            v_reward.reward_id;

    /*
     * Verifica conquistas já suportadas pela função game.
     *
     * Usamos MANUAL_CHECK porque a versão atual de
     * game.check_achievements ainda não possui um verificador
     * específico para REWARD_PURCHASED.
     *
     * O contexto já registra o evento real, permitindo
     * implementar essas conquistas depois sem alterar esta RPC.
     */
    SELECT
        COALESCE(
            jsonb_agg(
                to_jsonb(unlocked)
                ORDER BY unlocked.achievement_id
            ),
            '[]'::jsonb
        )
    INTO v_achievements_unlocked
    FROM game.check_achievements(
        v_user_id,
        'MANUAL_CHECK',
        jsonb_build_object(
            'source',
                'REWARD_PURCHASED',

            'reward_id',
                v_reward.reward_id,

            'user_reward_id',
                v_user_reward.user_reward_id,

            'points_spent',
                v_points_spent,

            'remaining_points',
                v_remaining_points,

            'redemption_count',
                v_redemption_count,

            'purchased_at',
                v_purchased_at
        )
    ) AS unlocked;

    /*
     * Retorna o resultado para o frontend.
     */
    RETURN QUERY
    SELECT
        v_user_reward.user_reward_id,
        v_reward.reward_id,
        v_reward.title,
        v_points_spent,
        v_remaining_points,
        v_purchased_at,
        v_redemption_count,
        v_achievements_unlocked;
END;
$$;


ALTER FUNCTION api.redeem_reward(p_reward_id integer) OWNER TO postgres;

--
-- TOC entry 322 (class 1255 OID 17153)
-- Name: restart_onboarding(character varying, integer, integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.restart_onboarding(p_tutorial_key character varying DEFAULT 'INITIAL_GUIDE'::character varying, p_total_steps integer DEFAULT 10, p_tutorial_version integer DEFAULT 1) RETURNS TABLE(tutorial_key character varying, tutorial_version integer, status character varying, current_step integer, total_steps integer, last_route character varying, started_at timestamp without time zone, completed_at timestamp without time zone, skipped_at timestamp without time zone, updated_at timestamp without time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $_$
DECLARE
    v_user_id integer;
    v_tutorial_key character varying(50);
    v_total_steps integer;
    v_tutorial_version integer;
BEGIN
    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;

    v_tutorial_key :=
        upper(
            btrim(
                COALESCE(
                    p_tutorial_key,
                    ''
                )
            )
        );

    IF v_tutorial_key = ''
       OR v_tutorial_key !~
            '^[A-Z0-9_]+$' THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A identificação do tutorial é inválida.';

    END IF;

    v_total_steps :=
        COALESCE(
            p_total_steps,
            10
        );

    IF v_total_steps < 1
       OR v_total_steps > 100 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A quantidade de etapas do tutorial é inválida.';

    END IF;

    v_tutorial_version :=
        COALESCE(
            p_tutorial_version,
            1
        );

    IF v_tutorial_version < 1 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A versão do tutorial é inválida.';

    END IF;

    INSERT INTO public.user_onboarding_progress (
        user_id,
        tutorial_key,
        tutorial_version,
        status,
        current_step,
        total_steps,
        last_route,
        started_at,
        completed_at,
        skipped_at
    )
    VALUES (
        v_user_id,
        v_tutorial_key,
        v_tutorial_version,
        'NOT_STARTED',
        1,
        v_total_steps,
        'dashboard',
        NULL,
        NULL,
        NULL
    )

    ON CONFLICT ON CONSTRAINT
        user_onboarding_progress_pkey

    DO UPDATE
    SET
        tutorial_version =
            EXCLUDED.tutorial_version,

        status =
            'NOT_STARTED',

        current_step =
            1,

        total_steps =
            EXCLUDED.total_steps,

        last_route =
            'dashboard',

        started_at =
            NULL,

        completed_at =
            NULL,

        skipped_at =
            NULL;

    RETURN QUERY
    SELECT
        progress.tutorial_key,
        progress.tutorial_version,
        progress.status,
        progress.current_step,
        progress.total_steps,
        progress.last_route,
        progress.started_at,
        progress.completed_at,
        progress.skipped_at,
        progress.updated_at

    FROM public.user_onboarding_progress
        AS progress

    WHERE progress.user_id =
            v_user_id

      AND progress.tutorial_key =
            v_tutorial_key;
END;
$_$;


ALTER FUNCTION api.restart_onboarding(p_tutorial_key character varying, p_total_steps integer, p_tutorial_version integer) OWNER TO postgres;

--
-- TOC entry 298 (class 1255 OID 16880)
-- Name: restore_reward(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.restore_reward(p_reward_id integer) RETURNS TABLE(reward_id integer, title character varying, restored boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_reward public.rewards%ROWTYPE;
    v_deleted_count integer;
BEGIN
    /*
     * Identifica o usuário autenticado.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Valida o ID recebido.
     */
    IF p_reward_id IS NULL
       OR p_reward_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da recompensa é inválido.';
    END IF;

    /*
     * Confirma que a recompensa existe e é global.
     */
    SELECT r.*
    INTO v_reward
    FROM public.rewards AS r
    WHERE r.reward_id = p_reward_id
      AND COALESCE(r.is_active, TRUE) IS TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A recompensa não foi encontrada ou está desativada.';
    END IF;

    IF COALESCE(v_reward.created_by_user, FALSE) IS TRUE
       OR v_reward.user_id IS NOT NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Somente recompensas predefinidas podem ser restauradas.';
    END IF;

    /*
     * Remove a ocultação apenas para o usuário autenticado.
     */
    DELETE FROM public.user_hidden_rewards AS hidden_reward
    WHERE hidden_reward.user_id = v_user_id
      AND hidden_reward.reward_id = v_reward.reward_id;

    GET DIAGNOSTICS
        v_deleted_count = ROW_COUNT;

    /*
     * Se nada foi removido, a recompensa não estava oculta.
     */
    IF v_deleted_count = 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Esta recompensa não está oculta para o usuário.';
    END IF;

    RETURN QUERY
    SELECT
        v_reward.reward_id,
        v_reward.title,
        TRUE;
END;
$$;


ALTER FUNCTION api.restore_reward(p_reward_id integer) OWNER TO postgres;

--
-- TOC entry 296 (class 1255 OID 16878)
-- Name: rewards(); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.rewards() RETURNS TABLE(reward_id integer, title character varying, description text, points_cost integer, category character varying, reward_type character varying, minimum_level integer, is_active boolean, created_at timestamp without time zone, is_custom boolean, is_owner boolean, can_edit boolean, can_delete boolean, can_hide boolean, user_points integer, user_level integer, has_enough_points boolean, meets_level_requirement boolean, can_redeem boolean, redemption_count integer, last_redeemed_at timestamp without time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_user_points integer;
    v_user_level integer;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    SELECT
        COALESCE(u.total_points, 0),
        COALESCE(u.current_level, 1)
    INTO
        v_user_points,
        v_user_level
    FROM public.users AS u
    WHERE u.user_id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'O usuário autenticado não foi encontrado.';
    END IF;

    RETURN QUERY

    SELECT
        r.reward_id,
        r.title,
        r.description,
        r.points_cost,
        r.category,
        r.reward_type,
        COALESCE(r.minimum_level, 1),

        COALESCE(r.is_active, TRUE),
        r.created_at,

        COALESCE(r.created_by_user, FALSE)
            AS is_custom,

        (
            r.created_by_user IS TRUE
            AND r.user_id = v_user_id
        ) AS is_owner,

        (
            r.created_by_user IS TRUE
            AND r.user_id = v_user_id
        ) AS can_edit,

        (
            r.created_by_user IS TRUE
            AND r.user_id = v_user_id
        ) AS can_delete,

        (
            COALESCE(r.created_by_user, FALSE) IS FALSE
            AND r.user_id IS NULL
        ) AS can_hide,

        v_user_points,
        v_user_level,

        (
            v_user_points >= r.points_cost
        ) AS has_enough_points,

        (
            v_user_level >=
            COALESCE(r.minimum_level, 1)
        ) AS meets_level_requirement,

        (
            COALESCE(r.is_active, TRUE) IS TRUE
            AND v_user_points >= r.points_cost
            AND v_user_level >=
                COALESCE(r.minimum_level, 1)
        ) AS can_redeem,

        COALESCE(
            redemption.total,
            0
        )::integer AS redemption_count,

        redemption.last_redeemed_at

    FROM public.rewards AS r

    LEFT JOIN LATERAL (
        SELECT
            COUNT(*)::integer AS total,
            MAX(ur.purchased_at)
                AS last_redeemed_at
        FROM public.user_rewards AS ur
        WHERE ur.user_id = v_user_id
          AND ur.reward_id = r.reward_id
    ) AS redemption
        ON TRUE

    WHERE COALESCE(r.is_active, TRUE) IS TRUE

      AND (
          /*
           * Recompensa global.
           */
          (
              COALESCE(r.created_by_user, FALSE) IS FALSE
              AND r.user_id IS NULL
          )

          OR

          /*
           * Recompensa personalizada do usuário.
           */
          (
              r.created_by_user IS TRUE
              AND r.user_id = v_user_id
          )
      )

      /*
       * Remove da listagem as globais ocultadas
       * especificamente por este usuário.
       */
      AND NOT EXISTS (
          SELECT 1
          FROM public.user_hidden_rewards AS hidden
          WHERE hidden.user_id = v_user_id
            AND hidden.reward_id = r.reward_id
      )

    ORDER BY
        CASE
            WHEN r.created_by_user IS TRUE
                THEN 1
            ELSE 2
        END,
        r.points_cost,
        r.reward_id;
END;
$$;


ALTER FUNCTION api.rewards() OWNER TO postgres;

--
-- TOC entry 318 (class 1255 OID 17104)
-- Name: streak_summary(integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.streak_summary(p_history_days integer DEFAULT 14) RETURNS TABLE(current_streak integer, longest_streak integer, last_qualified_date date, qualified_today boolean, days_since_last_activity integer, available_shields integer, max_shields integer, total_shields_received integer, total_shields_used integer, recent_days jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_history_days integer;

    v_current_streak integer := 0;
    v_longest_streak integer := 0;
    v_last_qualified_date date;

    v_available_shields integer := 0;
    v_total_shields_received integer := 0;
    v_total_shields_used integer := 0;

    v_recent_days jsonb := '[]'::jsonb;
BEGIN
    /*
     * ========================================================
     * USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;

    /*
     * ========================================================
     * PERÍODO
     * ========================================================
     */

    v_history_days :=
        LEAST(
            GREATEST(
                COALESCE(
                    p_history_days,
                    14
                ),
                1
            ),
            90
        );

    /*
     * ========================================================
     * SINCRONIZAÇÃO DO STREAK
     * ========================================================
     *
     * Esta chamada também:
     *
     * - detecta dias perdidos;
     * - consome escudos automaticamente;
     * - registra os dias protegidos;
     * - atualiza o streak consolidado.
     */

    v_current_streak :=
        game.refresh_user_streak(
            v_user_id,
            CURRENT_DATE
        );

    /*
     * ========================================================
     * ESTADO CONSOLIDADO
     * ========================================================
     */

    SELECT
        COALESCE(
            us.longest_streak,
            0
        ),

        us.last_qualified_date

    INTO
        v_longest_streak,
        v_last_qualified_date

    FROM public.user_streaks AS us
    WHERE us.user_id =
        v_user_id;

    /*
     * A função refresh_user_streak garante a existência
     * desse registro.
     */

    SELECT
        COALESCE(
            uss.available_shields,
            0
        ),

        COALESCE(
            uss.total_received,
            0
        ),

        COALESCE(
            uss.total_used,
            0
        )

    INTO
        v_available_shields,
        v_total_shields_received,
        v_total_shields_used

    FROM public.user_streak_shields AS uss
    WHERE uss.user_id =
        v_user_id;

    /*
     * ========================================================
     * HISTÓRICO RECENTE
     * ========================================================
     */

    SELECT
        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'activity_date',
                        calendar.activity_date,

                    /*
                     * Houve atividade real qualificada.
                     */
                    'qualified',
                        usd.activity_date IS NOT NULL,

                    /*
                     * Houve consumo de escudo nessa data.
                     */
                    'protected',
                        uspd.protected_date IS NOT NULL,

                    /*
                     * O dia possui atividade real ou proteção.
                     */
                    'covered',
                        (
                            usd.activity_date IS NOT NULL
                            OR
                            uspd.protected_date IS NOT NULL
                        ),

                    'source_task_id',
                        usd.source_task_id,

                    'first_qualified_at',
                        usd.first_qualified_at,

                    'protected_at',
                        uspd.protected_at,

                    'shield_transaction_id',
                        uspd.shield_transaction_id

                )
                ORDER BY
                    calendar.activity_date
            ),
            '[]'::jsonb
        )

    INTO
        v_recent_days

    FROM (
        SELECT
            generated_date::date AS activity_date

        FROM generate_series(
            CURRENT_DATE -
                (v_history_days - 1),

            CURRENT_DATE,

            INTERVAL '1 day'
        ) AS generated(generated_date)
    ) AS calendar

    LEFT JOIN public.user_streak_days AS usd
        ON usd.user_id =
            v_user_id

       AND usd.activity_date =
            calendar.activity_date

    LEFT JOIN public.user_streak_protected_days AS uspd
        ON uspd.user_id =
            v_user_id

       AND uspd.protected_date =
            calendar.activity_date;

    /*
     * ========================================================
     * RETORNO
     * ========================================================
     */

    RETURN QUERY
    SELECT
        v_current_streak,

        v_longest_streak,

        v_last_qualified_date,

        EXISTS (
            SELECT 1
            FROM public.user_streak_days AS usd
            WHERE usd.user_id =
                    v_user_id
              AND usd.activity_date =
                    CURRENT_DATE
        ),

        CASE
            WHEN v_last_qualified_date IS NULL
                THEN NULL::integer

            ELSE
                (
                    CURRENT_DATE -
                    v_last_qualified_date
                )::integer
        END,

        v_available_shields,

        3::integer,

        v_total_shields_received,

        v_total_shields_used,

        v_recent_days;
END;
$$;


ALTER FUNCTION api.streak_summary(p_history_days integer) OWNER TO postgres;

--
-- TOC entry 291 (class 1255 OID 16825)
-- Name: tasks(); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.tasks() RETURNS TABLE(task_id integer, title character varying, description text, status character varying, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, recurrent_task_id integer, created_at timestamp without time zone, due_date timestamp without time zone, completed_at timestamp without time zone, is_overdue boolean, is_recurrent boolean)
    LANGUAGE sql STABLE
    AS $$
    SELECT
        t.task_id,
        t.title,
        t.description,
        t.status,
        t.weight_id,
        w.weight_name,
        w.xp_value AS xp_reward,
        w.points_value AS points_reward,
        w.penalty_value,
        t.recurrent_task_id,
        t.created_at,
        t.due_date,
        t.completed_at,

        (
            t.status = 'PENDING'
            AND t.due_date IS NOT NULL
            AND t.due_date < NOW()
        ) AS is_overdue,

        (
            t.recurrent_task_id IS NOT NULL
        ) AS is_recurrent

    FROM public.active_tasks t

    INNER JOIN public.task_weights w
        ON w.weight_id = t.weight_id

    WHERE t.user_id = auth.uid()

    ORDER BY
        CASE t.status
            WHEN 'PENDING' THEN 1
            WHEN 'COMPLETED' THEN 2
            WHEN 'FAILED' THEN 3
            ELSE 4
        END,
        t.due_date ASC NULLS LAST,
        t.created_at DESC;
$$;


ALTER FUNCTION api.tasks() OWNER TO postgres;

--
-- TOC entry 307 (class 1255 OID 16928)
-- Name: toggle_recurrent_task(integer, boolean); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.toggle_recurrent_task(p_recurrent_task_id integer, p_is_active boolean) RETURNS TABLE(recurrent_task_id integer, title character varying, description text, frequency character varying, interval_value integer, days_of_week smallint[], day_of_month smallint, month_of_year smallint, scheduled_time time without time zone, start_date date, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, is_active boolean, created_at timestamp without time zone, last_creation timestamp without time zone, frequency_label text, next_occurrence_date date, next_due_date timestamp without time zone, generated_tasks_count integer, last_generated_date date)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_recurrent_task public.recurrent_tasks%ROWTYPE;
BEGIN
    /*
     * ========================================================
     * Usuário autenticado
     * ========================================================
     */

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * ========================================================
     * Validação dos parâmetros
     * ========================================================
     */

    IF p_recurrent_task_id IS NULL
       OR p_recurrent_task_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da tarefa recorrente é inválido.';
    END IF;

    IF p_is_active IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O estado da tarefa recorrente é obrigatório.';
    END IF;

    /*
     * ========================================================
     * Busca e bloqueio
     * ========================================================
     *
     * O filtro por user_id impede a alteração de uma
     * recorrência pertencente a outro usuário.
     */

    SELECT rt.*
    INTO v_recurrent_task
    FROM public.recurrent_tasks AS rt
    WHERE rt.recurrent_task_id =
	        p_recurrent_task_id
	  AND rt.user_id =
	        v_user_id
	  AND COALESCE(
	        rt.is_archived,
	        FALSE
	      ) IS FALSE
	FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A tarefa recorrente não foi encontrada ou não pertence ao usuário autenticado.';
    END IF;

    /*
     * ========================================================
     * Atualização
     * ========================================================
     */

    UPDATE public.recurrent_tasks AS rt
    SET
        is_active = p_is_active
    WHERE rt.recurrent_task_id =
            v_recurrent_task.recurrent_task_id
      AND rt.user_id =
            v_user_id
    RETURNING rt.*
    INTO v_recurrent_task;

    /*
     * Retorna no mesmo formato das demais RPCs.
     */
    RETURN QUERY
    SELECT listed_task.*
    FROM api.recurrent_tasks() AS listed_task
    WHERE listed_task.recurrent_task_id =
        v_recurrent_task.recurrent_task_id;
END;
$$;


ALTER FUNCTION api.toggle_recurrent_task(p_recurrent_task_id integer, p_is_active boolean) OWNER TO postgres;

--
-- TOC entry 321 (class 1255 OID 17151)
-- Name: update_onboarding_progress(character varying, character varying, integer, integer, character varying, integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.update_onboarding_progress(p_tutorial_key character varying, p_action character varying, p_current_step integer DEFAULT NULL::integer, p_total_steps integer DEFAULT NULL::integer, p_last_route character varying DEFAULT NULL::character varying, p_tutorial_version integer DEFAULT 1) RETURNS TABLE(tutorial_key character varying, tutorial_version integer, status character varying, current_step integer, total_steps integer, last_route character varying, started_at timestamp without time zone, completed_at timestamp without time zone, skipped_at timestamp without time zone, updated_at timestamp without time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $_$
DECLARE
    v_user_id integer;

    v_tutorial_key character varying(50);
    v_action character varying(20);
    v_last_route character varying(50);

    v_total_steps integer;
    v_current_step integer;
    v_tutorial_version integer;
BEGIN
    /*
     * ========================================================
     * USUÁRIO AUTENTICADO
     * ========================================================
     */

    v_user_id :=
        auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';

    END IF;

    /*
     * ========================================================
     * PARÂMETROS
     * ========================================================
     */

    v_tutorial_key :=
        upper(
            btrim(
                COALESCE(
                    p_tutorial_key,
                    ''
                )
            )
        );

    IF v_tutorial_key = ''
       OR v_tutorial_key !~
            '^[A-Z0-9_]+$' THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A identificação do tutorial é inválida.';

    END IF;

    v_action :=
        upper(
            btrim(
                COALESCE(
                    p_action,
                    ''
                )
            )
        );

    IF v_action NOT IN (
        'START',
        'STEP',
        'COMPLETE',
        'SKIP'
    ) THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A ação informada para o tutorial é inválida.';

    END IF;

    v_tutorial_version :=
        COALESCE(
            p_tutorial_version,
            1
        );

    IF v_tutorial_version < 1 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A versão do tutorial é inválida.';

    END IF;

    /*
     * ========================================================
     * GARANTE A EXISTÊNCIA DO ESTADO
     * ========================================================
     */

    v_total_steps :=
        COALESCE(
            p_total_steps,
            10
        );

    IF v_total_steps < 1
       OR v_total_steps > 100 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A quantidade de etapas do tutorial é inválida.';

    END IF;

    INSERT INTO public.user_onboarding_progress (
        user_id,
        tutorial_key,
        tutorial_version,
        status,
        current_step,
        total_steps,
        last_route
    )
    VALUES (
        v_user_id,
        v_tutorial_key,
        v_tutorial_version,
        'NOT_STARTED',
        1,
        v_total_steps,
        'dashboard'
    )

    ON CONFLICT ON CONSTRAINT
        user_onboarding_progress_pkey

    DO NOTHING;

    /*
     * Bloqueia o estado durante a atualização.
     */
    SELECT
        progress.total_steps,
        progress.current_step,
        progress.last_route
    INTO
        v_total_steps,
        v_current_step,
        v_last_route
    FROM public.user_onboarding_progress
        AS progress
    WHERE progress.user_id =
            v_user_id
      AND progress.tutorial_key =
            v_tutorial_key
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'O estado do Guia Inicial não foi encontrado.';

    END IF;

    /*
     * Permite atualizar o total de etapas.
     */
    IF p_total_steps IS NOT NULL THEN

        v_total_steps :=
            p_total_steps;

    END IF;

    v_current_step :=
        COALESCE(
            p_current_step,
            v_current_step,
            1
        );

    v_last_route :=
        lower(
            btrim(
                COALESCE(
                    p_last_route,
                    v_last_route,
                    'dashboard'
                )
            )
        );

    IF v_last_route = '' THEN

        v_last_route :=
            'dashboard';

    END IF;

    IF v_current_step < 1
       OR v_current_step > v_total_steps THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A etapa informada está fora dos limites do tutorial.';

    END IF;

    /*
     * ========================================================
     * AÇÕES
     * ========================================================
     */

    IF v_action = 'START' THEN

        UPDATE public.user_onboarding_progress
            AS progress_update
        SET
            tutorial_version =
                v_tutorial_version,

            status =
                'IN_PROGRESS',

            current_step =
                v_current_step,

            total_steps =
                v_total_steps,

            last_route =
                v_last_route,

            started_at =
                COALESCE(
                    progress_update.started_at,
                    CURRENT_TIMESTAMP
                ),

            completed_at =
                NULL,

            skipped_at =
                NULL

        WHERE progress_update.user_id =
                v_user_id

          AND progress_update.tutorial_key =
                v_tutorial_key;

    ELSIF v_action = 'STEP' THEN

        UPDATE public.user_onboarding_progress
            AS progress_update
        SET
            tutorial_version =
                v_tutorial_version,

            status =
                'IN_PROGRESS',

            current_step =
                v_current_step,

            total_steps =
                v_total_steps,

            last_route =
                v_last_route,

            started_at =
                COALESCE(
                    progress_update.started_at,
                    CURRENT_TIMESTAMP
                ),

            completed_at =
                NULL,

            skipped_at =
                NULL

        WHERE progress_update.user_id =
                v_user_id

          AND progress_update.tutorial_key =
                v_tutorial_key;

    ELSIF v_action = 'COMPLETE' THEN

        UPDATE public.user_onboarding_progress
            AS progress_update
        SET
            tutorial_version =
                v_tutorial_version,

            status =
                'COMPLETED',

            current_step =
                v_total_steps,

            total_steps =
                v_total_steps,

            last_route =
                v_last_route,

            started_at =
                COALESCE(
                    progress_update.started_at,
                    CURRENT_TIMESTAMP
                ),

            completed_at =
                CURRENT_TIMESTAMP,

            skipped_at =
                NULL

        WHERE progress_update.user_id =
                v_user_id

          AND progress_update.tutorial_key =
                v_tutorial_key;

    ELSIF v_action = 'SKIP' THEN

        UPDATE public.user_onboarding_progress
            AS progress_update
        SET
            tutorial_version =
                v_tutorial_version,

            status =
                'SKIPPED',

            current_step =
                v_current_step,

            total_steps =
                v_total_steps,

            last_route =
                v_last_route,

            started_at =
                COALESCE(
                    progress_update.started_at,
                    CURRENT_TIMESTAMP
                ),

            completed_at =
                NULL,

            skipped_at =
                CURRENT_TIMESTAMP

        WHERE progress_update.user_id =
                v_user_id

          AND progress_update.tutorial_key =
                v_tutorial_key;

    END IF;

    /*
     * ========================================================
     * RETORNO
     * ========================================================
     */

    RETURN QUERY
    SELECT
        progress.tutorial_key,
        progress.tutorial_version,
        progress.status,
        progress.current_step,
        progress.total_steps,
        progress.last_route,
        progress.started_at,
        progress.completed_at,
        progress.skipped_at,
        progress.updated_at
    FROM public.user_onboarding_progress
        AS progress
    WHERE progress.user_id =
            v_user_id
      AND progress.tutorial_key =
            v_tutorial_key;
END;
$_$;


ALTER FUNCTION api.update_onboarding_progress(p_tutorial_key character varying, p_action character varying, p_current_step integer, p_total_steps integer, p_last_route character varying, p_tutorial_version integer) OWNER TO postgres;

--
-- TOC entry 306 (class 1255 OID 16924)
-- Name: update_recurrent_task(integer, character varying, text, character varying, integer, integer, smallint[], smallint, smallint, time without time zone, date); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.update_recurrent_task(p_recurrent_task_id integer, p_title character varying, p_description text, p_frequency character varying, p_weight_id integer, p_interval_value integer DEFAULT 1, p_days_of_week smallint[] DEFAULT NULL::smallint[], p_day_of_month smallint DEFAULT NULL::smallint, p_month_of_year smallint DEFAULT NULL::smallint, p_scheduled_time time without time zone DEFAULT '23:59:59'::time without time zone, p_start_date date DEFAULT CURRENT_DATE) RETURNS TABLE(recurrent_task_id integer, title character varying, description text, frequency character varying, interval_value integer, days_of_week smallint[], day_of_month smallint, month_of_year smallint, scheduled_time time without time zone, start_date date, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, is_active boolean, created_at timestamp without time zone, last_creation timestamp without time zone, frequency_label text, next_occurrence_date date, next_due_date timestamp without time zone, generated_tasks_count integer, last_generated_date date)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;

    v_title varchar;
    v_description text;
    v_frequency varchar;

    v_interval_value integer;
    v_days_of_week smallint[];
    v_day_of_month smallint;
    v_month_of_year smallint;
    v_scheduled_time time without time zone;
    v_start_date date;

    v_weight public.task_weights%ROWTYPE;
    v_recurrent_task public.recurrent_tasks%ROWTYPE;
BEGIN
    /*
     * ========================================================
     * Usuário autenticado
     * ========================================================
     */

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * ========================================================
     * Identificador
     * ========================================================
     */

    IF p_recurrent_task_id IS NULL
       OR p_recurrent_task_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da tarefa recorrente é inválido.';
    END IF;

    /*
     * Busca e bloqueia a recorrência.
     *
     * O filtro por user_id impede que o usuário edite
     * recorrências pertencentes a outra conta.
     */
    SELECT rt.*
	INTO v_recurrent_task
	FROM public.recurrent_tasks AS rt
	WHERE rt.recurrent_task_id =
	        p_recurrent_task_id
	  AND rt.user_id =
	        v_user_id
	  AND COALESCE(
	        rt.is_archived,
	        FALSE
	      ) IS FALSE
	FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A tarefa recorrente não foi encontrada ou não pertence ao usuário autenticado.';
    END IF;

    /*
     * ========================================================
     * Normalização
     * ========================================================
     */

    v_title :=
        btrim(
            COALESCE(p_title, '')
        );

    v_description :=
        NULLIF(
            btrim(
                COALESCE(p_description, '')
            ),
            ''
        );

    v_frequency :=
        upper(
            btrim(
                COALESCE(p_frequency, '')
            )
        );

    v_interval_value :=
        COALESCE(
            p_interval_value,
            1
        );

    v_days_of_week :=
        p_days_of_week;

    v_day_of_month :=
        p_day_of_month;

    v_month_of_year :=
        p_month_of_year;

    v_scheduled_time :=
        COALESCE(
            p_scheduled_time,
            '23:59:59'::time
        );

    v_start_date :=
        COALESCE(
            p_start_date,
            CURRENT_DATE
        );

    /*
     * ========================================================
     * Validação do título
     * ========================================================
     */

    IF v_title = '' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título da tarefa recorrente é obrigatório.';
    END IF;

    IF char_length(v_title) < 3
       OR char_length(v_title) > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título deve ter entre 3 e 100 caracteres.';
    END IF;

    /*
     * ========================================================
     * Validação da frequência
     * ========================================================
     */

    IF v_frequency NOT IN (
        'DAILY',
        'WEEKLY',
        'BIWEEKLY',
        'MONTHLY',
        'YEARLY'
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'A frequência informada é inválida.';
    END IF;

    /*
     * ========================================================
     * Validação do peso
     * ========================================================
     */

    SELECT tw.*
    INTO v_weight
    FROM public.task_weights AS tw
    WHERE tw.weight_id =
        p_weight_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O peso informado para a tarefa recorrente é inválido.';
    END IF;

    /*
     * ========================================================
     * Regras específicas por frequência
     * ========================================================
     */

    CASE v_frequency

        WHEN 'DAILY' THEN

            IF v_interval_value < 1
               OR v_interval_value > 365 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O intervalo diário deve estar entre 1 e 365 dias.';
            END IF;

            v_days_of_week := NULL;
            v_day_of_month := NULL;
            v_month_of_year := NULL;

        WHEN 'WEEKLY' THEN

            v_interval_value := 1;
            v_day_of_month := NULL;
            v_month_of_year := NULL;

            IF v_days_of_week IS NULL
               OR cardinality(v_days_of_week) = 0 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Selecione pelo menos um dia da semana.';
            END IF;

            IF NOT (
                v_days_of_week
                <@ ARRAY[
                    1, 2, 3, 4, 5, 6, 7
                ]::smallint[]
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana informados são inválidos.';
            END IF;

            IF game.has_duplicate_smallints(
                v_days_of_week
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana não podem se repetir.';
            END IF;

        WHEN 'BIWEEKLY' THEN

            v_interval_value := 1;
            v_day_of_month := NULL;
            v_month_of_year := NULL;

            IF v_days_of_week IS NULL
               OR cardinality(v_days_of_week) = 0 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Selecione pelo menos um dia da semana.';
            END IF;

            IF NOT (
                v_days_of_week
                <@ ARRAY[
                    1, 2, 3, 4, 5, 6, 7
                ]::smallint[]
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana informados são inválidos.';
            END IF;

            IF game.has_duplicate_smallints(
                v_days_of_week
            ) THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'Os dias da semana não podem se repetir.';
            END IF;

        WHEN 'MONTHLY' THEN

            v_interval_value := 1;
            v_days_of_week := NULL;
            v_month_of_year := NULL;

            IF v_day_of_month IS NULL
               OR v_day_of_month < 1
               OR v_day_of_month > 31 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O dia do mês deve estar entre 1 e 31.';
            END IF;

        WHEN 'YEARLY' THEN

            v_interval_value := 1;
            v_days_of_week := NULL;

            IF v_day_of_month IS NULL
               OR v_day_of_month < 1
               OR v_day_of_month > 31 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O dia do mês deve estar entre 1 e 31.';
            END IF;

            IF v_month_of_year IS NULL
               OR v_month_of_year < 1
               OR v_month_of_year > 12 THEN
                RAISE EXCEPTION USING
                    ERRCODE = '22023',
                    MESSAGE =
                        'O mês do ano deve estar entre 1 e 12.';
            END IF;

    END CASE;

    /*
     * ========================================================
     * Atualização
     * ========================================================
     *
     * Não alteramos:
     * - user_id;
     * - is_active;
     * - created_at;
     * - last_creation.
     *
     * O estado ativo será controlado pela RPC de pausa.
     */

    UPDATE public.recurrent_tasks AS rt
    SET
        title =
            v_title,

        description =
            v_description,

        frequency =
            v_frequency,

        weight_id =
            v_weight.weight_id,

        interval_value =
            v_interval_value,

        days_of_week =
            v_days_of_week,

        day_of_month =
            v_day_of_month,

        month_of_year =
            v_month_of_year,

        scheduled_time =
            v_scheduled_time,

        start_date =
            v_start_date

    WHERE rt.recurrent_task_id =
            v_recurrent_task.recurrent_task_id
      AND rt.user_id =
            v_user_id

    RETURNING rt.*
    INTO v_recurrent_task;

    /*
     * Retorna no mesmo formato da listagem.
     */
    RETURN QUERY
    SELECT listed_task.*
    FROM api.recurrent_tasks() AS listed_task
    WHERE listed_task.recurrent_task_id =
        v_recurrent_task.recurrent_task_id;
END;
$$;


ALTER FUNCTION api.update_recurrent_task(p_recurrent_task_id integer, p_title character varying, p_description text, p_frequency character varying, p_weight_id integer, p_interval_value integer, p_days_of_week smallint[], p_day_of_month smallint, p_month_of_year smallint, p_scheduled_time time without time zone, p_start_date date) OWNER TO postgres;

--
-- TOC entry 278 (class 1255 OID 16887)
-- Name: update_reward(integer, character varying, text, integer, character varying, character varying, integer); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.update_reward(p_reward_id integer, p_title character varying, p_description text, p_points_cost integer, p_category character varying DEFAULT NULL::character varying, p_reward_type character varying DEFAULT NULL::character varying, p_minimum_level integer DEFAULT 1) RETURNS TABLE(reward_id integer, title character varying, description text, points_cost integer, category character varying, reward_type character varying, minimum_level integer, is_active boolean, created_at timestamp without time zone, is_custom boolean, is_owner boolean, can_edit boolean, can_delete boolean, can_hide boolean, user_points integer, user_level integer, has_enough_points boolean, meets_level_requirement boolean, can_redeem boolean, redemption_count integer, last_redeemed_at timestamp without time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_user_points integer;
    v_user_level integer;

    v_title varchar;
    v_description text;
    v_category varchar;
    v_reward_type varchar;
    v_minimum_level integer;

    v_reward public.rewards%ROWTYPE;
    v_redemption_count integer;
    v_last_redeemed_at timestamp without time zone;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE = 'Não foi possível identificar o usuário autenticado.';
    END IF;

    IF p_reward_id IS NULL OR p_reward_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O identificador da recompensa é inválido.';
    END IF;

    SELECT r.*
    INTO v_reward
    FROM public.rewards AS r
    WHERE r.reward_id = p_reward_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'A recompensa não foi encontrada.';
    END IF;

    IF COALESCE(v_reward.created_by_user, FALSE) IS FALSE
       OR v_reward.user_id IS DISTINCT FROM v_user_id THEN
        RAISE EXCEPTION USING
            ERRCODE = '42501',
            MESSAGE = 'Somente recompensas personalizadas do próprio usuário podem ser editadas.';
    END IF;

    v_title := btrim(COALESCE(p_title, ''));

    v_description :=
        NULLIF(
            btrim(COALESCE(p_description, '')),
            ''
        );

    v_category :=
        NULLIF(
            upper(btrim(COALESCE(p_category, ''))),
            ''
        );

    v_reward_type :=
        NULLIF(
            upper(btrim(COALESCE(p_reward_type, ''))),
            ''
        );

    v_minimum_level :=
        COALESCE(p_minimum_level, 1);

    IF v_title = '' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da recompensa é obrigatório.';
    END IF;

    IF char_length(v_title) < 3 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da recompensa deve ter pelo menos 3 caracteres.';
    END IF;

    IF char_length(v_title) > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O título da recompensa deve ter no máximo 100 caracteres.';
    END IF;

    IF p_points_cost IS NULL OR p_points_cost <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O custo da recompensa deve ser maior que zero.';
    END IF;

    IF p_points_cost > 100000000 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O custo informado para a recompensa é muito alto.';
    END IF;

    IF v_minimum_level < 1 OR v_minimum_level > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O nível mínimo deve estar entre 1 e 100.';
    END IF;

    UPDATE public.rewards AS r
    SET
        title = v_title,
        description = v_description,
        points_cost = p_points_cost,
        category = v_category,
        reward_type = v_reward_type,
        minimum_level = v_minimum_level
    WHERE r.reward_id = v_reward.reward_id
    RETURNING r.*
    INTO v_reward;

    SELECT
        COALESCE(u.total_points, 0),
        COALESCE(u.current_level, 1)
    INTO
        v_user_points,
        v_user_level
    FROM public.users AS u
    WHERE u.user_id = v_user_id;

    SELECT
        COUNT(*)::integer,
        MAX(ur.purchased_at)
    INTO
        v_redemption_count,
        v_last_redeemed_at
    FROM public.user_rewards AS ur
    WHERE ur.user_id = v_user_id
      AND ur.reward_id = v_reward.reward_id;

    RETURN QUERY
    SELECT
        v_reward.reward_id,
        v_reward.title,
        v_reward.description,
        v_reward.points_cost,
        v_reward.category,
        v_reward.reward_type,
        COALESCE(v_reward.minimum_level, 1),
        COALESCE(v_reward.is_active, TRUE),
        v_reward.created_at,

        TRUE,
        TRUE,
        TRUE,
        TRUE,
        FALSE,

        v_user_points,
        v_user_level,

        v_user_points >= v_reward.points_cost,

        v_user_level >=
            COALESCE(v_reward.minimum_level, 1),

        COALESCE(v_reward.is_active, TRUE)
        AND v_user_points >= v_reward.points_cost
        AND v_user_level >=
            COALESCE(v_reward.minimum_level, 1),

        COALESCE(v_redemption_count, 0),
        v_last_redeemed_at;
END;
$$;


ALTER FUNCTION api.update_reward(p_reward_id integer, p_title character varying, p_description text, p_points_cost integer, p_category character varying, p_reward_type character varying, p_minimum_level integer) OWNER TO postgres;

--
-- TOC entry 311 (class 1255 OID 16946)
-- Name: update_task(integer, character varying, text, integer, timestamp without time zone); Type: FUNCTION; Schema: api; Owner: postgres
--

CREATE FUNCTION api.update_task(p_task_id integer, p_title character varying, p_description text, p_weight_id integer, p_due_date timestamp without time zone) RETURNS TABLE(task_id integer, title character varying, description text, status character varying, weight_id integer, weight_name character varying, xp_reward integer, points_reward integer, penalty_value integer, recurrent_task_id integer, created_at timestamp without time zone, due_date timestamp without time zone, completed_at timestamp without time zone, is_overdue boolean, is_recurrent boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'pg_temp'
    AS $$
DECLARE
    v_user_id integer;
    v_title varchar;
    v_description text;

    v_task public.active_tasks%ROWTYPE;
    v_weight public.task_weights%ROWTYPE;
BEGIN
    /*
     * Usuário autenticado.
     */
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '28000',
            MESSAGE =
                'Não foi possível identificar o usuário autenticado.';
    END IF;

    /*
     * Identificador.
     */
    IF p_task_id IS NULL
       OR p_task_id <= 0 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da tarefa é inválido.';
    END IF;

    /*
     * Busca e bloqueia a tarefa do próprio usuário.
     */
    SELECT at.*
    INTO v_task
    FROM public.active_tasks AS at
    WHERE at.task_id = p_task_id
      AND at.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A tarefa não foi encontrada ou não pertence ao usuário autenticado.';
    END IF;

    /*
     * Esta RPC edita somente tarefas avulsas.
     */
    IF v_task.recurrent_task_id IS NOT NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Tarefas geradas por uma recorrência não podem ser editadas individualmente.';
    END IF;

    /*
     * Tarefas encerradas não podem ser modificadas.
     */
    IF v_task.status IS DISTINCT FROM 'PENDING' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'Somente tarefas pendentes podem ser editadas.';
    END IF;

    /*
     * Normalização.
     */
    v_title :=
        btrim(
            COALESCE(p_title, '')
        );

    v_description :=
        NULLIF(
            btrim(
                COALESCE(p_description, '')
            ),
            ''
        );

    /*
     * Validação do título.
     */
    IF v_title = '' THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título da tarefa é obrigatório.';
    END IF;

    IF char_length(v_title) < 3 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título da tarefa deve ter pelo menos 3 caracteres.';
    END IF;

    IF char_length(v_title) > 100 THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O título da tarefa deve ter no máximo 100 caracteres.';
    END IF;

    /*
     * Prazo obrigatório, podendo estar no passado.
     */
    IF p_due_date IS NULL THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O prazo da tarefa é obrigatório.';
    END IF;

    /*
     * Dificuldade válida.
     */
    SELECT tw.*
    INTO v_weight
    FROM public.task_weights AS tw
    WHERE tw.weight_id = p_weight_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O peso informado para a tarefa é inválido.';
    END IF;

    /*
     * Atualização.
     */
    UPDATE public.active_tasks AS at
    SET
        title =
            v_title,

        description =
            v_description,

        weight_id =
            v_weight.weight_id,

        due_date =
            p_due_date

    WHERE at.task_id = v_task.task_id
      AND at.user_id = v_user_id

    RETURNING at.*
    INTO v_task;

    /*
     * Retorno no mesmo formato de api.tasks()
     * e api.create_task().
     */
    RETURN QUERY
    SELECT
        v_task.task_id,
        v_task.title,
        v_task.description,
        v_task.status,
        v_task.weight_id,
        v_weight.weight_name,
        v_weight.xp_value,
        v_weight.points_value,
        v_weight.penalty_value,
        v_task.recurrent_task_id,
        v_task.created_at,
        v_task.due_date,
        v_task.completed_at,

        (
            v_task.status = 'PENDING'
            AND v_task.due_date < NOW()
        ) AS is_overdue,

        FALSE AS is_recurrent;
END;
$$;


ALTER FUNCTION api.update_task(p_task_id integer, p_title character varying, p_description text, p_weight_id integer, p_due_date timestamp without time zone) OWNER TO postgres;

--
-- TOC entry 277 (class 1255 OID 16815)
-- Name: uid(); Type: FUNCTION; Schema: auth; Owner: postgres
--

CREATE FUNCTION auth.uid() RETURNS integer
    LANGUAGE sql STABLE
    AS $$
SELECT
(
    current_setting('request.jwt.claims', true)::json->>'sub'
)::integer;
$$;


ALTER FUNCTION auth.uid() OWNER TO postgres;

--
-- TOC entry 295 (class 1255 OID 16841)
-- Name: check_achievements(integer, character varying, jsonb); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.check_achievements(p_user_id integer, p_event_type character varying, p_context jsonb DEFAULT '{}'::jsonb) RETURNS TABLE(achievement_id integer, title character varying, description text, category character varying, requirement_type character varying, requirement_value integer, rarity character varying, icon character varying, unlock_message text, xp_reward integer, points_reward integer, achieved_at timestamp without time zone, claimed boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_completed_tasks integer := 0;
    v_current_level integer := 1;
    v_current_xp integer := 0;
    v_total_points_earned integer := 0;
    v_current_streak integer := 0;
    v_event_type varchar;
BEGIN
    /*
     * ========================================================
     * VALIDAÇÃO DO USUÁRIO
     * ========================================================
     */

    IF p_user_id IS NULL
       OR p_user_id <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O identificador do usuário é inválido.';

    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.users AS u
        WHERE u.user_id = p_user_id
    ) THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE = 'O usuário informado não foi encontrado.';

    END IF;

    /*
     * ========================================================
     * VALIDAÇÃO DO EVENTO
     * ========================================================
     */

    v_event_type :=
        upper(
            btrim(
                COALESCE(
                    p_event_type,
                    ''
                )
            )
        );

    IF v_event_type = '' THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O tipo de evento é obrigatório.';

    END IF;

    IF v_event_type NOT IN (
        'TASK_COMPLETED',
        'MANUAL_CHECK'
    ) THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE = 'O tipo de evento informado ainda não é suportado.';

    END IF;

    /*
     * ========================================================
     * PROGRESSO ATUAL DO USUÁRIO
     * ========================================================
     */

    SELECT
        COALESCE(u.current_level, 1),
        COALESCE(u.current_xp, 0)
    INTO
        v_current_level,
        v_current_xp
    FROM public.users AS u
    WHERE u.user_id = p_user_id;

    /*
     * ========================================================
     * TOTAL DE TAREFAS CONCLUÍDAS
     * ========================================================
     */

    SELECT
        COUNT(*)::integer
    INTO
        v_completed_tasks
    FROM public.active_tasks AS t
    WHERE t.user_id = p_user_id
      AND t.status = 'COMPLETED';

    /*
     * ========================================================
     * TOTAL HISTÓRICO DE PONTOS RECEBIDOS
     * ========================================================
     */

    SELECT
        COALESCE(
            SUM(ph.points_amount) FILTER (
                WHERE ph.transaction_type = 'EARNED'
            ),
            0
        )::integer
    INTO
        v_total_points_earned
    FROM public.points_history AS ph
    WHERE ph.user_id = p_user_id;

    /*
	 * ========================================================
	 * STREAK ATUAL
	 * ========================================================
	 *
	 * Sincroniza dias perdidos, dias protegidos e consumo
	 * automático de escudos antes de verificar conquistas.
	 */
	
	v_current_streak :=
	    game.refresh_user_streak(
	        p_user_id,
	        CURRENT_DATE
	    );

    /*
     * ========================================================
     * IDENTIFICAÇÃO E DESBLOQUEIO DAS CONQUISTAS
     * ========================================================
     */

    RETURN QUERY

    WITH eligible_achievements AS (
        SELECT
            a.achievement_id
        FROM public.achievements AS a
        WHERE a.is_active IS TRUE

          AND a.requirement_type IN (
              'TASK_COMPLETED',
              'LEVEL_REACHED',
              'XP_TOTAL',
              'POINTS_EARNED',
              'STREAK_DAYS'
          )

          AND NOT EXISTS (
              SELECT 1
              FROM public.user_achievements AS existing_ua
              WHERE existing_ua.user_id = p_user_id
                AND existing_ua.achievement_id = a.achievement_id
          )

          AND (
              (
                  a.requirement_type = 'TASK_COMPLETED'
                  AND v_completed_tasks >= a.requirement_value
              )

              OR

              (
                  a.requirement_type = 'LEVEL_REACHED'
                  AND v_current_level >= a.requirement_value
              )

              OR

              (
                  a.requirement_type = 'XP_TOTAL'
                  AND v_current_xp >= a.requirement_value
              )

              OR

              (
                  a.requirement_type = 'POINTS_EARNED'
                  AND v_total_points_earned >= a.requirement_value
              )

              OR

              (
                  a.requirement_type = 'STREAK_DAYS'
                  AND v_current_streak >= a.requirement_value
              )
          )
    ),

    inserted_achievements AS (
        INSERT INTO public.user_achievements AS new_ua (
            user_id,
            achievement_id,
            achieved_at,
            notification_seen,
            claimed,
            claimed_at
        )
        SELECT
            p_user_id,
            eligible.achievement_id,
            CURRENT_TIMESTAMP,
            FALSE,
            FALSE,
            NULL
        FROM eligible_achievements AS eligible

        ON CONFLICT ON CONSTRAINT user_achievements_unique
        DO NOTHING

        RETURNING
            new_ua.user_id,
            new_ua.achievement_id,
            new_ua.achieved_at,
            new_ua.claimed
    )

    SELECT
        achievement.achievement_id,
        achievement.title,
        achievement.description,
        achievement.category,
        achievement.requirement_type,
        achievement.requirement_value,
        achievement.rarity,
        achievement.icon,
        achievement.unlock_message,
        achievement.xp_reward,
        achievement.points_reward,
        inserted.achieved_at,
        inserted.claimed
    FROM inserted_achievements AS inserted

    INNER JOIN public.achievements AS achievement
        ON achievement.achievement_id =
           inserted.achievement_id

    ORDER BY
        CASE achievement.rarity
            WHEN 'LEGENDARY' THEN 1
            WHEN 'EPIC' THEN 2
            WHEN 'RARE' THEN 3
            WHEN 'UNCOMMON' THEN 4
            WHEN 'COMMON' THEN 5
            ELSE 6
        END,

        achievement.achievement_id;

END;
$$;


ALTER FUNCTION game.check_achievements(p_user_id integer, p_event_type character varying, p_context jsonb) OWNER TO postgres;

--
-- TOC entry 313 (class 1255 OID 17002)
-- Name: expire_broken_streaks(date); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.expire_broken_streaks(p_reference_date date DEFAULT CURRENT_DATE) RETURNS TABLE(expired_users_count integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_reference_date date;
    v_expired_users_count integer;
BEGIN
    v_reference_date :=
        COALESCE(
            p_reference_date,
            CURRENT_DATE
        );

    UPDATE public.user_streaks AS us
    SET
        current_streak = 0,
        updated_at = CURRENT_TIMESTAMP
    WHERE us.current_streak > 0
      AND (
          us.last_qualified_date IS NULL
          OR us.last_qualified_date <
                v_reference_date - 1
      );

    GET DIAGNOSTICS
        v_expired_users_count =
            ROW_COUNT;

    RETURN QUERY
    SELECT
        v_expired_users_count;
END;
$$;


ALTER FUNCTION game.expire_broken_streaks(p_reference_date date) OWNER TO postgres;

--
-- TOC entry 309 (class 1255 OID 16931)
-- Name: generate_recurrent_tasks(date); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.generate_recurrent_tasks(p_generation_date date DEFAULT CURRENT_DATE) RETURNS TABLE(task_id integer, recurrent_task_id integer, user_id integer, title character varying, frequency character varying, recurrence_date date, due_date timestamp without time zone, weight_id integer, created_at timestamp without time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
#variable_conflict use_column

DECLARE
    v_generation_date date;
BEGIN
    /*
     * Data que será processada pelo motor.
     */
    v_generation_date :=
        COALESCE(
            p_generation_date,
            CURRENT_DATE
        );

    /*
     * Impede duas execuções simultâneas
     * para a mesma data.
     */
    PERFORM pg_advisory_xact_lock(
        hashtext(
            'game.generate_recurrent_tasks'
        ),
        (
            v_generation_date
            - DATE '2000-01-01'
        )::integer
    );

    RETURN QUERY

    WITH eligible_recurrent_tasks AS (
        SELECT
            rt.recurrent_task_id,
            rt.user_id,
            rt.title,
            rt.description,
            rt.frequency,
            rt.weight_id,
            rt.scheduled_time,
            rt.start_date

        FROM public.recurrent_tasks AS rt

        WHERE COALESCE(
		    rt.is_active,
		    TRUE
		) IS TRUE
		
		  AND COALESCE(
		      rt.is_archived,
		      FALSE
		  ) IS FALSE
		
		  AND rt.start_date <=
		      v_generation_date

          AND (
              /*
               * DAILY
               */
              (
                  rt.frequency = 'DAILY'

                  AND (
                      v_generation_date
                      - rt.start_date
                  ) % rt.interval_value = 0
              )

              OR

              /*
               * WEEKLY
               */
              (
                  rt.frequency = 'WEEKLY'

                  AND EXTRACT(
                      ISODOW
                      FROM v_generation_date
                  )::smallint = ANY(
                      rt.days_of_week
                  )
              )

              OR

              /*
               * BIWEEKLY
               */
              (
                  rt.frequency = 'BIWEEKLY'

                  AND EXTRACT(
                      ISODOW
                      FROM v_generation_date
                  )::smallint = ANY(
                      rt.days_of_week
                  )

                  AND (
                      (
                          (
                              v_generation_date
                              - rt.start_date
                          ) / 7
                      ) % 2
                  ) = 0
              )

              OR

              /*
               * MONTHLY
               *
               * Se o dia configurado não existir no mês,
               * utiliza o último dia do mês.
               */
              (
                  rt.frequency = 'MONTHLY'

                  AND EXTRACT(
                      DAY
                      FROM v_generation_date
                  )::smallint = LEAST(
                      rt.day_of_month,

                      EXTRACT(
                          DAY
                          FROM (
                              date_trunc(
                                  'month',
                                  v_generation_date
                              )
                              + INTERVAL '1 month'
                              - INTERVAL '1 day'
                          )
                      )::smallint
                  )
              )

              OR

              /*
               * YEARLY
               */
              (
                  rt.frequency = 'YEARLY'

                  AND EXTRACT(
                      MONTH
                      FROM v_generation_date
                  )::smallint =
                      rt.month_of_year

                  AND EXTRACT(
                      DAY
                      FROM v_generation_date
                  )::smallint = LEAST(
                      rt.day_of_month,

                      EXTRACT(
                          DAY
                          FROM (
                              date_trunc(
                                  'month',
                                  v_generation_date
                              )
                              + INTERVAL '1 month'
                              - INTERVAL '1 day'
                          )
                      )::smallint
                  )
              )
          )
    ),

    inserted_tasks AS (
        INSERT INTO public.active_tasks AS new_task (
            user_id,
            title,
            description,
            status,
            weight_id,
            recurrent_task_id,
            recurrence_date,
            created_at,
            due_date,
            completed_at
        )

        SELECT
            eligible.user_id,
            eligible.title,
            eligible.description,
            'PENDING',
            eligible.weight_id,
            eligible.recurrent_task_id,
            v_generation_date,
            CURRENT_TIMESTAMP,
            (
                v_generation_date
                + eligible.scheduled_time
            )::timestamp without time zone,
            NULL::timestamp without time zone

        FROM eligible_recurrent_tasks AS eligible

        /*
         * O índice único:
         *
         * uq_active_tasks_recurrent_occurrence
         *
         * impede que uma recorrência gere duas tarefas
         * para a mesma recurrence_date.
         *
         * Sem especificar as colunas aqui, evitamos a
         * ambiguidade causada pelas variáveis de saída.
         */
        ON CONFLICT DO NOTHING

        RETURNING
            new_task.task_id,
            new_task.recurrent_task_id,
            new_task.user_id,
            new_task.title,
            new_task.recurrence_date,
            new_task.due_date,
            new_task.weight_id,
            new_task.created_at
    ),

    updated_recurrences AS (
        UPDATE public.recurrent_tasks AS rt

        SET
            last_creation =
                CURRENT_TIMESTAMP

        FROM inserted_tasks AS inserted

        WHERE rt.recurrent_task_id =
            inserted.recurrent_task_id

        RETURNING
            rt.recurrent_task_id
    )

    SELECT
        inserted.task_id,
        inserted.recurrent_task_id,
        inserted.user_id,
        inserted.title,
        rt.frequency,
        inserted.recurrence_date,
        inserted.due_date,
        inserted.weight_id,
        inserted.created_at

    FROM inserted_tasks AS inserted

    INNER JOIN public.recurrent_tasks AS rt
        ON rt.recurrent_task_id =
            inserted.recurrent_task_id

    LEFT JOIN updated_recurrences AS updated
        ON updated.recurrent_task_id =
            inserted.recurrent_task_id

    ORDER BY
        inserted.user_id,
        inserted.due_date,
        inserted.task_id;
END;
$$;


ALTER FUNCTION game.generate_recurrent_tasks(p_generation_date date) OWNER TO postgres;

--
-- TOC entry 314 (class 1255 OID 17023)
-- Name: get_streak_bonus(integer); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.get_streak_bonus(p_streak_days integer) RETURNS TABLE(streak_bonus_rule_id integer, minimum_streak_days integer, title character varying, description text, xp_bonus_percent numeric, points_bonus_percent numeric)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
    SELECT
        rules.streak_bonus_rule_id,
        rules.minimum_streak_days,
        rules.title,
        rules.description,
        rules.xp_bonus_percent,
        rules.points_bonus_percent
    FROM public.streak_bonus_rules AS rules
    WHERE rules.is_active = true
      AND rules.minimum_streak_days <=
          GREATEST(
              COALESCE(p_streak_days, 0),
              0
          )
    ORDER BY
        rules.minimum_streak_days DESC
    LIMIT 1;
$$;


ALTER FUNCTION game.get_streak_bonus(p_streak_days integer) OWNER TO postgres;

--
-- TOC entry 3905 (class 0 OID 0)
-- Dependencies: 314
-- Name: FUNCTION get_streak_bonus(p_streak_days integer); Type: COMMENT; Schema: game; Owner: postgres
--

COMMENT ON FUNCTION game.get_streak_bonus(p_streak_days integer) IS 'Retorna a maior faixa ativa atingida pelo streak informado. A função apenas consulta a configuração e não concede recompensas.';


--
-- TOC entry 317 (class 1255 OID 17101)
-- Name: grant_streak_shields(integer, integer, character varying, bigint, text); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.grant_streak_shields(p_user_id integer, p_quantity integer, p_source_type character varying, p_source_id bigint DEFAULT NULL::bigint, p_description text DEFAULT NULL::text) RETURNS TABLE(requested_quantity integer, granted_quantity integer, discarded_quantity integer, available_shields integer)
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
            3 - v_current_balance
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


ALTER FUNCTION game.grant_streak_shields(p_user_id integer, p_quantity integer, p_source_type character varying, p_source_id bigint, p_description text) OWNER TO postgres;

--
-- TOC entry 303 (class 1255 OID 16907)
-- Name: has_duplicate_smallints(smallint[]); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.has_duplicate_smallints(p_values smallint[]) RETURNS boolean
    LANGUAGE sql IMMUTABLE STRICT
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
    SELECT cardinality(p_values)
        <> (
            SELECT COUNT(DISTINCT value)
            FROM unnest(p_values) AS values_list(value)
        );
$$;


ALTER FUNCTION game.has_duplicate_smallints(p_values smallint[]) OWNER TO postgres;

--
-- TOC entry 316 (class 1255 OID 16999)
-- Name: refresh_user_streak(integer, date); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.refresh_user_streak(p_user_id integer, p_reference_date date DEFAULT CURRENT_DATE) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_reference_date date;

    v_stored_current_streak integer := 0;
    v_longest_streak integer := 0;
    v_streak_reset_date date;

    v_last_qualified_date date;
    v_anchor_date date;
    v_missing_date date;

    v_available_shields integer := 0;
    v_balance_after integer := 0;

    v_shield_transaction_id bigint;

    v_has_unprotected_gap boolean := FALSE;
    v_calculated_streak integer := 0;
BEGIN
    /*
     * ========================================================
     * VALIDAÇÃO
     * ========================================================
     */

    IF p_user_id IS NULL
       OR p_user_id <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador do usuário é inválido.';

    END IF;

    v_reference_date :=
        COALESCE(
            p_reference_date,
            CURRENT_DATE
        );

    /*
     * ========================================================
     * ESTADOS CONSOLIDADOS
     * ========================================================
     */

    INSERT INTO public.user_streaks (
        user_id
    )
    VALUES (
        p_user_id
    )
    ON CONFLICT ON CONSTRAINT
        user_streaks_pkey
    DO NOTHING;

    INSERT INTO public.user_streak_shields (
        user_id
    )
    VALUES (
        p_user_id
    )
    ON CONFLICT ON CONSTRAINT
        user_streak_shields_pkey
    DO NOTHING;

    /*
     * A ordem dos bloqueios deve ser mantida nas demais
     * funções que alterarem streak e escudos.
     */

    SELECT
        us.current_streak,
        us.longest_streak,
        us.streak_reset_date
    INTO
        v_stored_current_streak,
        v_longest_streak,
        v_streak_reset_date
    FROM public.user_streaks AS us
    WHERE us.user_id = p_user_id
    FOR UPDATE;

    SELECT
        uss.available_shields
    INTO
        v_available_shields
    FROM public.user_streak_shields AS uss
    WHERE uss.user_id = p_user_id
    FOR UPDATE;

    v_stored_current_streak :=
        COALESCE(
            v_stored_current_streak,
            0
        );

    v_longest_streak :=
        COALESCE(
            v_longest_streak,
            0
        );

    v_available_shields :=
        COALESCE(
            v_available_shields,
            0
        );

    /*
     * ========================================================
     * ÚLTIMO DIA QUALIFICADO APÓS O CORTE
     * ========================================================
     *
     * Atividades anteriores ou iguais a streak_reset_date
     * pertencem a sequências encerradas.
     */

    SELECT
        MAX(usd.activity_date)
    INTO
        v_last_qualified_date
    FROM public.user_streak_days AS usd
    WHERE usd.user_id = p_user_id
      AND usd.activity_date <= v_reference_date
      AND (
            v_streak_reset_date IS NULL
            OR usd.activity_date > v_streak_reset_date
      );

    /*
     * Não há atividade pertencente à sequência atual.
     *
     * Isso também impede que escudos adquiridos depois sejam
     * usados para cobrir uma ausência anterior ao corte.
     */

    IF v_last_qualified_date IS NULL THEN

        UPDATE public.user_streaks AS us
        SET
            current_streak = 0,
            last_qualified_date = (
                SELECT MAX(usd.activity_date)
                FROM public.user_streak_days AS usd
                WHERE usd.user_id = p_user_id
                  AND usd.activity_date <= v_reference_date
            ),
            updated_at = CURRENT_TIMESTAMP
        WHERE us.user_id = p_user_id;

        RETURN 0;

    END IF;

    /*
     * Caso o estado já esteja zerado e a atividade encontrada
     * não represente uma sequência iniciada após o corte,
     * não existe streak a proteger.
     *
     * Normalmente este caso já é tratado pela busca anterior,
     * mas a verificação deixa a regra explícita.
     */

    IF v_stored_current_streak = 0
       AND v_streak_reset_date IS NOT NULL
       AND v_last_qualified_date <= v_streak_reset_date THEN

        RETURN 0;

    END IF;

    /*
     * ========================================================
     * PROTEÇÃO AUTOMÁTICA
     * ========================================================
     *
     * O dia de referência ainda pode ser qualificado.
     * Por isso, somente os dias até a véspera são tratados
     * como faltantes.
     */

    FOR v_missing_date IN

        SELECT
            generated_date::date

        FROM generate_series(
            v_last_qualified_date + 1,
            v_reference_date - 1,
            INTERVAL '1 day'
        ) AS generated(generated_date)

        WHERE (
            v_streak_reset_date IS NULL
            OR generated_date::date > v_streak_reset_date
        )

        AND NOT EXISTS (
            SELECT 1
            FROM public.user_streak_days AS usd
            WHERE usd.user_id = p_user_id
              AND usd.activity_date =
                    generated_date::date
        )

        AND NOT EXISTS (
            SELECT 1
            FROM public.user_streak_protected_days AS uspd
            WHERE uspd.user_id = p_user_id
              AND uspd.protected_date =
                    generated_date::date
        )

        ORDER BY
            generated_date

    LOOP

        /*
         * O uso é obrigatório enquanto houver saldo.
         */

        IF v_available_shields > 0 THEN

            UPDATE public.user_streak_shields AS uss
            SET
                available_shields =
                    uss.available_shields - 1,

                total_used =
                    uss.total_used + 1,

                updated_at =
                    CURRENT_TIMESTAMP

            WHERE uss.user_id = p_user_id

            RETURNING
                uss.available_shields

            INTO
                v_balance_after;

            v_available_shields :=
                v_balance_after;

            INSERT INTO public.streak_shield_transactions (
                user_id,
                transaction_type,
                quantity,
                balance_after,
                source_type,
                description,
                reference_date
            )
            VALUES (
                p_user_id,
                'CONSUMED',
                1,
                v_balance_after,
                'SYSTEM',
                'Escudo utilizado automaticamente para proteger um dia sem atividade.',
                v_missing_date
            )
            RETURNING
                shield_transaction_id
            INTO
                v_shield_transaction_id;

            INSERT INTO public.user_streak_protected_days (
                user_id,
                protected_date,
                shield_transaction_id,
                previous_qualified_date
            )
            VALUES (
                p_user_id,
                v_missing_date,
                v_shield_transaction_id,
                v_last_qualified_date
            );

        ELSE

            v_has_unprotected_gap :=
                TRUE;

        END IF;

    END LOOP;

    /*
     * ========================================================
     * VERIFICAÇÃO DE LACUNAS RESTANTES
     * ========================================================
     */

    SELECT EXISTS (
        SELECT 1

        FROM generate_series(
            v_last_qualified_date + 1,
            v_reference_date - 1,
            INTERVAL '1 day'
        ) AS generated(generated_date)

        WHERE (
            v_streak_reset_date IS NULL
            OR generated_date::date > v_streak_reset_date
        )

        AND NOT EXISTS (
            SELECT 1
            FROM public.user_streak_days AS usd
            WHERE usd.user_id = p_user_id
              AND usd.activity_date =
                    generated_date::date
        )

        AND NOT EXISTS (
            SELECT 1
            FROM public.user_streak_protected_days AS uspd
            WHERE uspd.user_id = p_user_id
              AND uspd.protected_date =
                    generated_date::date
        )
    )
    INTO
        v_has_unprotected_gap;

    /*
     * ========================================================
     * QUEBRA DEFINITIVA DA SEQUÊNCIA
     * ========================================================
     *
     * O corte avança até a véspera da data de referência.
     *
     * Isso encerra definitivamente:
     * - atividades antigas;
     * - dias que foram protegidos antes da quebra;
     * - lacunas que ficaram sem escudo.
     */

    IF v_has_unprotected_gap THEN

        UPDATE public.user_streaks AS us
        SET
            current_streak = 0,

            last_qualified_date =
                v_last_qualified_date,

            streak_reset_date =
                GREATEST(
                    COALESCE(
                        us.streak_reset_date,
                        DATE '-infinity'
                    ),
                    v_reference_date - 1
                ),

            updated_at =
                CURRENT_TIMESTAMP

        WHERE us.user_id =
            p_user_id;

        RETURN 0;

    END IF;

    /*
     * ========================================================
     * DATA DE ANCORAGEM
     * ========================================================
     */

    SELECT
        MAX(covered.activity_date)
    INTO
        v_anchor_date
    FROM (
        SELECT
            usd.activity_date

        FROM public.user_streak_days AS usd

        WHERE usd.user_id = p_user_id
          AND usd.activity_date <= v_reference_date
          AND (
                v_streak_reset_date IS NULL
                OR usd.activity_date > v_streak_reset_date
          )

        UNION ALL

        SELECT
            uspd.protected_date

        FROM public.user_streak_protected_days AS uspd

        WHERE uspd.user_id = p_user_id
          AND uspd.protected_date < v_reference_date
          AND (
                v_streak_reset_date IS NULL
                OR uspd.protected_date > v_streak_reset_date
          )
    ) AS covered;

    /*
     * ========================================================
     * RECÁLCULO DA SEQUÊNCIA
     * ========================================================
     *
     * Dias protegidos permitem atravessar a sequência, mas
     * somente os dias qualificados aumentam o contador.
     */

    WITH RECURSIVE consecutive_days AS (

        SELECT
            v_anchor_date AS covered_date

        WHERE v_anchor_date IS NOT NULL
          AND (
                v_streak_reset_date IS NULL
                OR v_anchor_date > v_streak_reset_date
          )

        UNION ALL

        SELECT
            consecutive.covered_date - 1

        FROM consecutive_days AS consecutive

        WHERE (
            v_streak_reset_date IS NULL
            OR consecutive.covered_date - 1 >
                v_streak_reset_date
        )

        AND (
            EXISTS (
                SELECT 1
                FROM public.user_streak_days AS usd
                WHERE usd.user_id = p_user_id
                  AND usd.activity_date =
                        consecutive.covered_date - 1
            )

            OR

            EXISTS (
                SELECT 1
                FROM public.user_streak_protected_days AS uspd
                WHERE uspd.user_id = p_user_id
                  AND uspd.protected_date =
                        consecutive.covered_date - 1
            )
        )
    )

    SELECT
        COUNT(*) FILTER (
            WHERE EXISTS (
                SELECT 1
                FROM public.user_streak_days AS usd
                WHERE usd.user_id = p_user_id
                  AND usd.activity_date =
                        consecutive_days.covered_date
            )
        )::integer

    INTO
        v_calculated_streak

    FROM consecutive_days;

    v_calculated_streak :=
        COALESCE(
            v_calculated_streak,
            0
        );

    /*
     * ========================================================
     * ATUALIZAÇÃO DO CONSOLIDADO
     * ========================================================
     */

    UPDATE public.user_streaks AS us
    SET
        current_streak =
            v_calculated_streak,

        longest_streak =
            GREATEST(
                us.longest_streak,
                v_calculated_streak
            ),

        last_qualified_date =
            v_last_qualified_date,

        updated_at =
            CURRENT_TIMESTAMP

    WHERE us.user_id =
        p_user_id;

    RETURN v_calculated_streak;
END;
$$;


ALTER FUNCTION game.refresh_user_streak(p_user_id integer, p_reference_date date) OWNER TO postgres;

--
-- TOC entry 312 (class 1255 OID 16989)
-- Name: register_streak_activity(integer, integer); Type: FUNCTION; Schema: game; Owner: postgres
--

CREATE FUNCTION game.register_streak_activity(p_user_id integer, p_task_id integer) RETURNS TABLE(qualified boolean, registered_new_day boolean, activity_date date, current_streak integer, longest_streak integer, previous_streak integer, streak_increased boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_task public.active_tasks%ROWTYPE;

    v_activity_date date;
    v_streak_reset_date date;

    v_current_streak integer := 0;
    v_longest_streak integer := 0;
    v_previous_streak integer := 0;

    v_registered_new_day boolean := FALSE;
    v_streak_increased boolean := FALSE;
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

    IF p_task_id IS NULL
       OR p_task_id <= 0 THEN

        RAISE EXCEPTION USING
            ERRCODE = '22023',
            MESSAGE =
                'O identificador da tarefa é inválido.';

    END IF;

    /*
     * ========================================================
     * BUSCA DA TAREFA
     * ========================================================
     */

    SELECT
        at.*
    INTO
        v_task
    FROM public.active_tasks AS at
    WHERE at.task_id = p_task_id
      AND at.user_id = p_user_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION USING
            ERRCODE = 'P0002',
            MESSAGE =
                'A tarefa não foi encontrada ou não pertence ao usuário informado.';

    END IF;

    INSERT INTO public.user_streaks (
        user_id
    )
    VALUES (
        p_user_id
    )
    ON CONFLICT ON CONSTRAINT
        user_streaks_pkey
    DO NOTHING;

    INSERT INTO public.user_streak_shields (
        user_id
    )
    VALUES (
        p_user_id
    )
    ON CONFLICT ON CONSTRAINT
        user_streak_shields_pkey
    DO NOTHING;

    /*
     * ========================================================
     * VERIFICAÇÃO DE ELEGIBILIDADE
     * ========================================================
     */

    IF v_task.status IS DISTINCT FROM 'COMPLETED'
       OR v_task.completed_at IS NULL
       OR v_task.due_date IS NULL
       OR v_task.completed_at > v_task.due_date THEN

        v_current_streak :=
            game.refresh_user_streak(
                p_user_id,
                CURRENT_DATE
            );

        SELECT
            COALESCE(
                us.longest_streak,
                0
            )
        INTO
            v_longest_streak
        FROM public.user_streaks AS us
        WHERE us.user_id = p_user_id;

        RETURN QUERY
        SELECT
            FALSE,
            FALSE,
            NULL::date,
            v_current_streak,
            v_longest_streak,
            v_current_streak,
            FALSE;

        RETURN;

    END IF;

    v_activity_date :=
        v_task.completed_at::date;

    /*
     * Detecta ausências e fixa a eventual data de corte antes
     * de registrar a atividade atual.
     */

    v_previous_streak :=
        game.refresh_user_streak(
            p_user_id,
            v_activity_date
        );

    SELECT
        COALESCE(
            us.longest_streak,
            0
        ),
        us.streak_reset_date
    INTO
        v_longest_streak,
        v_streak_reset_date
    FROM public.user_streaks AS us
    WHERE us.user_id = p_user_id
    FOR UPDATE;

    /*
     * ========================================================
     * REGISTRO DO DIA
     * ========================================================
     */

    INSERT INTO public.user_streak_days (
        user_id,
        activity_date,
        source_task_id,
        first_qualified_at
    )
    VALUES (
        p_user_id,
        v_activity_date,
        v_task.task_id,
        v_task.completed_at
    )
    ON CONFLICT ON CONSTRAINT
        uq_user_streak_days_user_date
    DO NOTHING;

    v_registered_new_day :=
        FOUND;

    /*
     * ========================================================
     * RECÁLCULO APÓS O CORTE
     * ========================================================
     */

    WITH RECURSIVE consecutive_days AS (

        SELECT
            v_activity_date AS covered_date

        WHERE EXISTS (
            SELECT 1
            FROM public.user_streak_days AS usd
            WHERE usd.user_id = p_user_id
              AND usd.activity_date =
                    v_activity_date
        )

        AND (
            v_streak_reset_date IS NULL
            OR v_activity_date > v_streak_reset_date
        )

        UNION ALL

        SELECT
            consecutive.covered_date - 1

        FROM consecutive_days AS consecutive

        WHERE (
            v_streak_reset_date IS NULL
            OR consecutive.covered_date - 1 >
                v_streak_reset_date
        )

        AND (
            EXISTS (
                SELECT 1
                FROM public.user_streak_days AS usd
                WHERE usd.user_id = p_user_id
                  AND usd.activity_date =
                        consecutive.covered_date - 1
            )

            OR

            EXISTS (
                SELECT 1
                FROM public.user_streak_protected_days AS uspd
                WHERE uspd.user_id = p_user_id
                  AND uspd.protected_date =
                        consecutive.covered_date - 1
            )
        )
    )

    SELECT
        COUNT(*) FILTER (
            WHERE EXISTS (
                SELECT 1
                FROM public.user_streak_days AS usd
                WHERE usd.user_id = p_user_id
                  AND usd.activity_date =
                        consecutive_days.covered_date
            )
        )::integer
    INTO
        v_current_streak
    FROM consecutive_days;

    v_current_streak :=
        COALESCE(
            v_current_streak,
            0
        );

    /*
     * Uma atividade válida posterior ao corte inicia uma nova
     * sequência com pelo menos um dia.
     */

    IF v_registered_new_day
       AND (
            v_streak_reset_date IS NULL
            OR v_activity_date > v_streak_reset_date
       ) THEN

        v_current_streak :=
            GREATEST(
                v_current_streak,
                1
            );

    END IF;

    v_longest_streak :=
        GREATEST(
            COALESCE(
                v_longest_streak,
                0
            ),
            v_current_streak
        );

    v_streak_increased :=
        v_registered_new_day
        AND v_current_streak >
            v_previous_streak;

    /*
     * ========================================================
     * ESTADO CONSOLIDADO
     * ========================================================
     */

    UPDATE public.user_streaks AS us
    SET
        current_streak =
            v_current_streak,

        longest_streak =
            v_longest_streak,

        last_qualified_date =
            v_activity_date,

        updated_at =
            CURRENT_TIMESTAMP

    WHERE us.user_id =
        p_user_id;

    RETURN QUERY
    SELECT
        TRUE,
        v_registered_new_day,
        v_activity_date,
        v_current_streak,
        v_longest_streak,
        v_previous_streak,
        v_streak_increased;
END;
$$;


ALTER FUNCTION game.register_streak_activity(p_user_id integer, p_task_id integer) OWNER TO postgres;

--
-- TOC entry 276 (class 1255 OID 16390)
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_updated_at_column() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 237 (class 1259 OID 16527)
-- Name: achievements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.achievements (
    achievement_id integer NOT NULL,
    title character varying(100) NOT NULL,
    description text,
    xp_reward integer NOT NULL,
    points_reward integer NOT NULL,
    category character varying(50),
    requirement_type character varying(50),
    requirement_value integer,
    rarity character varying(20) DEFAULT 'COMMON'::character varying,
    icon character varying(255),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    unlock_message text,
    reward_streak_shields integer DEFAULT 0 NOT NULL,
    CONSTRAINT achievements_reward_streak_shields_non_negative CHECK ((reward_streak_shields >= 0)),
    CONSTRAINT check_achievement_category CHECK (((category)::text = ANY ((ARRAY['TASK'::character varying, 'STREAK'::character varying, 'XP'::character varying, 'POINTS'::character varying, 'PLANNING'::character varying, 'DIFFICULTY'::character varying, 'SOCIAL'::character varying, 'BOSS'::character varying, 'SPECIAL'::character varying])::text[]))),
    CONSTRAINT check_rarity CHECK (((rarity)::text = ANY ((ARRAY['COMMON'::character varying, 'UNCOMMON'::character varying, 'RARE'::character varying, 'EPIC'::character varying, 'LEGENDARY'::character varying])::text[]))),
    CONSTRAINT check_requirement_type CHECK (((requirement_type)::text = ANY ((ARRAY['TASK_COMPLETED'::character varying, 'TASK_CREATED'::character varying, 'STREAK_DAYS'::character varying, 'XP_TOTAL'::character varying, 'POINTS_EARNED'::character varying, 'POINTS_SPENT'::character varying, 'REWARD_PURCHASED'::character varying, 'LEVEL_REACHED'::character varying, 'BOSS_DEFEATED'::character varying, 'TEAM_JOINED'::character varying, 'CUSTOM'::character varying])::text[])))
);


ALTER TABLE public.achievements OWNER TO postgres;

--
-- TOC entry 236 (class 1259 OID 16526)
-- Name: achievements_achievement_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.achievements_achievement_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.achievements_achievement_id_seq OWNER TO postgres;

--
-- TOC entry 3906 (class 0 OID 0)
-- Dependencies: 236
-- Name: achievements_achievement_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.achievements_achievement_id_seq OWNED BY public.achievements.achievement_id;


--
-- TOC entry 249 (class 1259 OID 16637)
-- Name: active_boss_battles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.active_boss_battles (
    battle_id integer NOT NULL,
    boss_id integer NOT NULL,
    team_id integer,
    user_id integer,
    current_hp integer NOT NULL,
    status character varying(20) DEFAULT 'IN_PROGRESS'::character varying,
    start_time timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    end_time timestamp without time zone,
    initial_hp integer,
    total_damage integer DEFAULT 0,
    CONSTRAINT active_boss_battles_status_check CHECK (((status)::text = ANY ((ARRAY['IN_PROGRESS'::character varying, 'VICTORY'::character varying, 'DEFEAT'::character varying])::text[])))
);


ALTER TABLE public.active_boss_battles OWNER TO postgres;

--
-- TOC entry 248 (class 1259 OID 16636)
-- Name: active_boss_battles_battle_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.active_boss_battles_battle_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.active_boss_battles_battle_id_seq OWNER TO postgres;

--
-- TOC entry 3907 (class 0 OID 0)
-- Dependencies: 248
-- Name: active_boss_battles_battle_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.active_boss_battles_battle_id_seq OWNED BY public.active_boss_battles.battle_id;


--
-- TOC entry 227 (class 1259 OID 16443)
-- Name: active_tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.active_tasks (
    task_id integer NOT NULL,
    user_id integer NOT NULL,
    recurrent_task_id integer,
    title character varying(100) NOT NULL,
    description text,
    weight_id integer NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    completed_at timestamp without time zone,
    due_date timestamp without time zone,
    recurrence_date date,
    CONSTRAINT active_tasks_recurrence_fields_check CHECK ((((recurrent_task_id IS NULL) AND (recurrence_date IS NULL)) OR ((recurrent_task_id IS NOT NULL) AND (recurrence_date IS NOT NULL)))),
    CONSTRAINT active_tasks_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'COMPLETED'::character varying, 'FAILED'::character varying])::text[])))
);


ALTER TABLE public.active_tasks OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 16442)
-- Name: active_tasks_task_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.active_tasks_task_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.active_tasks_task_id_seq OWNER TO postgres;

--
-- TOC entry 3908 (class 0 OID 0)
-- Dependencies: 226
-- Name: active_tasks_task_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.active_tasks_task_id_seq OWNED BY public.active_tasks.task_id;


--
-- TOC entry 251 (class 1259 OID 16677)
-- Name: boss_damage_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.boss_damage_log (
    damage_id integer NOT NULL,
    boss_id integer NOT NULL,
    battle_id integer,
    user_id integer NOT NULL,
    damage_amount integer NOT NULL,
    damage_source character varying(50) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT boss_damage_log_damage_amount_check CHECK ((damage_amount > 0)),
    CONSTRAINT boss_damage_log_damage_source_check CHECK (((damage_source)::text = ANY ((ARRAY['TASK_COMPLETED'::character varying, 'STREAK'::character varying, 'ACHIEVEMENT'::character varying, 'TEAM_MISSION'::character varying, 'SPECIAL_EVENT'::character varying, 'CUSTOM'::character varying])::text[])))
);


ALTER TABLE public.boss_damage_log OWNER TO postgres;

--
-- TOC entry 250 (class 1259 OID 16676)
-- Name: boss_damage_log_damage_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.boss_damage_log_damage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.boss_damage_log_damage_id_seq OWNER TO postgres;

--
-- TOC entry 3909 (class 0 OID 0)
-- Dependencies: 250
-- Name: boss_damage_log_damage_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.boss_damage_log_damage_id_seq OWNED BY public.boss_damage_log.damage_id;


--
-- TOC entry 257 (class 1259 OID 16744)
-- Name: boss_rewards; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.boss_rewards (
    boss_reward_id integer NOT NULL,
    boss_id integer NOT NULL,
    reward_type character varying(50),
    reward_value character varying(100)
);


ALTER TABLE public.boss_rewards OWNER TO postgres;

--
-- TOC entry 256 (class 1259 OID 16743)
-- Name: boss_rewards_boss_reward_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.boss_rewards_boss_reward_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.boss_rewards_boss_reward_id_seq OWNER TO postgres;

--
-- TOC entry 3910 (class 0 OID 0)
-- Dependencies: 256
-- Name: boss_rewards_boss_reward_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.boss_rewards_boss_reward_id_seq OWNED BY public.boss_rewards.boss_reward_id;


--
-- TOC entry 247 (class 1259 OID 16626)
-- Name: bosses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bosses (
    boss_id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    difficulty character varying(20) NOT NULL,
    hp_total integer NOT NULL,
    xp_reward integer NOT NULL,
    points_reward integer NOT NULL,
    min_level integer NOT NULL,
    is_team_boss boolean DEFAULT false,
    CONSTRAINT bosses_difficulty_check CHECK (((difficulty)::text = ANY ((ARRAY['EASY'::character varying, 'MEDIUM'::character varying, 'HARD'::character varying, 'LEGENDARY'::character varying])::text[])))
);


ALTER TABLE public.bosses OWNER TO postgres;

--
-- TOC entry 246 (class 1259 OID 16625)
-- Name: bosses_boss_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.bosses_boss_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bosses_boss_id_seq OWNER TO postgres;

--
-- TOC entry 3911 (class 0 OID 0)
-- Dependencies: 246
-- Name: bosses_boss_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.bosses_boss_id_seq OWNED BY public.bosses.boss_id;


--
-- TOC entry 233 (class 1259 OID 16502)
-- Name: levels; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.levels (
    level_id integer NOT NULL,
    level_number integer NOT NULL,
    xp_required integer NOT NULL,
    daily_xp_cap integer NOT NULL
);


ALTER TABLE public.levels OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 16552)
-- Name: titles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.titles (
    title_id integer NOT NULL,
    title_name character varying(100) NOT NULL,
    description text,
    requirements text NOT NULL
);


ALTER TABLE public.titles OWNER TO postgres;

--
-- TOC entry 238 (class 1259 OID 16535)
-- Name: user_achievements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_achievements (
    user_id integer NOT NULL,
    achievement_id integer NOT NULL,
    achieved_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    notification_seen boolean DEFAULT false,
    claimed boolean DEFAULT false,
    claimed_at timestamp without time zone
);


ALTER TABLE public.user_achievements OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16392)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    username character varying(50) NOT NULL,
    email character varying(100) NOT NULL,
    phone character varying(20),
    password_hash character varying(255) NOT NULL,
    current_xp integer DEFAULT 0,
    total_points integer DEFAULT 0,
    current_level integer DEFAULT 1,
    streak_count integer DEFAULT 0,
    last_login_at timestamp without time zone,
    budget numeric(10,2) DEFAULT 0.00,
    current_title_id integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    role character varying(30) DEFAULT 'user'::character varying,
    status character varying(20) DEFAULT 'active'::character varying,
    email_verified boolean DEFAULT false,
    avatar_url text,
    timezone character varying(60) DEFAULT 'America/Sao_Paulo'::character varying,
    language character varying(10) DEFAULT 'pt-BR'::character varying,
    session_version integer DEFAULT 1
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 263 (class 1259 OID 16816)
-- Name: dashboard; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.dashboard AS
 SELECT u.user_id,
    u.username,
    u.current_level,
    u.current_xp,
    lvl.xp_required,
    nxt.xp_required AS next_level_xp,
    (nxt.xp_required - u.current_xp) AS xp_remaining,
    round(((((u.current_xp - lvl.xp_required))::numeric / (NULLIF((nxt.xp_required - lvl.xp_required), 0))::numeric) * (100)::numeric), 2) AS xp_percent,
    u.total_points,
    u.budget,
    u.streak_count,
    t.title_name,
    ( SELECT count(*) AS count
           FROM public.active_tasks a
          WHERE ((a.user_id = u.user_id) AND ((a.status)::text = 'PENDING'::text))) AS pending_tasks,
    ( SELECT count(*) AS count
           FROM public.active_tasks a
          WHERE ((a.user_id = u.user_id) AND ((a.status)::text = 'COMPLETED'::text) AND (date(a.completed_at) = CURRENT_DATE))) AS completed_today,
    ( SELECT count(*) AS count
           FROM public.active_tasks a
          WHERE ((a.user_id = u.user_id) AND ((a.status)::text = 'PENDING'::text) AND (a.due_date < now()))) AS overdue_tasks,
    ( SELECT count(*) AS count
           FROM public.user_achievements ua
          WHERE (ua.user_id = u.user_id)) AS achievements
   FROM (((public.users u
     LEFT JOIN public.levels lvl ON ((lvl.level_number = u.current_level)))
     LEFT JOIN public.levels nxt ON ((nxt.level_number = (u.current_level + 1))))
     LEFT JOIN public.titles t ON ((t.title_id = u.current_title_id)));


ALTER VIEW public.dashboard OWNER TO postgres;

--
-- TOC entry 260 (class 1259 OID 16764)
-- Name: game_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.game_settings (
    setting_key character varying(50) NOT NULL,
    setting_value character varying(255)
);


ALTER TABLE public.game_settings OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 16501)
-- Name: levels_level_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.levels_level_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.levels_level_id_seq OWNER TO postgres;

--
-- TOC entry 3912 (class 0 OID 0)
-- Dependencies: 232
-- Name: levels_level_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.levels_level_id_seq OWNED BY public.levels.level_id;


--
-- TOC entry 242 (class 1259 OID 16568)
-- Name: messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messages (
    message_id integer NOT NULL,
    message_type character varying(20) NOT NULL,
    message_text text NOT NULL,
    CONSTRAINT messages_message_type_check CHECK (((message_type)::text = ANY ((ARRAY['CONGRATULATION'::character varying, 'PENALTY'::character varying, 'ACHIEVEMENT'::character varying, 'LEVEL_UP'::character varying])::text[])))
);


ALTER TABLE public.messages OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 16567)
-- Name: messages_message_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.messages_message_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.messages_message_id_seq OWNER TO postgres;

--
-- TOC entry 3913 (class 0 OID 0)
-- Dependencies: 241
-- Name: messages_message_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.messages_message_id_seq OWNED BY public.messages.message_id;


--
-- TOC entry 259 (class 1259 OID 16756)
-- Name: onboarding_tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.onboarding_tasks (
    id integer NOT NULL,
    title character varying(100),
    description text,
    xp_reward integer,
    points_reward integer,
    order_number integer
);


ALTER TABLE public.onboarding_tasks OWNER TO postgres;

--
-- TOC entry 258 (class 1259 OID 16755)
-- Name: onboarding_tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.onboarding_tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.onboarding_tasks_id_seq OWNER TO postgres;

--
-- TOC entry 3914 (class 0 OID 0)
-- Dependencies: 258
-- Name: onboarding_tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.onboarding_tasks_id_seq OWNED BY public.onboarding_tasks.id;


--
-- TOC entry 229 (class 1259 OID 16470)
-- Name: points_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.points_history (
    points_history_id integer NOT NULL,
    user_id integer NOT NULL,
    transaction_type character varying(20) NOT NULL,
    description text NOT NULL,
    points_amount integer NOT NULL,
    accumulated_points integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT points_history_transaction_type_check CHECK (((transaction_type)::text = ANY ((ARRAY['EARNED'::character varying, 'SPENT'::character varying])::text[])))
);


ALTER TABLE public.points_history OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 16469)
-- Name: points_history_points_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.points_history_points_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.points_history_points_history_id_seq OWNER TO postgres;

--
-- TOC entry 3915 (class 0 OID 0)
-- Dependencies: 228
-- Name: points_history_points_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.points_history_points_history_id_seq OWNED BY public.points_history.points_history_id;


--
-- TOC entry 225 (class 1259 OID 16421)
-- Name: recurrent_tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.recurrent_tasks (
    recurrent_task_id integer NOT NULL,
    user_id integer NOT NULL,
    title character varying(100) NOT NULL,
    description text,
    frequency character varying(20) NOT NULL,
    weight_id integer NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    last_creation timestamp without time zone,
    interval_value integer DEFAULT 1 NOT NULL,
    days_of_week smallint[],
    day_of_month smallint,
    scheduled_time time without time zone DEFAULT '23:59:59'::time without time zone NOT NULL,
    start_date date DEFAULT CURRENT_DATE NOT NULL,
    month_of_year smallint,
    is_archived boolean DEFAULT false NOT NULL,
    archived_at timestamp without time zone,
    CONSTRAINT recurrent_tasks_archive_fields_check CHECK ((((is_archived IS FALSE) AND (archived_at IS NULL)) OR ((is_archived IS TRUE) AND (archived_at IS NOT NULL) AND (is_active IS FALSE)))),
    CONSTRAINT recurrent_tasks_day_of_month_check CHECK (((day_of_month IS NULL) OR ((day_of_month >= 1) AND (day_of_month <= 31)))),
    CONSTRAINT recurrent_tasks_days_of_week_check CHECK (((days_of_week IS NULL) OR (((cardinality(days_of_week) >= 1) AND (cardinality(days_of_week) <= 7)) AND (days_of_week <@ ARRAY[(1)::smallint, (2)::smallint, (3)::smallint, (4)::smallint, (5)::smallint, (6)::smallint, (7)::smallint])))),
    CONSTRAINT recurrent_tasks_days_of_week_unique_check CHECK (((days_of_week IS NULL) OR (game.has_duplicate_smallints(days_of_week) IS FALSE))),
    CONSTRAINT recurrent_tasks_frequency_check CHECK (((frequency)::text = ANY ((ARRAY['DAILY'::character varying, 'WEEKLY'::character varying, 'BIWEEKLY'::character varying, 'MONTHLY'::character varying, 'YEARLY'::character varying])::text[]))),
    CONSTRAINT recurrent_tasks_frequency_fields_check CHECK (((((frequency)::text = 'DAILY'::text) AND (days_of_week IS NULL) AND (day_of_month IS NULL) AND (month_of_year IS NULL)) OR (((frequency)::text = 'WEEKLY'::text) AND (days_of_week IS NOT NULL) AND (day_of_month IS NULL) AND (month_of_year IS NULL) AND (interval_value = 1)) OR (((frequency)::text = 'BIWEEKLY'::text) AND (days_of_week IS NOT NULL) AND (day_of_month IS NULL) AND (month_of_year IS NULL) AND (interval_value = 1)) OR (((frequency)::text = 'MONTHLY'::text) AND (days_of_week IS NULL) AND (day_of_month IS NOT NULL) AND (month_of_year IS NULL) AND (interval_value = 1)) OR (((frequency)::text = 'YEARLY'::text) AND (days_of_week IS NULL) AND (day_of_month IS NOT NULL) AND (month_of_year IS NOT NULL) AND (interval_value = 1)))),
    CONSTRAINT recurrent_tasks_interval_value_check CHECK (((interval_value >= 1) AND (interval_value <= 365))),
    CONSTRAINT recurrent_tasks_month_of_year_check CHECK (((month_of_year IS NULL) OR ((month_of_year >= 1) AND (month_of_year <= 12)))),
    CONSTRAINT recurrent_tasks_title_length_check CHECK (((char_length(btrim((title)::text)) >= 3) AND (char_length(btrim((title)::text)) <= 100)))
);


ALTER TABLE public.recurrent_tasks OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 16420)
-- Name: recurrent_tasks_recurrent_task_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.recurrent_tasks_recurrent_task_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.recurrent_tasks_recurrent_task_id_seq OWNER TO postgres;

--
-- TOC entry 3916 (class 0 OID 0)
-- Dependencies: 224
-- Name: recurrent_tasks_recurrent_task_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.recurrent_tasks_recurrent_task_id_seq OWNED BY public.recurrent_tasks.recurrent_task_id;


--
-- TOC entry 235 (class 1259 OID 16511)
-- Name: rewards; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rewards (
    reward_id integer NOT NULL,
    title character varying(100) NOT NULL,
    description text,
    points_cost integer NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    category character varying(30),
    user_id integer,
    reward_type character varying(30),
    minimum_level integer DEFAULT 1,
    created_by_user boolean DEFAULT false
);


ALTER TABLE public.rewards OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 16510)
-- Name: rewards_reward_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.rewards_reward_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.rewards_reward_id_seq OWNER TO postgres;

--
-- TOC entry 3917 (class 0 OID 0)
-- Dependencies: 234
-- Name: rewards_reward_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.rewards_reward_id_seq OWNED BY public.rewards.reward_id;


--
-- TOC entry 269 (class 1259 OID 17004)
-- Name: streak_bonus_rules; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.streak_bonus_rules (
    streak_bonus_rule_id integer NOT NULL,
    minimum_streak_days integer NOT NULL,
    xp_bonus_percent numeric(6,2) DEFAULT 0 NOT NULL,
    points_bonus_percent numeric(6,2) DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    description text,
    display_order integer DEFAULT 0 NOT NULL,
    title character varying(80),
    CONSTRAINT streak_bonus_rules_minimum_days_positive CHECK ((minimum_streak_days > 0)),
    CONSTRAINT streak_bonus_rules_points_percent_valid CHECK (((points_bonus_percent >= (0)::numeric) AND (points_bonus_percent <= (100)::numeric))),
    CONSTRAINT streak_bonus_rules_xp_percent_valid CHECK (((xp_bonus_percent >= (0)::numeric) AND (xp_bonus_percent <= (100)::numeric)))
);


ALTER TABLE public.streak_bonus_rules OWNER TO postgres;

--
-- TOC entry 3918 (class 0 OID 0)
-- Dependencies: 269
-- Name: TABLE streak_bonus_rules; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.streak_bonus_rules IS 'Faixas configuráveis de bônus aplicadas exclusivamente às recompensas de conclusão de tarefas.';


--
-- TOC entry 268 (class 1259 OID 17003)
-- Name: streak_bonus_rules_streak_bonus_rule_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.streak_bonus_rules ALTER COLUMN streak_bonus_rule_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.streak_bonus_rules_streak_bonus_rule_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 272 (class 1259 OID 17062)
-- Name: streak_shield_transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.streak_shield_transactions (
    shield_transaction_id bigint NOT NULL,
    user_id integer NOT NULL,
    transaction_type character varying(20) NOT NULL,
    quantity integer NOT NULL,
    balance_after integer NOT NULL,
    source_type character varying(30) NOT NULL,
    source_id bigint,
    description text,
    reference_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT streak_shield_transactions_balance_check CHECK (((balance_after >= 0) AND (balance_after <= 3))),
    CONSTRAINT streak_shield_transactions_quantity_check CHECK ((quantity > 0)),
    CONSTRAINT streak_shield_transactions_source_check CHECK (((source_type)::text = ANY ((ARRAY['ACHIEVEMENT'::character varying, 'REWARD'::character varying, 'SKILL_TREE'::character varying, 'SPECIAL'::character varying, 'SYSTEM'::character varying, 'ADMIN'::character varying])::text[]))),
    CONSTRAINT streak_shield_transactions_type_check CHECK (((transaction_type)::text = ANY ((ARRAY['GRANTED'::character varying, 'CONSUMED'::character varying, 'ADJUSTMENT'::character varying])::text[])))
);


ALTER TABLE public.streak_shield_transactions OWNER TO postgres;

--
-- TOC entry 271 (class 1259 OID 17061)
-- Name: streak_shield_transactions_shield_transaction_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.streak_shield_transactions ALTER COLUMN shield_transaction_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.streak_shield_transactions_shield_transaction_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 223 (class 1259 OID 16413)
-- Name: task_weights; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.task_weights (
    weight_id integer NOT NULL,
    weight_name character varying(20) NOT NULL,
    xp_value integer NOT NULL,
    points_value integer NOT NULL,
    penalty_value integer NOT NULL,
    CONSTRAINT task_weights_weight_name_check CHECK (((weight_name)::text = ANY ((ARRAY['SIMPLE'::character varying, 'MODERATE'::character varying, 'COMPLEX'::character varying])::text[])))
);


ALTER TABLE public.task_weights OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 16412)
-- Name: task_weights_weight_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.task_weights_weight_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.task_weights_weight_id_seq OWNER TO postgres;

--
-- TOC entry 3919 (class 0 OID 0)
-- Dependencies: 222
-- Name: task_weights_weight_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.task_weights_weight_id_seq OWNED BY public.task_weights.weight_id;


--
-- TOC entry 253 (class 1259 OID 16710)
-- Name: team_mission_templates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.team_mission_templates (
    template_id integer NOT NULL,
    title character varying(100) NOT NULL,
    description text,
    mission_type character varying(50) NOT NULL,
    target_value integer NOT NULL,
    xp_reward integer NOT NULL,
    points_reward integer NOT NULL,
    difficulty character varying(20),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT team_mission_templates_difficulty_check CHECK (((difficulty)::text = ANY ((ARRAY['EASY'::character varying, 'MEDIUM'::character varying, 'HARD'::character varying, 'EPIC'::character varying, 'LEGENDARY'::character varying])::text[])))
);


ALTER TABLE public.team_mission_templates OWNER TO postgres;

--
-- TOC entry 252 (class 1259 OID 16709)
-- Name: team_mission_templates_template_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.team_mission_templates_template_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.team_mission_templates_template_id_seq OWNER TO postgres;

--
-- TOC entry 3920 (class 0 OID 0)
-- Dependencies: 252
-- Name: team_mission_templates_template_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.team_mission_templates_template_id_seq OWNED BY public.team_mission_templates.template_id;


--
-- TOC entry 255 (class 1259 OID 16723)
-- Name: team_missions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.team_missions (
    mission_id integer NOT NULL,
    team_id integer NOT NULL,
    template_id integer NOT NULL,
    current_progress integer DEFAULT 0,
    status character varying(20) DEFAULT 'PENDING'::character varying,
    start_date timestamp without time zone,
    end_date timestamp without time zone
);


ALTER TABLE public.team_missions OWNER TO postgres;

--
-- TOC entry 254 (class 1259 OID 16722)
-- Name: team_missions_mission_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.team_missions_mission_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.team_missions_mission_id_seq OWNER TO postgres;

--
-- TOC entry 3921 (class 0 OID 0)
-- Dependencies: 254
-- Name: team_missions_mission_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.team_missions_mission_id_seq OWNED BY public.team_missions.mission_id;


--
-- TOC entry 244 (class 1259 OID 16578)
-- Name: teams; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teams (
    team_id integer NOT NULL,
    team_name character varying(100) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    level integer DEFAULT 1,
    total_xp integer DEFAULT 0
);


ALTER TABLE public.teams OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 16577)
-- Name: teams_team_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teams_team_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teams_team_id_seq OWNER TO postgres;

--
-- TOC entry 3922 (class 0 OID 0)
-- Dependencies: 243
-- Name: teams_team_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teams_team_id_seq OWNED BY public.teams.team_id;


--
-- TOC entry 239 (class 1259 OID 16551)
-- Name: titles_title_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.titles_title_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.titles_title_id_seq OWNER TO postgres;

--
-- TOC entry 3923 (class 0 OID 0)
-- Dependencies: 239
-- Name: titles_title_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.titles_title_id_seq OWNED BY public.titles.title_id;


--
-- TOC entry 264 (class 1259 OID 16858)
-- Name: user_hidden_rewards; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_hidden_rewards (
    user_id integer NOT NULL,
    reward_id integer NOT NULL,
    hidden_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_hidden_rewards OWNER TO postgres;

--
-- TOC entry 275 (class 1259 OID 17127)
-- Name: user_onboarding_progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_onboarding_progress (
    user_id integer NOT NULL,
    tutorial_key character varying(50) NOT NULL,
    tutorial_version integer DEFAULT 1 NOT NULL,
    status character varying(20) DEFAULT 'NOT_STARTED'::character varying NOT NULL,
    current_step integer DEFAULT 1 NOT NULL,
    total_steps integer NOT NULL,
    last_route character varying(50) DEFAULT 'dashboard'::character varying NOT NULL,
    started_at timestamp without time zone,
    completed_at timestamp without time zone,
    skipped_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT user_onboarding_progress_route_check CHECK ((btrim((last_route)::text) <> ''::text)),
    CONSTRAINT user_onboarding_progress_status_check CHECK (((status)::text = ANY ((ARRAY['NOT_STARTED'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying, 'SKIPPED'::character varying])::text[]))),
    CONSTRAINT user_onboarding_progress_step_check CHECK ((current_step >= 1)),
    CONSTRAINT user_onboarding_progress_step_limit_check CHECK ((current_step <= total_steps)),
    CONSTRAINT user_onboarding_progress_total_steps_check CHECK ((total_steps >= 1)),
    CONSTRAINT user_onboarding_progress_version_check CHECK ((tutorial_version >= 1))
);


ALTER TABLE public.user_onboarding_progress OWNER TO postgres;

--
-- TOC entry 262 (class 1259 OID 16770)
-- Name: user_rewards; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_rewards (
    user_reward_id integer NOT NULL,
    user_id integer NOT NULL,
    reward_id integer NOT NULL,
    purchased_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    points_spent integer NOT NULL
);


ALTER TABLE public.user_rewards OWNER TO postgres;

--
-- TOC entry 261 (class 1259 OID 16769)
-- Name: user_rewards_user_reward_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_rewards_user_reward_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_rewards_user_reward_id_seq OWNER TO postgres;

--
-- TOC entry 3924 (class 0 OID 0)
-- Dependencies: 261
-- Name: user_rewards_user_reward_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.user_rewards_user_reward_id_seq OWNED BY public.user_rewards.user_reward_id;


--
-- TOC entry 267 (class 1259 OID 16967)
-- Name: user_streak_days; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_streak_days (
    streak_day_id integer NOT NULL,
    user_id integer NOT NULL,
    activity_date date NOT NULL,
    source_task_id integer,
    first_qualified_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_streak_days OWNER TO postgres;

--
-- TOC entry 266 (class 1259 OID 16966)
-- Name: user_streak_days_streak_day_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.user_streak_days ALTER COLUMN streak_day_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.user_streak_days_streak_day_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 274 (class 1259 OID 17082)
-- Name: user_streak_protected_days; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_streak_protected_days (
    protected_day_id bigint NOT NULL,
    user_id integer NOT NULL,
    protected_date date NOT NULL,
    shield_transaction_id bigint NOT NULL,
    previous_qualified_date date,
    protected_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_streak_protected_days OWNER TO postgres;

--
-- TOC entry 273 (class 1259 OID 17081)
-- Name: user_streak_protected_days_protected_day_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.user_streak_protected_days ALTER COLUMN protected_day_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.user_streak_protected_days_protected_day_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 270 (class 1259 OID 17043)
-- Name: user_streak_shields; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_streak_shields (
    user_id integer NOT NULL,
    available_shields integer DEFAULT 0 NOT NULL,
    total_received integer DEFAULT 0 NOT NULL,
    total_used integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT user_streak_shields_available_check CHECK (((available_shields >= 0) AND (available_shields <= 3))),
    CONSTRAINT user_streak_shields_total_received_check CHECK ((total_received >= 0)),
    CONSTRAINT user_streak_shields_total_used_check CHECK ((total_used >= 0))
);


ALTER TABLE public.user_streak_shields OWNER TO postgres;

--
-- TOC entry 265 (class 1259 OID 16949)
-- Name: user_streaks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_streaks (
    user_id integer NOT NULL,
    current_streak integer DEFAULT 0 NOT NULL,
    longest_streak integer DEFAULT 0 NOT NULL,
    last_qualified_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    streak_reset_date date,
    CONSTRAINT user_streaks_current_streak_check CHECK ((current_streak >= 0)),
    CONSTRAINT user_streaks_longest_consistency_check CHECK ((longest_streak >= current_streak)),
    CONSTRAINT user_streaks_longest_streak_check CHECK ((longest_streak >= 0))
);


ALTER TABLE public.user_streaks OWNER TO postgres;

--
-- TOC entry 3925 (class 0 OID 0)
-- Dependencies: 265
-- Name: COLUMN user_streaks.streak_reset_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.user_streaks.streak_reset_date IS 'Última data encerrada após uma quebra de sequência. Dias nessa data ou anteriores não podem integrar nem restaurar a sequência atual.';


--
-- TOC entry 245 (class 1259 OID 16591)
-- Name: user_teams; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_teams (
    user_id integer NOT NULL,
    team_id integer NOT NULL,
    role character varying(20) NOT NULL,
    joined_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT user_teams_role_check CHECK (((role)::text = ANY ((ARRAY['LEADER'::character varying, 'MEMBER'::character varying])::text[])))
);


ALTER TABLE public.user_teams OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16391)
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_user_id_seq OWNER TO postgres;

--
-- TOC entry 3926 (class 0 OID 0)
-- Dependencies: 220
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- TOC entry 231 (class 1259 OID 16486)
-- Name: xp_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.xp_history (
    xp_history_id integer NOT NULL,
    user_id integer NOT NULL,
    transaction_type character varying(20) NOT NULL,
    description text NOT NULL,
    xp_amount integer NOT NULL,
    accumulated_xp integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    source_type character varying DEFAULT 'OTHER'::character varying NOT NULL,
    CONSTRAINT xp_history_source_type_check CHECK (((source_type)::text = ANY ((ARRAY['TASK'::character varying, 'ACHIEVEMENT'::character varying, 'BOSS'::character varying, 'MISSION'::character varying, 'SPECIAL'::character varying, 'OTHER'::character varying])::text[]))),
    CONSTRAINT xp_history_transaction_type_check CHECK (((transaction_type)::text = ANY ((ARRAY['EARNED'::character varying, 'PENALTY'::character varying])::text[])))
);


ALTER TABLE public.xp_history OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 16485)
-- Name: xp_history_xp_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.xp_history_xp_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.xp_history_xp_history_id_seq OWNER TO postgres;

--
-- TOC entry 3927 (class 0 OID 0)
-- Dependencies: 230
-- Name: xp_history_xp_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.xp_history_xp_history_id_seq OWNED BY public.xp_history.xp_history_id;


--
-- TOC entry 3497 (class 2604 OID 16530)
-- Name: achievements achievement_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.achievements ALTER COLUMN achievement_id SET DEFAULT nextval('public.achievements_achievement_id_seq'::regclass);


--
-- TOC entry 3515 (class 2604 OID 16640)
-- Name: active_boss_battles battle_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_boss_battles ALTER COLUMN battle_id SET DEFAULT nextval('public.active_boss_battles_battle_id_seq'::regclass);


--
-- TOC entry 3483 (class 2604 OID 16446)
-- Name: active_tasks task_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_tasks ALTER COLUMN task_id SET DEFAULT nextval('public.active_tasks_task_id_seq'::regclass);


--
-- TOC entry 3519 (class 2604 OID 16680)
-- Name: boss_damage_log damage_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_damage_log ALTER COLUMN damage_id SET DEFAULT nextval('public.boss_damage_log_damage_id_seq'::regclass);


--
-- TOC entry 3526 (class 2604 OID 16747)
-- Name: boss_rewards boss_reward_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_rewards ALTER COLUMN boss_reward_id SET DEFAULT nextval('public.boss_rewards_boss_reward_id_seq'::regclass);


--
-- TOC entry 3513 (class 2604 OID 16629)
-- Name: bosses boss_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bosses ALTER COLUMN boss_id SET DEFAULT nextval('public.bosses_boss_id_seq'::regclass);


--
-- TOC entry 3491 (class 2604 OID 16505)
-- Name: levels level_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.levels ALTER COLUMN level_id SET DEFAULT nextval('public.levels_level_id_seq'::regclass);


--
-- TOC entry 3507 (class 2604 OID 16571)
-- Name: messages message_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages ALTER COLUMN message_id SET DEFAULT nextval('public.messages_message_id_seq'::regclass);


--
-- TOC entry 3527 (class 2604 OID 16759)
-- Name: onboarding_tasks id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_tasks ALTER COLUMN id SET DEFAULT nextval('public.onboarding_tasks_id_seq'::regclass);


--
-- TOC entry 3486 (class 2604 OID 16473)
-- Name: points_history points_history_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_history ALTER COLUMN points_history_id SET DEFAULT nextval('public.points_history_points_history_id_seq'::regclass);


--
-- TOC entry 3476 (class 2604 OID 16424)
-- Name: recurrent_tasks recurrent_task_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recurrent_tasks ALTER COLUMN recurrent_task_id SET DEFAULT nextval('public.recurrent_tasks_recurrent_task_id_seq'::regclass);


--
-- TOC entry 3492 (class 2604 OID 16514)
-- Name: rewards reward_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rewards ALTER COLUMN reward_id SET DEFAULT nextval('public.rewards_reward_id_seq'::regclass);


--
-- TOC entry 3475 (class 2604 OID 16416)
-- Name: task_weights weight_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_weights ALTER COLUMN weight_id SET DEFAULT nextval('public.task_weights_weight_id_seq'::regclass);


--
-- TOC entry 3521 (class 2604 OID 16713)
-- Name: team_mission_templates template_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_mission_templates ALTER COLUMN template_id SET DEFAULT nextval('public.team_mission_templates_template_id_seq'::regclass);


--
-- TOC entry 3523 (class 2604 OID 16726)
-- Name: team_missions mission_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_missions ALTER COLUMN mission_id SET DEFAULT nextval('public.team_missions_mission_id_seq'::regclass);


--
-- TOC entry 3508 (class 2604 OID 16581)
-- Name: teams team_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams ALTER COLUMN team_id SET DEFAULT nextval('public.teams_team_id_seq'::regclass);


--
-- TOC entry 3506 (class 2604 OID 16555)
-- Name: titles title_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.titles ALTER COLUMN title_id SET DEFAULT nextval('public.titles_title_id_seq'::regclass);


--
-- TOC entry 3528 (class 2604 OID 16773)
-- Name: user_rewards user_reward_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_rewards ALTER COLUMN user_reward_id SET DEFAULT nextval('public.user_rewards_user_reward_id_seq'::regclass);


--
-- TOC entry 3461 (class 2604 OID 16395)
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- TOC entry 3488 (class 2604 OID 16489)
-- Name: xp_history xp_history_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.xp_history ALTER COLUMN xp_history_id SET DEFAULT nextval('public.xp_history_xp_history_id_seq'::regclass);


--
-- TOC entry 3631 (class 2606 OID 16534)
-- Name: achievements achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.achievements
    ADD CONSTRAINT achievements_pkey PRIMARY KEY (achievement_id);


--
-- TOC entry 3633 (class 2606 OID 16835)
-- Name: achievements achievements_rule_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.achievements
    ADD CONSTRAINT achievements_rule_unique UNIQUE (requirement_type, requirement_value, title);


--
-- TOC entry 3656 (class 2606 OID 16645)
-- Name: active_boss_battles active_boss_battles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_boss_battles
    ADD CONSTRAINT active_boss_battles_pkey PRIMARY KEY (battle_id);


--
-- TOC entry 3617 (class 2606 OID 16453)
-- Name: active_tasks active_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_tasks
    ADD CONSTRAINT active_tasks_pkey PRIMARY KEY (task_id);


--
-- TOC entry 3658 (class 2606 OID 16687)
-- Name: boss_damage_log boss_damage_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_damage_log
    ADD CONSTRAINT boss_damage_log_pkey PRIMARY KEY (damage_id);


--
-- TOC entry 3668 (class 2606 OID 16749)
-- Name: boss_rewards boss_rewards_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_rewards
    ADD CONSTRAINT boss_rewards_pkey PRIMARY KEY (boss_reward_id);


--
-- TOC entry 3654 (class 2606 OID 16635)
-- Name: bosses bosses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bosses
    ADD CONSTRAINT bosses_pkey PRIMARY KEY (boss_id);


--
-- TOC entry 3672 (class 2606 OID 16768)
-- Name: game_settings game_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.game_settings
    ADD CONSTRAINT game_settings_pkey PRIMARY KEY (setting_key);


--
-- TOC entry 3625 (class 2606 OID 16509)
-- Name: levels levels_level_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.levels
    ADD CONSTRAINT levels_level_number_key UNIQUE (level_number);


--
-- TOC entry 3627 (class 2606 OID 16507)
-- Name: levels levels_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.levels
    ADD CONSTRAINT levels_pkey PRIMARY KEY (level_id);


--
-- TOC entry 3646 (class 2606 OID 16576)
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (message_id);


--
-- TOC entry 3670 (class 2606 OID 16763)
-- Name: onboarding_tasks onboarding_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_tasks
    ADD CONSTRAINT onboarding_tasks_pkey PRIMARY KEY (id);


--
-- TOC entry 3620 (class 2606 OID 16479)
-- Name: points_history points_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_history
    ADD CONSTRAINT points_history_pkey PRIMARY KEY (points_history_id);


--
-- TOC entry 3615 (class 2606 OID 16431)
-- Name: recurrent_tasks recurrent_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recurrent_tasks
    ADD CONSTRAINT recurrent_tasks_pkey PRIMARY KEY (recurrent_task_id);


--
-- TOC entry 3629 (class 2606 OID 16520)
-- Name: rewards rewards_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rewards
    ADD CONSTRAINT rewards_pkey PRIMARY KEY (reward_id);


--
-- TOC entry 3687 (class 2606 OID 17018)
-- Name: streak_bonus_rules streak_bonus_rules_minimum_days_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.streak_bonus_rules
    ADD CONSTRAINT streak_bonus_rules_minimum_days_unique UNIQUE (minimum_streak_days);


--
-- TOC entry 3689 (class 2606 OID 17016)
-- Name: streak_bonus_rules streak_bonus_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.streak_bonus_rules
    ADD CONSTRAINT streak_bonus_rules_pkey PRIMARY KEY (streak_bonus_rule_id);


--
-- TOC entry 3695 (class 2606 OID 17073)
-- Name: streak_shield_transactions streak_shield_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.streak_shield_transactions
    ADD CONSTRAINT streak_shield_transactions_pkey PRIMARY KEY (shield_transaction_id);


--
-- TOC entry 3610 (class 2606 OID 16419)
-- Name: task_weights task_weights_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_weights
    ADD CONSTRAINT task_weights_pkey PRIMARY KEY (weight_id);


--
-- TOC entry 3664 (class 2606 OID 16719)
-- Name: team_mission_templates team_mission_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_mission_templates
    ADD CONSTRAINT team_mission_templates_pkey PRIMARY KEY (template_id);


--
-- TOC entry 3666 (class 2606 OID 16730)
-- Name: team_missions team_missions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_missions
    ADD CONSTRAINT team_missions_pkey PRIMARY KEY (mission_id);


--
-- TOC entry 3648 (class 2606 OID 16588)
-- Name: teams teams_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_pkey PRIMARY KEY (team_id);


--
-- TOC entry 3650 (class 2606 OID 16590)
-- Name: teams teams_team_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_team_name_key UNIQUE (team_name);


--
-- TOC entry 3642 (class 2606 OID 16559)
-- Name: titles titles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.titles
    ADD CONSTRAINT titles_pkey PRIMARY KEY (title_id);


--
-- TOC entry 3644 (class 2606 OID 16561)
-- Name: titles titles_title_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.titles
    ADD CONSTRAINT titles_title_name_key UNIQUE (title_name);


--
-- TOC entry 3683 (class 2606 OID 16975)
-- Name: user_streak_days uq_user_streak_days_user_date; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_days
    ADD CONSTRAINT uq_user_streak_days_user_date UNIQUE (user_id, activity_date);


--
-- TOC entry 3698 (class 2606 OID 17089)
-- Name: user_streak_protected_days uq_user_streak_protected_days_user_date; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_protected_days
    ADD CONSTRAINT uq_user_streak_protected_days_user_date UNIQUE (user_id, protected_date);


--
-- TOC entry 3638 (class 2606 OID 16540)
-- Name: user_achievements user_achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_pkey PRIMARY KEY (user_id, achievement_id);


--
-- TOC entry 3640 (class 2606 OID 16839)
-- Name: user_achievements user_achievements_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_unique UNIQUE (user_id, achievement_id);


--
-- TOC entry 3677 (class 2606 OID 16863)
-- Name: user_hidden_rewards user_hidden_rewards_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_hidden_rewards
    ADD CONSTRAINT user_hidden_rewards_pkey PRIMARY KEY (user_id, reward_id);


--
-- TOC entry 3703 (class 2606 OID 17143)
-- Name: user_onboarding_progress user_onboarding_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_onboarding_progress
    ADD CONSTRAINT user_onboarding_progress_pkey PRIMARY KEY (user_id, tutorial_key);


--
-- TOC entry 3674 (class 2606 OID 16776)
-- Name: user_rewards user_rewards_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_rewards
    ADD CONSTRAINT user_rewards_pkey PRIMARY KEY (user_reward_id);


--
-- TOC entry 3685 (class 2606 OID 16973)
-- Name: user_streak_days user_streak_days_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_days
    ADD CONSTRAINT user_streak_days_pkey PRIMARY KEY (streak_day_id);


--
-- TOC entry 3700 (class 2606 OID 17087)
-- Name: user_streak_protected_days user_streak_protected_days_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_protected_days
    ADD CONSTRAINT user_streak_protected_days_pkey PRIMARY KEY (protected_day_id);


--
-- TOC entry 3691 (class 2606 OID 17055)
-- Name: user_streak_shields user_streak_shields_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_shields
    ADD CONSTRAINT user_streak_shields_pkey PRIMARY KEY (user_id);


--
-- TOC entry 3680 (class 2606 OID 16960)
-- Name: user_streaks user_streaks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streaks
    ADD CONSTRAINT user_streaks_pkey PRIMARY KEY (user_id);


--
-- TOC entry 3652 (class 2606 OID 16597)
-- Name: user_teams user_teams_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_teams
    ADD CONSTRAINT user_teams_pkey PRIMARY KEY (user_id, team_id);


--
-- TOC entry 3602 (class 2606 OID 16408)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 3604 (class 2606 OID 16410)
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- TOC entry 3606 (class 2606 OID 16404)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- TOC entry 3608 (class 2606 OID 16406)
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- TOC entry 3623 (class 2606 OID 16495)
-- Name: xp_history xp_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.xp_history
    ADD CONSTRAINT xp_history_pkey PRIMARY KEY (xp_history_id);


--
-- TOC entry 3634 (class 1259 OID 16666)
-- Name: idx_achievements_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_achievements_category ON public.achievements USING btree (category);


--
-- TOC entry 3635 (class 1259 OID 16668)
-- Name: idx_achievements_rarity; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_achievements_rarity ON public.achievements USING btree (rarity);


--
-- TOC entry 3636 (class 1259 OID 16667)
-- Name: idx_achievements_requirement; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_achievements_requirement ON public.achievements USING btree (requirement_type, requirement_value);


--
-- TOC entry 3659 (class 1259 OID 16704)
-- Name: idx_boss_damage_battle; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boss_damage_battle ON public.boss_damage_log USING btree (battle_id);


--
-- TOC entry 3660 (class 1259 OID 16703)
-- Name: idx_boss_damage_boss; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boss_damage_boss ON public.boss_damage_log USING btree (boss_id);


--
-- TOC entry 3661 (class 1259 OID 16706)
-- Name: idx_boss_damage_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boss_damage_created ON public.boss_damage_log USING btree (created_at);


--
-- TOC entry 3662 (class 1259 OID 16705)
-- Name: idx_boss_damage_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_boss_damage_user ON public.boss_damage_log USING btree (user_id);


--
-- TOC entry 3611 (class 1259 OID 16911)
-- Name: idx_recurrent_tasks_generation; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_recurrent_tasks_generation ON public.recurrent_tasks USING btree (is_active, start_date, frequency) WHERE (is_active IS TRUE);


--
-- TOC entry 3612 (class 1259 OID 16912)
-- Name: idx_recurrent_tasks_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_recurrent_tasks_user_id ON public.recurrent_tasks USING btree (user_id);


--
-- TOC entry 3613 (class 1259 OID 16942)
-- Name: idx_recurrent_tasks_user_visible; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_recurrent_tasks_user_visible ON public.recurrent_tasks USING btree (user_id, is_active, start_date) WHERE (is_archived IS FALSE);


--
-- TOC entry 3692 (class 1259 OID 17080)
-- Name: idx_streak_shield_transactions_reference_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_streak_shield_transactions_reference_date ON public.streak_shield_transactions USING btree (user_id, reference_date);


--
-- TOC entry 3693 (class 1259 OID 17079)
-- Name: idx_streak_shield_transactions_user_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_streak_shield_transactions_user_date ON public.streak_shield_transactions USING btree (user_id, created_at DESC);


--
-- TOC entry 3675 (class 1259 OID 16874)
-- Name: idx_user_hidden_rewards_reward_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_hidden_rewards_reward_id ON public.user_hidden_rewards USING btree (reward_id);


--
-- TOC entry 3701 (class 1259 OID 17149)
-- Name: idx_user_onboarding_progress_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_onboarding_progress_status ON public.user_onboarding_progress USING btree (status, tutorial_key);


--
-- TOC entry 3681 (class 1259 OID 16986)
-- Name: idx_user_streak_days_user_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_streak_days_user_date ON public.user_streak_days USING btree (user_id, activity_date DESC);


--
-- TOC entry 3696 (class 1259 OID 17100)
-- Name: idx_user_streak_protected_days_user_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_streak_protected_days_user_date ON public.user_streak_protected_days USING btree (user_id, protected_date DESC);


--
-- TOC entry 3678 (class 1259 OID 16987)
-- Name: idx_user_streaks_last_qualified_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_streaks_last_qualified_date ON public.user_streaks USING btree (last_qualified_date);


--
-- TOC entry 3621 (class 1259 OID 17034)
-- Name: idx_xp_history_user_source_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_xp_history_user_source_date ON public.xp_history USING btree (user_id, source_type, created_at);


--
-- TOC entry 3618 (class 1259 OID 16914)
-- Name: uq_active_tasks_recurrent_occurrence; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_active_tasks_recurrent_occurrence ON public.active_tasks USING btree (recurrent_task_id, recurrence_date) WHERE (recurrent_task_id IS NOT NULL);


--
-- TOC entry 3739 (class 2620 OID 17019)
-- Name: streak_bonus_rules trg_streak_bonus_rules_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_streak_bonus_rules_updated_at BEFORE UPDATE ON public.streak_bonus_rules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 3738 (class 2620 OID 16411)
-- Name: users trg_users_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- TOC entry 3717 (class 2606 OID 16646)
-- Name: active_boss_battles active_boss_battles_boss_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_boss_battles
    ADD CONSTRAINT active_boss_battles_boss_id_fkey FOREIGN KEY (boss_id) REFERENCES public.bosses(boss_id);


--
-- TOC entry 3718 (class 2606 OID 16651)
-- Name: active_boss_battles active_boss_battles_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_boss_battles
    ADD CONSTRAINT active_boss_battles_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(team_id);


--
-- TOC entry 3719 (class 2606 OID 16656)
-- Name: active_boss_battles active_boss_battles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_boss_battles
    ADD CONSTRAINT active_boss_battles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3707 (class 2606 OID 16459)
-- Name: active_tasks active_tasks_recurrent_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_tasks
    ADD CONSTRAINT active_tasks_recurrent_task_id_fkey FOREIGN KEY (recurrent_task_id) REFERENCES public.recurrent_tasks(recurrent_task_id);


--
-- TOC entry 3708 (class 2606 OID 16454)
-- Name: active_tasks active_tasks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_tasks
    ADD CONSTRAINT active_tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3709 (class 2606 OID 16464)
-- Name: active_tasks active_tasks_weight_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.active_tasks
    ADD CONSTRAINT active_tasks_weight_id_fkey FOREIGN KEY (weight_id) REFERENCES public.task_weights(weight_id);


--
-- TOC entry 3720 (class 2606 OID 16693)
-- Name: boss_damage_log boss_damage_log_battle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_damage_log
    ADD CONSTRAINT boss_damage_log_battle_id_fkey FOREIGN KEY (battle_id) REFERENCES public.active_boss_battles(battle_id);


--
-- TOC entry 3721 (class 2606 OID 16688)
-- Name: boss_damage_log boss_damage_log_boss_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_damage_log
    ADD CONSTRAINT boss_damage_log_boss_id_fkey FOREIGN KEY (boss_id) REFERENCES public.bosses(boss_id);


--
-- TOC entry 3722 (class 2606 OID 16698)
-- Name: boss_damage_log boss_damage_log_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_damage_log
    ADD CONSTRAINT boss_damage_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3725 (class 2606 OID 16750)
-- Name: boss_rewards boss_rewards_boss_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.boss_rewards
    ADD CONSTRAINT boss_rewards_boss_id_fkey FOREIGN KEY (boss_id) REFERENCES public.bosses(boss_id);


--
-- TOC entry 3712 (class 2606 OID 16787)
-- Name: rewards fk_rewards_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rewards
    ADD CONSTRAINT fk_rewards_user FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3704 (class 2606 OID 16562)
-- Name: users fk_users_title; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_users_title FOREIGN KEY (current_title_id) REFERENCES public.titles(title_id);


--
-- TOC entry 3710 (class 2606 OID 16480)
-- Name: points_history points_history_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_history
    ADD CONSTRAINT points_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3705 (class 2606 OID 16432)
-- Name: recurrent_tasks recurrent_tasks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recurrent_tasks
    ADD CONSTRAINT recurrent_tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3706 (class 2606 OID 16437)
-- Name: recurrent_tasks recurrent_tasks_weight_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recurrent_tasks
    ADD CONSTRAINT recurrent_tasks_weight_id_fkey FOREIGN KEY (weight_id) REFERENCES public.task_weights(weight_id);


--
-- TOC entry 3734 (class 2606 OID 17074)
-- Name: streak_shield_transactions streak_shield_transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.streak_shield_transactions
    ADD CONSTRAINT streak_shield_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3723 (class 2606 OID 16731)
-- Name: team_missions team_missions_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_missions
    ADD CONSTRAINT team_missions_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(team_id);


--
-- TOC entry 3724 (class 2606 OID 16736)
-- Name: team_missions team_missions_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_missions
    ADD CONSTRAINT team_missions_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.team_mission_templates(template_id);


--
-- TOC entry 3713 (class 2606 OID 16546)
-- Name: user_achievements user_achievements_achievement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES public.achievements(achievement_id);


--
-- TOC entry 3714 (class 2606 OID 16541)
-- Name: user_achievements user_achievements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3728 (class 2606 OID 16869)
-- Name: user_hidden_rewards user_hidden_rewards_reward_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_hidden_rewards
    ADD CONSTRAINT user_hidden_rewards_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES public.rewards(reward_id) ON DELETE CASCADE;


--
-- TOC entry 3729 (class 2606 OID 16864)
-- Name: user_hidden_rewards user_hidden_rewards_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_hidden_rewards
    ADD CONSTRAINT user_hidden_rewards_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3737 (class 2606 OID 17144)
-- Name: user_onboarding_progress user_onboarding_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_onboarding_progress
    ADD CONSTRAINT user_onboarding_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3726 (class 2606 OID 16782)
-- Name: user_rewards user_rewards_reward_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_rewards
    ADD CONSTRAINT user_rewards_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES public.rewards(reward_id);


--
-- TOC entry 3727 (class 2606 OID 16777)
-- Name: user_rewards user_rewards_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_rewards
    ADD CONSTRAINT user_rewards_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3731 (class 2606 OID 16981)
-- Name: user_streak_days user_streak_days_source_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_days
    ADD CONSTRAINT user_streak_days_source_task_id_fkey FOREIGN KEY (source_task_id) REFERENCES public.active_tasks(task_id) ON DELETE SET NULL;


--
-- TOC entry 3732 (class 2606 OID 16976)
-- Name: user_streak_days user_streak_days_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_days
    ADD CONSTRAINT user_streak_days_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3735 (class 2606 OID 17095)
-- Name: user_streak_protected_days user_streak_protected_days_transaction_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_protected_days
    ADD CONSTRAINT user_streak_protected_days_transaction_fkey FOREIGN KEY (shield_transaction_id) REFERENCES public.streak_shield_transactions(shield_transaction_id) ON DELETE RESTRICT;


--
-- TOC entry 3736 (class 2606 OID 17090)
-- Name: user_streak_protected_days user_streak_protected_days_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_protected_days
    ADD CONSTRAINT user_streak_protected_days_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3733 (class 2606 OID 17056)
-- Name: user_streak_shields user_streak_shields_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streak_shields
    ADD CONSTRAINT user_streak_shields_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3730 (class 2606 OID 16961)
-- Name: user_streaks user_streaks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_streaks
    ADD CONSTRAINT user_streaks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- TOC entry 3715 (class 2606 OID 16603)
-- Name: user_teams user_teams_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_teams
    ADD CONSTRAINT user_teams_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(team_id);


--
-- TOC entry 3716 (class 2606 OID 16598)
-- Name: user_teams user_teams_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_teams
    ADD CONSTRAINT user_teams_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3711 (class 2606 OID 16496)
-- Name: xp_history xp_history_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.xp_history
    ADD CONSTRAINT xp_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- TOC entry 3887 (class 0 OID 16443)
-- Dependencies: 227
-- Name: active_tasks; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.active_tasks ENABLE ROW LEVEL SECURITY;

--
-- TOC entry 3895 (class 3256 OID 16827)
-- Name: active_tasks active_tasks_insert_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY active_tasks_insert_self ON public.active_tasks FOR INSERT TO dlu_authenticated WITH CHECK ((user_id = auth.uid()));


--
-- TOC entry 3894 (class 3256 OID 16826)
-- Name: active_tasks active_tasks_select_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY active_tasks_select_self ON public.active_tasks FOR SELECT TO dlu_authenticated USING ((user_id = auth.uid()));


--
-- TOC entry 3888 (class 0 OID 16511)
-- Dependencies: 235
-- Name: rewards; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;

--
-- TOC entry 3899 (class 3256 OID 16881)
-- Name: rewards rewards_insert_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY rewards_insert_self ON public.rewards FOR INSERT TO dlu_authenticated WITH CHECK (((user_id = auth.uid()) AND (created_by_user IS TRUE)));


--
-- TOC entry 3889 (class 0 OID 16535)
-- Dependencies: 238
-- Name: user_achievements; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

--
-- TOC entry 3893 (class 3256 OID 16824)
-- Name: user_achievements user_achievements_select_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY user_achievements_select_self ON public.user_achievements FOR SELECT TO dlu_authenticated USING ((user_id = auth.uid()));


--
-- TOC entry 3890 (class 0 OID 16858)
-- Dependencies: 264
-- Name: user_hidden_rewards; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.user_hidden_rewards ENABLE ROW LEVEL SECURITY;

--
-- TOC entry 3898 (class 3256 OID 16877)
-- Name: user_hidden_rewards user_hidden_rewards_delete_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY user_hidden_rewards_delete_self ON public.user_hidden_rewards FOR DELETE TO dlu_authenticated USING ((user_id = auth.uid()));


--
-- TOC entry 3897 (class 3256 OID 16876)
-- Name: user_hidden_rewards user_hidden_rewards_insert_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY user_hidden_rewards_insert_self ON public.user_hidden_rewards FOR INSERT TO dlu_authenticated WITH CHECK ((user_id = auth.uid()));


--
-- TOC entry 3896 (class 3256 OID 16875)
-- Name: user_hidden_rewards user_hidden_rewards_select_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY user_hidden_rewards_select_self ON public.user_hidden_rewards FOR SELECT TO dlu_authenticated USING ((user_id = auth.uid()));


--
-- TOC entry 3886 (class 0 OID 16392)
-- Dependencies: 221
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- TOC entry 3891 (class 3256 OID 16812)
-- Name: users users_select_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY users_select_self ON public.users FOR SELECT TO dlu_authenticated USING ((user_id = (((current_setting('request.jwt.claims'::text, true))::json ->> 'sub'::text))::integer));


--
-- TOC entry 3892 (class 3256 OID 16813)
-- Name: users users_update_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY users_update_self ON public.users FOR UPDATE TO dlu_authenticated USING ((user_id = (((current_setting('request.jwt.claims'::text, true))::json ->> 'sub'::text))::integer));


-- Completed on 2026-12-18 10:12:21 -03

--
-- PostgreSQL database dump complete
--


