-- ============================================================
-- Daily Level Up
-- 013: rankings
--
-- Dez rankings (XP da semana e do mês, nível, sequência atual e maior, e um por atributo) em
-- duas abas: "Amigos e time" (você, seus amigos e colegas de time) e "Geral" (quem entrou na
-- liga, que já aceitou aparecer para desconhecidos). Cada linha mostra só o nome do
-- personagem, a patente e o número. Chegar ao top 3 entra no Diário do herói.
-- Exige a 012. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

ALTER TABLE public.hero_journal DROP CONSTRAINT IF EXISTS hero_journal_kind_check;
ALTER TABLE public.hero_journal ADD CONSTRAINT hero_journal_kind_check
    CHECK (kind IN ('ACCOUNT', 'CHARACTER', 'LEVEL', 'RANK', 'ATTRIBUTE', 'STREAK', 'ACHIEVEMENT', 'SKILL',
                    'REWARD', 'RECOVERY', 'COMEBACK', 'TEAM', 'BOSS', 'CHALLENGE', 'LEAGUE', 'RANKING'));

CREATE OR REPLACE FUNCTION game.ranking_boards() RETURNS text[]
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT ARRAY['XP_WEEK', 'XP_MONTH', 'LEVEL', 'STREAK', 'STREAK_BEST',
                       'ATTR_VIGOR', 'ATTR_INTELLECT', 'ATTR_SPIRIT', 'ATTR_CHARISMA', 'ATTR_DISCIPLINE'] $$;

CREATE OR REPLACE FUNCTION game.ranking_label(p_board text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE p_board
    WHEN 'XP_WEEK' THEN 'XP da semana' WHEN 'XP_MONTH' THEN 'XP do mês' WHEN 'LEVEL' THEN 'nível'
    WHEN 'STREAK' THEN 'sequência atual' WHEN 'STREAK_BEST' THEN 'maior sequência'
    ELSE game.attribute_label(substr(p_board, 6)) END
$$;

-- Valor mostrado e chave de ordem (empate no valor: a chave desempata; depois, quem é mais antigo).
CREATE OR REPLACE FUNCTION game.ranking_value(p_user_id integer, p_board text, OUT value integer, OUT sort_key bigint)
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_xp integer;
BEGIN
    CASE
    WHEN p_board = 'XP_WEEK' THEN
        value := game.week_xp(p_user_id, date_trunc('week', CURRENT_DATE)::date);
        sort_key := value;
    WHEN p_board = 'XP_MONTH' THEN
        SELECT COALESCE(SUM(h.xp_amount), 0)::integer INTO value FROM public.xp_history h
        WHERE h.user_id = p_user_id AND h.transaction_type = 'EARNED' AND h.source_type = 'TASK'
          AND h.created_at >= date_trunc('month', CURRENT_DATE);
        sort_key := value;
    WHEN p_board = 'LEVEL' THEN
        SELECT COALESCE(u.current_level, 1), COALESCE(u.current_level, 1)::bigint * 100000000 + COALESCE(u.current_xp, 0)
        INTO value, sort_key FROM public.users u WHERE u.user_id = p_user_id;
    WHEN p_board IN ('STREAK', 'STREAK_BEST') THEN
        SELECT CASE WHEN p_board = 'STREAK' THEN us.current_streak ELSE us.longest_streak END INTO value
        FROM public.user_streaks us WHERE us.user_id = p_user_id;
        value := COALESCE(value, 0);
        sort_key := value;
    ELSE
        SELECT ca.xp INTO v_xp FROM public.character_attributes ca WHERE ca.user_id = p_user_id AND ca.attribute = substr(p_board, 6);
        v_xp := COALESCE(v_xp, 0);
        value := (SELECT l.level FROM game.attribute_level(v_xp) l);
        sort_key := v_xp;
    END CASE;
END
$$;

-- Quem entra em cada aba.
CREATE OR REPLACE FUNCTION game.ranking_people(p_user_id integer, p_scope text) RETURNS SETOF integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT lp.user_id FROM public.league_players lp WHERE p_scope = 'GLOBAL'
UNION
SELECT p_user_id WHERE p_scope = 'FRIENDS'
UNION
SELECT CASE WHEN f.user_a = p_user_id THEN f.user_b ELSE f.user_a END FROM public.friendships f
WHERE p_scope = 'FRIENDS' AND f.status = 'ACCEPTED' AND p_user_id IN (f.user_a, f.user_b)
UNION
SELECT ut.user_id FROM public.user_teams ut WHERE p_scope = 'FRIENDS' AND ut.team_id = game.team_of(p_user_id)
$$;

-- Top 50 e a linha de quem pergunta, se ficou de fora.
-- shortcut: calcula todo mundo a cada chamada; com milhares na liga, guardar o resultado por hora.
CREATE OR REPLACE FUNCTION api.rankings(p_board text DEFAULT 'XP_WEEK', p_scope text DEFAULT 'FRIENDS')
    RETURNS TABLE(place integer, name text, rank text, value integer, is_me boolean, total integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    r record;
    v_place integer;
    v_total integer;
    v_value integer;
BEGIN
    IF NOT p_board = ANY (game.ranking_boards()) OR p_scope NOT IN ('FRIENDS', 'GLOBAL') THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Ranking desconhecido.';
    END IF;

    FOR r IN
        SELECT (ROW_NUMBER() OVER (ORDER BY v.sort_key DESC, u.created_at, u.user_id))::integer AS place,
               u.user_id, COALESCE(c.name::text, 'Aventureiro') AS name, game.rank_for_level(COALESCE(u.current_level, 1)) AS rank,
               v.value, (COUNT(*) OVER ())::integer AS total
        FROM game.ranking_people(v_me, p_scope) AS p(user_id)
        JOIN public.users u ON u.user_id = p.user_id
        LEFT JOIN public.characters c ON c.user_id = u.user_id
        CROSS JOIN LATERAL game.ranking_value(u.user_id, p_board) v
        ORDER BY 1
    LOOP
        IF r.user_id = v_me THEN v_place := r.place; v_total := r.total; v_value := r.value; END IF;
        IF r.place <= 50 OR r.user_id = v_me THEN
            place := r.place; name := r.name; rank := r.rank; value := r.value; is_me := r.user_id = v_me; total := r.total;
            RETURN NEXT;
        END IF;
    END LOOP;

    -- Marco: top 3 de um grupo de pelo menos 3 pessoas, com valor acima de zero.
    IF v_place <= 3 AND v_total >= 3 AND v_value > 0 THEN
        PERFORM game.journal(v_me, 'RANKING', p_board || ':' || p_scope,
            format('Top 3 em %s (%s)', game.ranking_label(p_board), CASE p_scope WHEN 'GLOBAL' THEN 'geral' ELSE 'amigos e time' END));
    END IF;
END
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
