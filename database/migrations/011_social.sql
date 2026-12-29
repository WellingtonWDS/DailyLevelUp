-- ============================================================
-- Daily Level Up
-- 011: times e amigos (versão 2.0)
--
-- Anti-trapaça (tarefa relâmpago dá metade do XP e não conta para o time; teto de 150 XP por
-- atributo por dia), amigos por nome de usuário com "parabéns", times de até 10 pessoas por
-- código de convite, chefão semanal e missão coletiva. Quem não é amigo nem do time não vê
-- nada; amigos e colegas veem personagem, patente, nível, sequência e conquistas. Tarefas e
-- recompensas nunca aparecem. Exige a 010. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Tabelas
-- ------------------------------------------------------------

-- XP de atributo ganho por dia, para o teto diário.
CREATE TABLE IF NOT EXISTS public.attribute_xp_daily (
    user_id   INTEGER NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    attribute TEXT    NOT NULL,
    day       DATE    NOT NULL,
    xp        INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, attribute, day)
);

-- Amizade: um par por linha, com o menor id em user_a.
CREATE TABLE IF NOT EXISTS public.friendships (
    user_a       INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    user_b       INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    requested_by INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    status       TEXT        NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_a, user_b),
    CHECK (user_a < user_b)
);
CREATE INDEX IF NOT EXISTS friendships_b_idx ON public.friendships(user_b);

CREATE TABLE IF NOT EXISTS public.cheers (
    from_user INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    to_user   INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    day       DATE        NOT NULL DEFAULT CURRENT_DATE,
    sent_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (from_user, to_user, day)
);
CREATE INDEX IF NOT EXISTS cheers_to_idx ON public.cheers(to_user, day);

-- Times: as tabelas teams e user_teams vêm da base; ganham o código de convite.
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;

-- A semana do time: chefão e missão coletiva.
CREATE TABLE IF NOT EXISTS public.team_weeks (
    team_id        INTEGER     NOT NULL REFERENCES public.teams(team_id) ON DELETE CASCADE,
    week_start     DATE        NOT NULL,
    boss_name      TEXT        NOT NULL,
    boss_hp        INTEGER     NOT NULL,
    damage         INTEGER     NOT NULL DEFAULT 0,
    defeated_at    TIMESTAMPTZ,
    mission_target INTEGER     NOT NULL,
    tasks          INTEGER     NOT NULL DEFAULT 0,
    mission_done_at TIMESTAMPTZ,
    PRIMARY KEY (team_id, week_start)
);

CREATE TABLE IF NOT EXISTS public.team_contributions (
    team_id    INTEGER NOT NULL,
    week_start DATE    NOT NULL,
    user_id    INTEGER NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    damage     INTEGER NOT NULL DEFAULT 0,
    tasks      INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (team_id, week_start, user_id),
    FOREIGN KEY (team_id, week_start) REFERENCES public.team_weeks(team_id, week_start) ON DELETE CASCADE
);

REVOKE ALL ON public.attribute_xp_daily, public.friendships, public.cheers, public.team_weeks, public.team_contributions FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.attribute_xp_daily, public.friendships, public.cheers, public.team_weeks, public.team_contributions FROM %I', r);
        END IF;
    END LOOP;
END
$$;

ALTER TABLE public.gold_history DROP CONSTRAINT IF EXISTS gold_history_source_check;
ALTER TABLE public.gold_history ADD CONSTRAINT gold_history_source_check
    CHECK (source IN ('EXPEDITION', 'MISSION', 'CHEST', 'SHOP', 'ADMIN', 'SKILL_TREE', 'STREAK_RECOVERY', 'TEAM'));

ALTER TABLE public.hero_journal DROP CONSTRAINT IF EXISTS hero_journal_kind_check;
ALTER TABLE public.hero_journal ADD CONSTRAINT hero_journal_kind_check
    CHECK (kind IN ('ACCOUNT', 'CHARACTER', 'LEVEL', 'RANK', 'ATTRIBUTE', 'STREAK', 'ACHIEVEMENT', 'SKILL',
                    'REWARD', 'RECOVERY', 'COMEBACK', 'TEAM', 'BOSS'));

-- O nó de Carisma que esperava os times passa a valer: +5% de dano no chefão.
UPDATE public.skill_nodes
SET title = '+5% de dano no chefão do time', coming_soon = NULL, effect = 'BOSS_DAMAGE', effect_value = 5
WHERE node_key = 'CHARISMA_3';

-- O teto dos bônus da árvore (igual à 007, mais o dano no chefão).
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
    ELSE 0 END
$$;

-- ------------------------------------------------------------
-- Anti-trapaça
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.attribute_daily_cap() RETURNS integer
    LANGUAGE sql IMMUTABLE AS $$ SELECT 150 $$;

-- Tarefa relâmpago: avulsa, concluída menos de 5 minutos depois de criada.
CREATE OR REPLACE FUNCTION game.is_quick_task(p_task_id integer) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT COALESCE((SELECT t.recurrent_task_id IS NULL AND COALESCE(t.completed_at, LOCALTIMESTAMP) - t.created_at < INTERVAL '5 minutes'
                 FROM public.active_tasks t WHERE t.task_id = p_task_id), false)
$$;

-- Metade do XP geral na tarefa relâmpago: muda uma linha do núcleo da base (001) sem copiar
-- a função inteira. Se o núcleo tiver mudado, a migração para em vez de errar em silêncio.
DO $$
DECLARE
    v_src text := pg_get_functiondef('game.complete_task_core(integer)'::regprocedure);
    v_new text;
BEGIN
    IF position('game.is_quick_task' IN v_src) > 0 THEN RETURN; END IF;
    v_new := regexp_replace(v_src,
        '(v_base_xp_reward\s*:=\s*COALESCE\(\s*v_weight\.xp_value,\s*0\s*\);)',
        E'\\1\n    -- 011: tarefa relâmpago dá metade do XP.\n    IF game.is_quick_task(v_task.task_id) THEN v_base_xp_reward := v_base_xp_reward / 2; END IF;');
    IF v_new = v_src THEN
        RAISE EXCEPTION 'game.complete_task_core não tem a linha do XP base esperada; ajuste a migração 011.';
    END IF;
    EXECUTE v_new;
END
$$;

-- ------------------------------------------------------------
-- Quem vê quem
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.team_of(p_user_id integer) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$ SELECT ut.team_id FROM public.user_teams ut WHERE ut.user_id = p_user_id ORDER BY ut.joined_at LIMIT 1 $$;

CREATE OR REPLACE FUNCTION game.are_friends(p_a integer, p_b integer) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT EXISTS (SELECT 1 FROM public.friendships f
               WHERE f.user_a = LEAST(p_a, p_b) AND f.user_b = GREATEST(p_a, p_b) AND f.status = 'ACCEPTED')
$$;

CREATE OR REPLACE FUNCTION game.can_see(p_viewer integer, p_target integer) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT p_viewer = p_target OR game.are_friends(p_viewer, p_target)
    OR (game.team_of(p_viewer) IS NOT NULL AND game.team_of(p_viewer) = game.team_of(p_target))
$$;

-- O que amigos e colegas de time veem. Nada de tarefas nem recompensas.
CREATE OR REPLACE FUNCTION game.public_profile(p_user_id integer) RETURNS jsonb
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT jsonb_build_object(
    'user_id', u.user_id,
    'username', u.username,
    'name', COALESCE(c.name, u.username),
    'appearance', c.appearance,
    'level', COALESCE(u.current_level, 1),
    'rank', game.rank_for_level(COALESCE(u.current_level, 1)),
    'current_streak', COALESCE((SELECT us.current_streak FROM public.user_streaks us WHERE us.user_id = u.user_id), 0),
    'achievements', (SELECT COUNT(*) FROM public.user_achievements ua WHERE ua.user_id = u.user_id))
FROM public.users u
LEFT JOIN public.characters c ON c.user_id = u.user_id
WHERE u.user_id = p_user_id
$$;

-- ------------------------------------------------------------
-- Amigos
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION api.request_friend(p_username text)
    RETURNS TABLE(user_id integer, status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_other integer;
    v_row public.friendships%ROWTYPE;
BEGIN
    SELECT u.user_id INTO v_other FROM public.users u WHERE lower(u.username) = lower(trim(p_username));
    IF v_other IS NULL THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Ninguém com esse nome de usuário.';
    END IF;
    IF v_other = v_me THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Esse é você.';
    END IF;

    SELECT * INTO v_row FROM public.friendships f WHERE f.user_a = LEAST(v_me, v_other) AND f.user_b = GREATEST(v_me, v_other);
    IF NOT FOUND THEN
        INSERT INTO public.friendships (user_a, user_b, requested_by) VALUES (LEAST(v_me, v_other), GREATEST(v_me, v_other), v_me);
        RETURN QUERY SELECT v_other, 'PENDING'::text;
    ELSIF v_row.status = 'PENDING' AND v_row.requested_by <> v_me THEN
        -- A outra pessoa já tinha pedido: os dois querem, vira amizade.
        UPDATE public.friendships f SET status = 'ACCEPTED' WHERE f.user_a = v_row.user_a AND f.user_b = v_row.user_b;
        RETURN QUERY SELECT v_other, 'ACCEPTED'::text;
    ELSE
        RETURN QUERY SELECT v_other, v_row.status;
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION api.respond_friend(p_user_id integer, p_accept boolean)
    RETURNS TABLE(user_id integer, status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    IF p_accept THEN
        UPDATE public.friendships f SET status = 'ACCEPTED'
        WHERE f.user_a = LEAST(v_me, p_user_id) AND f.user_b = GREATEST(v_me, p_user_id)
          AND f.status = 'PENDING' AND f.requested_by = p_user_id;
        IF NOT FOUND THEN
            RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Pedido de amizade não encontrado.';
        END IF;
        RETURN QUERY SELECT p_user_id, 'ACCEPTED'::text;
    ELSE
        DELETE FROM public.friendships f
        WHERE f.user_a = LEAST(v_me, p_user_id) AND f.user_b = GREATEST(v_me, p_user_id) AND f.status = 'PENDING';
        RETURN QUERY SELECT p_user_id, 'DECLINED'::text;
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION api.remove_friend(p_user_id integer)
    RETURNS TABLE(user_id integer, removed boolean)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
WITH d AS (
    DELETE FROM public.friendships f
    WHERE f.user_a = LEAST(game.require_user(), p_user_id) AND f.user_b = GREATEST(game.require_user(), p_user_id)
    RETURNING 1
)
SELECT p_user_id, EXISTS (SELECT 1 FROM d)
$$;

-- "Parabéns": uma vez por dia para cada amigo ou colega de time.
CREATE OR REPLACE FUNCTION api.cheer(p_user_id integer)
    RETURNS TABLE(user_id integer, sent boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    IF p_user_id = v_me OR NOT game.can_see(v_me, p_user_id) THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Só dá para mandar parabéns a amigos e colegas de time.';
    END IF;
    INSERT INTO public.cheers (from_user, to_user) VALUES (v_me, p_user_id) ON CONFLICT DO NOTHING;
    RETURN QUERY SELECT p_user_id, FOUND;
END
$$;

CREATE OR REPLACE FUNCTION api.friends()
    RETURNS TABLE(friends jsonb, incoming jsonb, outgoing jsonb, cheers jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    RETURN QUERY
    WITH mine AS (
        SELECT CASE WHEN f.user_a = v_me THEN f.user_b ELSE f.user_a END AS other, f.status, f.requested_by, f.created_at
        FROM public.friendships f WHERE v_me IN (f.user_a, f.user_b)
    )
    SELECT
        COALESCE((SELECT jsonb_agg(game.public_profile(m.other) || jsonb_build_object('cheered_today',
                     EXISTS (SELECT 1 FROM public.cheers c WHERE c.from_user = v_me AND c.to_user = m.other AND c.day = CURRENT_DATE))
                     ORDER BY lower((SELECT u.username FROM public.users u WHERE u.user_id = m.other)))
                  FROM mine m WHERE m.status = 'ACCEPTED'), '[]'),
        -- Pedido pendente mostra só o nome de usuário: o perfil abre depois de aceitar.
        COALESCE((SELECT jsonb_agg(jsonb_build_object('user_id', m.other, 'username', u.username) ORDER BY m.created_at)
                  FROM mine m JOIN public.users u ON u.user_id = m.other
                  WHERE m.status = 'PENDING' AND m.requested_by <> v_me), '[]'),
        COALESCE((SELECT jsonb_agg(jsonb_build_object('user_id', m.other, 'username', u.username) ORDER BY m.created_at)
                  FROM mine m JOIN public.users u ON u.user_id = m.other
                  WHERE m.status = 'PENDING' AND m.requested_by = v_me), '[]'),
        COALESCE((SELECT jsonb_agg(jsonb_build_object('from', COALESCE(ch.name, u.username), 'at', c.sent_at) ORDER BY c.sent_at DESC)
                  FROM public.cheers c JOIN public.users u ON u.user_id = c.from_user
                  LEFT JOIN public.characters ch ON ch.user_id = c.from_user
                  WHERE c.to_user = v_me AND c.day >= CURRENT_DATE - 6), '[]');
END
$$;

-- ------------------------------------------------------------
-- Times
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.team_max_members() RETURNS integer
    LANGUAGE sql IMMUTABLE AS $$ SELECT 10 $$;

-- 6 letras sem as que confundem (I, O, 0, 1).
CREATE OR REPLACE FUNCTION game.new_invite_code() RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_code text;
BEGIN
    LOOP
        SELECT string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::integer, 1), '')
        INTO v_code FROM generate_series(1, 6);
        EXIT WHEN NOT EXISTS (SELECT 1 FROM public.teams t WHERE t.invite_code = v_code);
    END LOOP;
    RETURN v_code;
END
$$;

-- A semana do time, criada na primeira vez que alguém olha ou bate no chefão.
CREATE OR REPLACE FUNCTION game.team_week(p_team_id integer) RETURNS public.team_weeks
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_week date := date_trunc('week', CURRENT_DATE)::date;
    v_members integer := GREATEST((SELECT COUNT(*) FROM public.user_teams ut WHERE ut.team_id = p_team_id), 1);
    v_names text[] := ARRAY['Dragão da Procrastinação', 'Hidra das Distrações', 'Golem da Preguiça',
                            'Kraken do Celular', 'Lich do Amanhã Eu Faço', 'Quimera do Cansaço'];
    v_row public.team_weeks;
BEGIN
    INSERT INTO public.team_weeks (team_id, week_start, boss_name, boss_hp, mission_target)
    VALUES (p_team_id, v_week, v_names[1 + (EXTRACT(WEEK FROM v_week)::integer % array_length(v_names, 1))],
            150 * v_members, 5 * v_members)
    ON CONFLICT DO NOTHING;
    SELECT * INTO v_row FROM public.team_weeks w WHERE w.team_id = p_team_id AND w.week_start = v_week;
    RETURN v_row;
END
$$;

-- Uma tarefa concluída bate no chefão (o XP geral é o dano) e conta para a missão. Quem
-- derruba o chefão ou fecha a missão paga a recompensa para todo mundo que ajudou.
CREATE OR REPLACE FUNCTION game.team_hit(p_user_id integer, p_damage integer) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_team integer := game.team_of(p_user_id);
    w public.team_weeks;
    c record;
BEGIN
    IF v_team IS NULL THEN RETURN; END IF;
    w := game.team_week(v_team);

    INSERT INTO public.team_contributions AS tc (team_id, week_start, user_id, damage, tasks)
    VALUES (v_team, w.week_start, p_user_id, p_damage, 1)
    ON CONFLICT (team_id, week_start, user_id) DO UPDATE SET damage = tc.damage + EXCLUDED.damage, tasks = tc.tasks + 1;

    UPDATE public.team_weeks tw SET damage = tw.damage + p_damage, tasks = tw.tasks + 1
    WHERE tw.team_id = v_team AND tw.week_start = w.week_start
    RETURNING * INTO w;

    IF w.defeated_at IS NULL AND w.damage >= w.boss_hp THEN
        UPDATE public.team_weeks tw SET defeated_at = NOW() WHERE tw.team_id = v_team AND tw.week_start = w.week_start;
        FOR c IN SELECT tc.user_id FROM public.team_contributions tc
                 WHERE tc.team_id = v_team AND tc.week_start = w.week_start AND tc.tasks > 0 LOOP
            PERFORM game.add_gold(c.user_id, 60, 'TEAM', 'Chefão derrotado: ' || w.boss_name);
            PERFORM game.journal(c.user_id, 'BOSS', w.week_start::text, 'Derrotou o ' || w.boss_name || ' com o time');
        END LOOP;
    END IF;

    IF w.mission_done_at IS NULL AND w.tasks >= w.mission_target THEN
        UPDATE public.team_weeks tw SET mission_done_at = NOW() WHERE tw.team_id = v_team AND tw.week_start = w.week_start;
        FOR c IN SELECT tc.user_id FROM public.team_contributions tc
                 WHERE tc.team_id = v_team AND tc.week_start = w.week_start AND tc.tasks > 0 LOOP
            PERFORM game.add_gold(c.user_id, 30, 'TEAM', 'Missão do time cumprida');
        END LOOP;
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION api.create_team(p_name text)
    RETURNS TABLE(team_id integer, team_name text, invite_code text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_name text := trim(p_name);
    v_team integer;
    v_code text := game.new_invite_code();
BEGIN
    IF game.team_of(v_me) IS NOT NULL THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Você já está num time. Saia dele antes de criar outro.';
    END IF;
    IF v_name IS NULL OR length(v_name) NOT BETWEEN 3 AND 40 THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'O nome do time precisa ter de 3 a 40 letras.';
    END IF;
    INSERT INTO public.teams (team_name, invite_code) VALUES (v_name, v_code) RETURNING teams.team_id INTO v_team;
    INSERT INTO public.user_teams (user_id, team_id, role) VALUES (v_me, v_team, 'LEADER');
    PERFORM game.journal(v_me, 'TEAM', v_team::text, 'Fundou o time ' || v_name);
    RETURN QUERY SELECT v_team, v_name, v_code;
END
$$;

CREATE OR REPLACE FUNCTION api.join_team(p_code text)
    RETURNS TABLE(team_id integer, team_name text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_team public.teams%ROWTYPE;
BEGIN
    IF game.team_of(v_me) IS NOT NULL THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Você já está num time. Saia dele antes de entrar em outro.';
    END IF;
    SELECT * INTO v_team FROM public.teams t WHERE t.invite_code = upper(trim(p_code)) FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Código de convite não encontrado.';
    END IF;
    IF (SELECT COUNT(*) FROM public.user_teams ut WHERE ut.team_id = v_team.team_id) >= game.team_max_members() THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Esse time já tem 10 pessoas.';
    END IF;
    INSERT INTO public.user_teams (user_id, team_id, role) VALUES (v_me, v_team.team_id, 'MEMBER');
    PERFORM game.journal(v_me, 'TEAM', v_team.team_id::text, 'Entrou no time ' || v_team.team_name);
    RETURN QUERY SELECT v_team.team_id, v_team.team_name::text;
END
$$;

-- Sai do time. Se era o líder, o mais antigo assume; o time vazio perde o código.
CREATE OR REPLACE FUNCTION game.remove_from_team(p_user_id integer, p_team_id integer) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
    DELETE FROM public.user_teams ut WHERE ut.user_id = p_user_id AND ut.team_id = p_team_id;
    IF NOT EXISTS (SELECT 1 FROM public.user_teams ut WHERE ut.team_id = p_team_id) THEN
        UPDATE public.teams t SET invite_code = NULL WHERE t.team_id = p_team_id;
    ELSIF NOT EXISTS (SELECT 1 FROM public.user_teams ut WHERE ut.team_id = p_team_id AND ut.role = 'LEADER') THEN
        UPDATE public.user_teams ut SET role = 'LEADER'
        WHERE (ut.user_id, ut.team_id) = (SELECT x.user_id, x.team_id FROM public.user_teams x
                                          WHERE x.team_id = p_team_id ORDER BY x.joined_at, x.user_id LIMIT 1);
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION api.leave_team()
    RETURNS TABLE(left_team boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_team integer := game.team_of(v_me);
BEGIN
    IF v_team IS NOT NULL THEN PERFORM game.remove_from_team(v_me, v_team); END IF;
    RETURN QUERY SELECT v_team IS NOT NULL;
END
$$;

CREATE OR REPLACE FUNCTION api.kick_member(p_user_id integer)
    RETURNS TABLE(user_id integer, removed boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_team integer := game.team_of(v_me);
BEGIN
    IF v_team IS NULL OR NOT EXISTS (SELECT 1 FROM public.user_teams ut WHERE ut.user_id = v_me AND ut.team_id = v_team AND ut.role = 'LEADER') THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Só o líder do time pode tirar alguém.';
    END IF;
    IF p_user_id = v_me OR game.team_of(p_user_id) IS DISTINCT FROM v_team THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Essa pessoa não está no seu time.';
    END IF;
    PERFORM game.remove_from_team(p_user_id, v_team);
    RETURN QUERY SELECT p_user_id, true;
END
$$;

-- O líder troca o código (por exemplo, se ele vazou).
CREATE OR REPLACE FUNCTION api.new_team_code()
    RETURNS TABLE(invite_code text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_team integer := game.team_of(v_me);
    v_code text := game.new_invite_code();
BEGIN
    IF v_team IS NULL OR NOT EXISTS (SELECT 1 FROM public.user_teams ut WHERE ut.user_id = v_me AND ut.team_id = v_team AND ut.role = 'LEADER') THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Só o líder do time pode trocar o código.';
    END IF;
    UPDATE public.teams t SET invite_code = v_code WHERE t.team_id = v_team;
    RETURN QUERY SELECT v_code;
END
$$;

-- Meu time: nada se a pessoa não está em nenhum.
CREATE OR REPLACE FUNCTION api.team()
    RETURNS TABLE(team_id integer, team_name text, invite_code text, is_leader boolean, max_members integer,
                  members jsonb, week jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_team integer := game.team_of(v_me);
    w public.team_weeks;
BEGIN
    IF v_team IS NULL THEN RETURN; END IF;
    w := game.team_week(v_team);

    RETURN QUERY
    SELECT t.team_id, t.team_name::text, t.invite_code,
           EXISTS (SELECT 1 FROM public.user_teams ut WHERE ut.user_id = v_me AND ut.team_id = v_team AND ut.role = 'LEADER'),
           game.team_max_members(),
           (SELECT jsonb_agg(game.public_profile(ut.user_id) || jsonb_build_object(
                        'role', ut.role,
                        'is_me', ut.user_id = v_me,
                        'damage', COALESCE(tc.damage, 0),
                        'tasks', COALESCE(tc.tasks, 0),
                        'cheered_today', EXISTS (SELECT 1 FROM public.cheers c WHERE c.from_user = v_me AND c.to_user = ut.user_id AND c.day = CURRENT_DATE))
                    ORDER BY COALESCE(tc.damage, 0) DESC, ut.joined_at)
            FROM public.user_teams ut
            LEFT JOIN public.team_contributions tc ON tc.team_id = v_team AND tc.week_start = w.week_start AND tc.user_id = ut.user_id
            WHERE ut.team_id = v_team),
           jsonb_build_object('week_start', w.week_start, 'ends', w.week_start + 6,
                              'boss_name', w.boss_name, 'boss_hp', w.boss_hp, 'damage', LEAST(w.damage, w.boss_hp),
                              'defeated', w.defeated_at IS NOT NULL,
                              'mission_target', w.mission_target, 'tasks', LEAST(w.tasks, w.mission_target),
                              'mission_done', w.mission_done_at IS NOT NULL)
    FROM public.teams t WHERE t.team_id = v_team;
END
$$;

-- ------------------------------------------------------------
-- Concluir tarefa: igual à 010, com teto por atributo, dano no chefão e dois avisos novos
-- ------------------------------------------------------------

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
                  attribute_xp integer, attribute_level integer, attribute_leveled_up boolean,
                  quick_task boolean, attribute_capped boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'api', 'auth', 'game', 'pg_temp'
    AS $$
DECLARE
    r record;
    v_user_id integer := game.require_user();
    v_attribute text := game.task_attribute(p_task_id);
    v_comeback integer := game.comeback_days(game.require_user());  -- antes de concluir: a tarefa de agora não conta
    v_quick boolean := game.is_quick_task(p_task_id);
    v_character public.characters%ROWTYPE;
    v_focus boolean := false;
    v_bonus numeric := 0;
    v_gain integer;
    v_uncapped integer;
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
    v_uncapped := ROUND(COALESCE(r.xp_awarded, 0) * (1 + v_bonus) * CASE WHEN v_comeback IS NOT NULL THEN 2 ELSE 1 END)::integer;
    IF v_comeback IS NOT NULL THEN
        PERFORM game.journal(v_user_id, 'COMEBACK', CURRENT_DATE::text, format('Volta por cima depois de %s dias fora', v_comeback));
    END IF;

    -- Teto diário por atributo.
    v_gain := LEAST(v_uncapped, GREATEST(game.attribute_daily_cap() - COALESCE((SELECT d.xp FROM public.attribute_xp_daily d
        WHERE d.user_id = v_user_id AND d.attribute = v_attribute AND d.day = CURRENT_DATE), 0), 0));
    INSERT INTO public.attribute_xp_daily AS d (user_id, attribute, day, xp) VALUES (v_user_id, v_attribute, CURRENT_DATE, v_gain)
    ON CONFLICT ON CONSTRAINT attribute_xp_daily_pkey DO UPDATE SET xp = d.xp + EXCLUDED.xp;

    SELECT COALESCE(ca.xp, 0) INTO v_before
    FROM public.character_attributes ca WHERE ca.user_id = v_user_id AND ca.attribute = v_attribute;
    v_before := COALESCE(v_before, 0);

    INSERT INTO public.character_attributes AS ca (user_id, attribute, xp)
    VALUES (v_user_id, v_attribute, v_gain)
    ON CONFLICT ON CONSTRAINT character_attributes_pkey DO UPDATE SET xp = ca.xp + EXCLUDED.xp, updated_at = NOW()
    RETURNING ca.xp INTO v_after;

    -- Tarefa relâmpago não conta para o time.
    IF NOT v_quick THEN
        PERFORM game.team_hit(v_user_id,
            ROUND(COALESCE(r.xp_awarded, 0) * (1 + game.skill_bonus(v_user_id, 'BOSS_DAMAGE') / 100))::integer);
    END IF;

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
        (SELECT l.level FROM game.attribute_level(v_after) l) > (SELECT l.level FROM game.attribute_level(v_before) l),
        v_quick, v_gain < v_uncapped;
END
$$;

-- Funções internas: ninguém de fora chama.
REVOKE EXECUTE ON FUNCTION game.team_hit(integer, integer), game.team_week(integer), game.remove_from_team(integer, integer),
                           game.public_profile(integer), game.new_invite_code() FROM PUBLIC;

NOTIFY pgrst, 'reload schema';

COMMIT;
