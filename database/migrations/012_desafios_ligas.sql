-- ============================================================
-- Daily Level Up
-- 012: desafios entre amigos e ligas semanais (versão 2.1)
--
-- Desafio: quem conclui mais tarefas em 7 dias, com aposta de 0 a 100 de ouro que os dois
-- cobrem; o vencedor leva tudo e o empate devolve. Tarefa relâmpago não conta.
-- Liga: opcional. Grupos de até 30 pessoas da mesma divisão disputam o XP da semana; os
-- melhores sobem e os últimos descem. Na liga, desconhecidos veem só o nome do personagem,
-- a patente e o XP da semana. Exige a 011. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.challenges (
    challenge_id SERIAL      PRIMARY KEY,
    challenger   INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    opponent     INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    stake        INTEGER     NOT NULL CHECK (stake BETWEEN 0 AND 100),
    status       TEXT        NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'DONE', 'DECLINED', 'CANCELED', 'EXPIRED')),
    created_at   TIMESTAMP   NOT NULL DEFAULT LOCALTIMESTAMP,
    starts_at    TIMESTAMP,
    ends_at      TIMESTAMP,
    winner       INTEGER     REFERENCES public.users(user_id) ON DELETE SET NULL,
    CHECK (challenger <> opponent)
);
CREATE INDEX IF NOT EXISTS challenges_challenger_idx ON public.challenges(challenger, status);
CREATE INDEX IF NOT EXISTS challenges_opponent_idx ON public.challenges(opponent, status);

CREATE TABLE IF NOT EXISTS public.league_players (
    user_id   INTEGER     PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
    tier      TEXT        NOT NULL DEFAULT 'BRONZE' CHECK (tier IN ('BRONZE', 'PRATA', 'OURO', 'DIAMANTE')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Em que grupo a pessoa ficou em cada semana, e como terminou.
CREATE TABLE IF NOT EXISTS public.league_entries (
    user_id    INTEGER NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    week_start DATE    NOT NULL,
    tier       TEXT    NOT NULL,
    group_no   INTEGER NOT NULL,
    place      INTEGER,
    result     TEXT    CHECK (result IN ('UP', 'DOWN', 'STAY')),
    PRIMARY KEY (user_id, week_start)
);
CREATE INDEX IF NOT EXISTS league_entries_group_idx ON public.league_entries(week_start, tier, group_no);

REVOKE ALL ON public.challenges, public.league_players, public.league_entries FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.challenges_challenge_id_seq FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.challenges, public.league_players, public.league_entries FROM %I', r);
        END IF;
    END LOOP;
END
$$;

ALTER TABLE public.gold_history DROP CONSTRAINT IF EXISTS gold_history_source_check;
ALTER TABLE public.gold_history ADD CONSTRAINT gold_history_source_check
    CHECK (source IN ('EXPEDITION', 'MISSION', 'CHEST', 'SHOP', 'ADMIN', 'SKILL_TREE', 'STREAK_RECOVERY', 'TEAM', 'CHALLENGE', 'LEAGUE'));

ALTER TABLE public.hero_journal DROP CONSTRAINT IF EXISTS hero_journal_kind_check;
ALTER TABLE public.hero_journal ADD CONSTRAINT hero_journal_kind_check
    CHECK (kind IN ('ACCOUNT', 'CHARACTER', 'LEVEL', 'RANK', 'ATTRIBUTE', 'STREAK', 'ACHIEVEMENT', 'SKILL',
                    'REWARD', 'RECOVERY', 'COMEBACK', 'TEAM', 'BOSS', 'CHALLENGE', 'LEAGUE'));

CREATE OR REPLACE FUNCTION game.display_name(p_user_id integer) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT COALESCE((SELECT c.name FROM public.characters c WHERE c.user_id = p_user_id)::text,
                (SELECT u.username FROM public.users u WHERE u.user_id = p_user_id)::text)
$$;

-- ------------------------------------------------------------
-- Desafios
-- ------------------------------------------------------------

-- Tarefas que contam no desafio: concluídas no período e que não são relâmpago.
CREATE OR REPLACE FUNCTION game.challenge_tasks(p_user_id integer, p_from timestamp, p_to timestamp) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT COUNT(*)::integer FROM public.active_tasks t
WHERE t.user_id = p_user_id AND t.status = 'COMPLETED' AND t.completed_at >= p_from AND t.completed_at < p_to
  AND (t.recurrent_task_id IS NOT NULL OR t.completed_at - t.created_at >= INTERVAL '5 minutes')
$$;

-- Fecha o que venceu: desafios que acabaram pagam; convites sem resposta em 3 dias devolvem.
CREATE OR REPLACE FUNCTION game.settle_challenges(p_user_id integer) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    c public.challenges%ROWTYPE;
    a integer;
    b integer;
BEGIN
    FOR c IN UPDATE public.challenges ch SET status = 'EXPIRED'
             WHERE ch.status = 'PENDING' AND ch.created_at < LOCALTIMESTAMP - INTERVAL '3 days'
               AND p_user_id IN (ch.challenger, ch.opponent)
             RETURNING * LOOP
        IF c.stake > 0 THEN PERFORM game.add_gold(c.challenger, c.stake, 'CHALLENGE', 'Desafio não aceito: aposta devolvida'); END IF;
    END LOOP;

    FOR c IN SELECT * FROM public.challenges ch
             WHERE ch.status = 'ACTIVE' AND ch.ends_at <= LOCALTIMESTAMP AND p_user_id IN (ch.challenger, ch.opponent)
             FOR UPDATE LOOP
        a := game.challenge_tasks(c.challenger, c.starts_at, c.ends_at);
        b := game.challenge_tasks(c.opponent, c.starts_at, c.ends_at);
        UPDATE public.challenges ch SET status = 'DONE',
            winner = CASE WHEN a > b THEN c.challenger WHEN b > a THEN c.opponent END
        WHERE ch.challenge_id = c.challenge_id;

        IF a = b THEN
            IF c.stake > 0 THEN
                PERFORM game.add_gold(c.challenger, c.stake, 'CHALLENGE', 'Desafio empatado: aposta devolvida');
                PERFORM game.add_gold(c.opponent, c.stake, 'CHALLENGE', 'Desafio empatado: aposta devolvida');
            END IF;
            PERFORM game.journal(c.challenger, 'CHALLENGE', c.challenge_id::text, format('Empatou o desafio com %s (%s × %s)', game.display_name(c.opponent), a, b));
            PERFORM game.journal(c.opponent, 'CHALLENGE', c.challenge_id::text, format('Empatou o desafio com %s (%s × %s)', game.display_name(c.challenger), b, a));
        ELSE
            IF c.stake > 0 THEN
                PERFORM game.add_gold(CASE WHEN a > b THEN c.challenger ELSE c.opponent END, 2 * c.stake, 'CHALLENGE', 'Venceu um desafio');
            END IF;
            PERFORM game.journal(c.challenger, 'CHALLENGE', c.challenge_id::text,
                format('%s o desafio contra %s (%s × %s)', CASE WHEN a > b THEN 'Venceu' ELSE 'Perdeu' END, game.display_name(c.opponent), a, b));
            PERFORM game.journal(c.opponent, 'CHALLENGE', c.challenge_id::text,
                format('%s o desafio contra %s (%s × %s)', CASE WHEN b > a THEN 'Venceu' ELSE 'Perdeu' END, game.display_name(c.challenger), b, a));
        END IF;
    END LOOP;
END
$$;

-- Tira o ouro da aposta, com mensagem clara se não tiver o bastante.
CREATE OR REPLACE FUNCTION game.take_stake(p_user_id integer, p_stake integer) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    IF p_stake = 0 THEN RETURN; END IF;
    PERFORM game.ensure_gold(p_user_id);
    IF (SELECT g.gold FROM public.user_gold g WHERE g.user_id = p_user_id FOR UPDATE) < p_stake THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = format('Ouro insuficiente para apostar %s.', p_stake);
    END IF;
    PERFORM game.add_gold(p_user_id, -p_stake, 'CHALLENGE', 'Aposta de desafio');
END
$$;

CREATE OR REPLACE FUNCTION api.challenge_friend(p_user_id integer, p_stake integer)
    RETURNS TABLE(challenge_id integer, status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_id integer;
BEGIN
    PERFORM game.settle_challenges(v_me);
    IF NOT game.are_friends(v_me, p_user_id) THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Só dá para desafiar amigos.';
    END IF;
    IF p_stake IS NULL OR p_stake NOT BETWEEN 0 AND 100 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'A aposta vai de 0 a 100 de ouro.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.challenges c WHERE c.status IN ('PENDING', 'ACTIVE')
               AND LEAST(c.challenger, c.opponent) = LEAST(v_me, p_user_id) AND GREATEST(c.challenger, c.opponent) = GREATEST(v_me, p_user_id)) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Vocês já têm um desafio aberto.';
    END IF;
    PERFORM game.take_stake(v_me, p_stake);
    INSERT INTO public.challenges (challenger, opponent, stake) VALUES (v_me, p_user_id, p_stake) RETURNING challenges.challenge_id INTO v_id;
    RETURN QUERY SELECT v_id, 'PENDING'::text;
END
$$;

CREATE OR REPLACE FUNCTION api.respond_challenge(p_challenge_id integer, p_accept boolean)
    RETURNS TABLE(challenge_id integer, status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    c public.challenges%ROWTYPE;
BEGIN
    PERFORM game.settle_challenges(v_me);
    SELECT * INTO c FROM public.challenges ch WHERE ch.challenge_id = p_challenge_id AND ch.opponent = v_me AND ch.status = 'PENDING' FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Desafio não encontrado.';
    END IF;
    IF p_accept THEN
        PERFORM game.take_stake(v_me, c.stake);
        UPDATE public.challenges ch SET status = 'ACTIVE', starts_at = LOCALTIMESTAMP, ends_at = LOCALTIMESTAMP + INTERVAL '7 days'
        WHERE ch.challenge_id = c.challenge_id;
        RETURN QUERY SELECT c.challenge_id, 'ACTIVE'::text;
    ELSE
        UPDATE public.challenges ch SET status = 'DECLINED' WHERE ch.challenge_id = c.challenge_id;
        IF c.stake > 0 THEN PERFORM game.add_gold(c.challenger, c.stake, 'CHALLENGE', 'Desafio recusado: aposta devolvida'); END IF;
        RETURN QUERY SELECT c.challenge_id, 'DECLINED'::text;
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION api.cancel_challenge(p_challenge_id integer)
    RETURNS TABLE(challenge_id integer, status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    c public.challenges%ROWTYPE;
BEGIN
    UPDATE public.challenges ch SET status = 'CANCELED'
    WHERE ch.challenge_id = p_challenge_id AND ch.challenger = v_me AND ch.status = 'PENDING'
    RETURNING * INTO c;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Só dá para cancelar um desafio seu que ainda não foi aceito.';
    END IF;
    IF c.stake > 0 THEN PERFORM game.add_gold(v_me, c.stake, 'CHALLENGE', 'Desafio cancelado: aposta devolvida'); END IF;
    RETURN QUERY SELECT c.challenge_id, 'CANCELED'::text;
END
$$;

-- Abertos e os 10 últimos terminados, do ponto de vista de quem pergunta.
CREATE OR REPLACE FUNCTION api.challenges()
    RETURNS TABLE(challenge_id integer, opponent_id integer, opponent_name text, mine boolean, stake integer, status text,
                  ends_at timestamp, my_tasks integer, their_tasks integer, won boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    PERFORM game.settle_challenges(v_me);
    RETURN QUERY
    SELECT c.challenge_id, o.other, game.display_name(o.other), c.challenger = v_me, c.stake, c.status, c.ends_at,
           CASE WHEN c.starts_at IS NULL THEN 0 ELSE game.challenge_tasks(v_me, c.starts_at, LEAST(c.ends_at, LOCALTIMESTAMP + INTERVAL '1 second')) END,
           CASE WHEN c.starts_at IS NULL THEN 0 ELSE game.challenge_tasks(o.other, c.starts_at, LEAST(c.ends_at, LOCALTIMESTAMP + INTERVAL '1 second')) END,
           CASE WHEN c.status = 'DONE' THEN c.winner = v_me END
    FROM public.challenges c
    CROSS JOIN LATERAL (SELECT CASE WHEN c.challenger = v_me THEN c.opponent ELSE c.challenger END AS other) o
    WHERE v_me IN (c.challenger, c.opponent)
      AND (c.status IN ('PENDING', 'ACTIVE')
           OR c.challenge_id IN (SELECT x.challenge_id FROM public.challenges x WHERE v_me IN (x.challenger, x.opponent)
                                 AND x.status = 'DONE' ORDER BY x.ends_at DESC LIMIT 10))
    ORDER BY c.status = 'DONE', c.created_at DESC;
END
$$;

-- ------------------------------------------------------------
-- Ligas
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.league_tiers() RETURNS text[]
    LANGUAGE sql IMMUTABLE AS $$ SELECT ARRAY['BRONZE', 'PRATA', 'OURO', 'DIAMANTE'] $$;

CREATE OR REPLACE FUNCTION game.week_xp(p_user_id integer, p_week date) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT COALESCE(SUM(h.xp_amount), 0)::integer FROM public.xp_history h
WHERE h.user_id = p_user_id AND h.transaction_type = 'EARNED' AND h.source_type = 'TASK'
  AND h.created_at >= p_week AND h.created_at < p_week + 7
$$;

-- Classificação de um grupo numa semana: posição pelo XP (empate: quem entrou antes).
CREATE OR REPLACE FUNCTION game.league_table(p_week date, p_tier text, p_group integer)
    RETURNS TABLE(user_id integer, xp integer, place integer, size integer)
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT e.user_id, x.xp, (ROW_NUMBER() OVER (ORDER BY x.xp DESC, lp.joined_at, e.user_id))::integer, (COUNT(*) OVER ())::integer
FROM public.league_entries e
JOIN public.league_players lp ON lp.user_id = e.user_id
CROSS JOIN LATERAL (SELECT game.week_xp(e.user_id, p_week) AS xp) x
WHERE e.week_start = p_week AND e.tier = p_tier AND e.group_no = p_group
$$;

-- Quantos sobem e descem: 20% do grupo; ninguém desce em grupo com menos de 5 pessoas.
CREATE OR REPLACE FUNCTION game.league_cut(p_size integer, OUT up integer, OUT down integer)
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT GREATEST(1, CEIL(p_size * 0.2))::integer, CASE WHEN p_size >= 5 THEN FLOOR(p_size * 0.2)::integer ELSE 0 END $$;

-- Fecha as semanas passadas da pessoa: sobe, desce ou fica, e o ouro do pódio.
CREATE OR REPLACE FUNCTION game.settle_league(p_user_id integer) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    e public.league_entries%ROWTYPE;
    t record;
    v_cut record;
    v_idx integer;
    v_result text;
BEGIN
    FOR e IN SELECT * FROM public.league_entries le
             WHERE le.user_id = p_user_id AND le.result IS NULL AND le.week_start < date_trunc('week', CURRENT_DATE)::date
             ORDER BY le.week_start FOR UPDATE LOOP
        SELECT * INTO t FROM game.league_table(e.week_start, e.tier, e.group_no) lt WHERE lt.user_id = p_user_id;
        v_cut := game.league_cut(t.size);
        v_idx := array_position(game.league_tiers(), e.tier);
        v_result := CASE
            WHEN t.place <= v_cut.up AND t.xp > 0 AND v_idx < 4 THEN 'UP'
            WHEN t.place > t.size - v_cut.down AND v_idx > 1 THEN 'DOWN'
            ELSE 'STAY' END;
        UPDATE public.league_entries le SET place = t.place, result = v_result
        WHERE le.user_id = p_user_id AND le.week_start = e.week_start;
        UPDATE public.league_players lp
        SET tier = (game.league_tiers())[v_idx + CASE v_result WHEN 'UP' THEN 1 WHEN 'DOWN' THEN -1 ELSE 0 END]
        WHERE lp.user_id = p_user_id;

        IF t.size >= 3 AND t.place <= 3 AND t.xp > 0 THEN
            PERFORM game.add_gold(p_user_id, (ARRAY[30, 20, 10])[t.place], 'LEAGUE', format('%sº lugar na liga', t.place));
        END IF;
        IF v_result = 'UP' THEN
            PERFORM game.journal(p_user_id, 'LEAGUE', e.week_start::text,
                format('Subiu para a liga %s', initcap((game.league_tiers())[v_idx + 1])));
        END IF;
    END LOOP;
END
$$;

-- shortcut: o grupo junta quem é da mesma divisão, por ordem de chegada; com muita gente,
-- separar por faixa de XP da semana anterior dentro da divisão.
CREATE OR REPLACE FUNCTION game.ensure_league_entry(p_user_id integer) RETURNS public.league_entries
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_week date := date_trunc('week', CURRENT_DATE)::date;
    v_tier text := (SELECT lp.tier FROM public.league_players lp WHERE lp.user_id = p_user_id);
    v_group integer;
    v_row public.league_entries;
BEGIN
    SELECT * INTO v_row FROM public.league_entries le WHERE le.user_id = p_user_id AND le.week_start = v_week;
    IF FOUND THEN RETURN v_row; END IF;

    PERFORM pg_advisory_xact_lock(hashtext('league:' || v_week || ':' || v_tier));
    SELECT le.group_no INTO v_group FROM public.league_entries le
    WHERE le.week_start = v_week AND le.tier = v_tier
    GROUP BY le.group_no HAVING COUNT(*) < 30 ORDER BY le.group_no LIMIT 1;
    v_group := COALESCE(v_group, (SELECT COALESCE(MAX(le.group_no), 0) + 1 FROM public.league_entries le
                                  WHERE le.week_start = v_week AND le.tier = v_tier));
    INSERT INTO public.league_entries (user_id, week_start, tier, group_no) VALUES (p_user_id, v_week, v_tier, v_group)
    RETURNING * INTO v_row;
    RETURN v_row;
END
$$;

CREATE OR REPLACE FUNCTION api.join_league()
    RETURNS TABLE(joined boolean)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
INSERT INTO public.league_players (user_id) VALUES (game.require_user()) ON CONFLICT DO NOTHING;
SELECT true;
$$;

-- Sair apaga também a semana atual: a pessoa some da tabela dos outros.
CREATE OR REPLACE FUNCTION api.leave_league()
    RETURNS TABLE(joined boolean)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DELETE FROM public.league_entries le WHERE le.user_id = game.require_user() AND le.result IS NULL;
DELETE FROM public.league_players lp WHERE lp.user_id = game.require_user();
SELECT false;
$$;

CREATE OR REPLACE FUNCTION api.league()
    RETURNS TABLE(joined boolean, tier text, week_start date, ends date, promote integer, demote integer,
                  standings jsonb, last_result jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    e public.league_entries;
    v_cut record;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.league_players lp WHERE lp.user_id = v_me) THEN
        RETURN QUERY SELECT false, NULL::text, NULL::date, NULL::date, NULL::integer, NULL::integer, '[]'::jsonb, NULL::jsonb;
        RETURN;
    END IF;
    PERFORM game.settle_league(v_me);
    e := game.ensure_league_entry(v_me);
    v_cut := game.league_cut((SELECT COUNT(*)::integer FROM public.league_entries le
                              WHERE le.week_start = e.week_start AND le.tier = e.tier AND le.group_no = e.group_no));

    RETURN QUERY
    SELECT true, e.tier, e.week_start, e.week_start + 6, v_cut.up, v_cut.down,
           -- Só nome do personagem, patente e XP: nada de aparência, sequência ou nome de usuário.
           (SELECT jsonb_agg(jsonb_build_object('position', lt.place, 'name', COALESCE(c.name, 'Aventureiro'),
                                                'rank', game.rank_for_level(COALESCE(u.current_level, 1)),
                                                'xp', lt.xp, 'is_me', lt.user_id = v_me) ORDER BY lt.place)
            FROM game.league_table(e.week_start, e.tier, e.group_no) lt
            JOIN public.users u ON u.user_id = lt.user_id
            LEFT JOIN public.characters c ON c.user_id = lt.user_id),
           (SELECT jsonb_build_object('week_start', le.week_start, 'tier', le.tier, 'position', le.place, 'result', le.result)
            FROM public.league_entries le WHERE le.user_id = v_me AND le.result IS NOT NULL
            ORDER BY le.week_start DESC LIMIT 1);
END
$$;

REVOKE EXECUTE ON FUNCTION game.settle_challenges(integer), game.take_stake(integer, integer), game.settle_league(integer),
                           game.ensure_league_entry(integer) FROM PUBLIC;

NOTIFY pgrst, 'reload schema';

COMMIT;
