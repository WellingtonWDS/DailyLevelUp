-- ============================================================
-- Daily Level Up
-- 015: conquistas e recompensas ligadas à progressão (versão 1.6)
--
-- Até aqui o banco só checava 5 tipos de requisito, e metade do catálogo nunca liberava. Agora
-- cada tipo tem uma conta em game.achievement_progress, e abrir a tela de conquistas libera o
-- que a pessoa já cumpriu (retroativo). Entram conquistas novas (atributos, árvore, arsenal,
-- desafios, liga e secretas), títulos para mostrar sob o nome do personagem, itens exclusivos
-- e recompensas da vida real que exigem nível de atributo. Exige a 014. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

ALTER TABLE public.achievements ADD COLUMN IF NOT EXISTS secret BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.achievements ADD COLUMN IF NOT EXISTS hint TEXT;
ALTER TABLE public.achievements ADD COLUMN IF NOT EXISTS title_reward TEXT;
ALTER TABLE public.achievements ADD COLUMN IF NOT EXISTS item_reward TEXT;

-- Os tipos agora são os de game.achievement_progress (tipo desconhecido nunca libera).
ALTER TABLE public.achievements DROP CONSTRAINT IF EXISTS check_requirement_type;
ALTER TABLE public.achievements DROP CONSTRAINT IF EXISTS check_achievement_category;
ALTER TABLE public.achievements ADD CONSTRAINT check_achievement_category CHECK (category IN
    ('TASK', 'STREAK', 'XP', 'POINTS', 'PLANNING', 'DIFFICULTY', 'SOCIAL', 'BOSS', 'SPECIAL', 'ATTRIBUTE', 'SKILL', 'ARMORY', 'SECRET'));

ALTER TABLE public.rewards ADD COLUMN IF NOT EXISTS required_attribute TEXT
    CHECK (required_attribute IN ('VIGOR', 'INTELLECT', 'SPIRIT', 'CHARISMA', 'DISCIPLINE'));
ALTER TABLE public.rewards ADD COLUMN IF NOT EXISTS required_attribute_level INTEGER
    CHECK (required_attribute_level BETWEEN 1 AND 100);

-- ------------------------------------------------------------
-- Itens que só se ganham com conquista
-- ------------------------------------------------------------

ALTER TABLE public.equipment_items DROP CONSTRAINT IF EXISTS equipment_items_source_check;
ALTER TABLE public.equipment_items ADD CONSTRAINT equipment_items_source_check
    CHECK (source IN ('SHOP', 'RANK', 'ATTRIBUTE', 'CHEST', 'BOSS', 'ACHIEVEMENT'));

INSERT INTO public.equipment_items (item_key, slot, name, rarity, source, price, effect, effect_value, sort) VALUES
    ('capa_persistencia', 'capa',   'Manto da persistência', 'LENDARIO', 'ACHIEVEMENT', NULL, 'ATTR_XP_DISCIPLINE', 5, 36),
    ('espada_duelista',   'arma',   'Florete do duelista',   'EPICO',    'ACHIEVEMENT', NULL, 'ATTR_XP_CHARISMA', 4, 46),
    ('escudo_cacador',    'escudo', 'Escudo do caçador',     'EPICO',    'ACHIEVEMENT', NULL, 'ATTR_XP_VIGOR', 4, 55),
    ('aura_fenix',        'aura',   'Chama da fênix',        'LENDARIO', 'ACHIEVEMENT', NULL, 'MISSION_GOLD', 5, 66)
ON CONFLICT (item_key) DO UPDATE SET slot = EXCLUDED.slot, name = EXCLUDED.name, rarity = EXCLUDED.rarity, source = EXCLUDED.source,
    price = EXCLUDED.price, effect = EXCLUDED.effect, effect_value = EXCLUDED.effect_value, sort = EXCLUDED.sort;

-- ------------------------------------------------------------
-- Catálogo: os "CUSTOM" de antes ganham um tipo que o banco sabe contar
-- ------------------------------------------------------------

UPDATE public.achievements a SET requirement_type = v.t, requirement_value = v.n, updated_at = NOW()
FROM (VALUES
    (2, 'RECURRENT_CREATED', 1), (4, 'TASKS_IN_DAY', 3), (5, 'ALL_DAY_DONE', 1), (8, 'DAYS_ACTIVE', 7), (72, 'DAYS_ACTIVE', 7),
    (74, 'DAYS_ACTIVE', 180), (32, 'RECURRENT_ACTIVE', 10), (63, 'RECURRENT_ACTIVE', 20), (33, 'BREAKS', 1), (65, 'BREAKS', 5),
    (34, 'LONGEST_BREAK', 30), (35, 'STREAK_RECOVERED', 1), (66, 'STREAK_REBORN', 30), (36, 'TEAM_JOINED', 1),
    (37, 'TEAM_LEADER', 1), (38, 'TEAM_MEMBERS', 5), (39, 'BOSS_FOUGHT', 1), (40, 'BOSS_DEFEATED', 1), (41, 'BOSS_DEFEATED', 10),
    (42, 'BOSS_KINDS', 6), (69, 'LEADER_BOSSES', 10), (67, 'TEAM_MISSION', 1), (68, 'CHEERS_SENT', 1), (43, 'TASKS_IN_DAY', 10),
    (71, 'TASKS_IN_DAY', 20), (44, 'PERFECT_DAYS_RUN', 7), (47, 'PERFECT_DAYS_RUN', 30), (45, 'TASK_BEFORE_7', 1),
    (46, 'TASK_AFTER_22', 1), (48, 'COMPLEX_DONE', 1), (49, 'COMPLEX_DONE', 25), (50, 'COMPLEX_DONE', 100), (51, 'SIMPLE_DONE', 100),
    (52, 'DIFFICULTY_KINDS', 3), (64, 'PLANNED_WEEK', 7), (73, 'FEATURES_USED', 7)
) AS v(id, t, n)
WHERE a.achievement_id = v.id;

-- Textos que prometiam coisas que o jogo não tem.
UPDATE public.achievements SET description = 'Derrote cada um dos 6 chefões com o time.' WHERE achievement_id = 42;
UPDATE public.achievements SET description = 'Lidere um time que derrotou 10 chefões.' WHERE achievement_id = 69;
UPDATE public.achievements SET description = 'Tenha 7 dias seguidos com todas as tarefas do dia concluídas.' WHERE achievement_id = 44;
UPDATE public.achievements SET description = 'Tenha 30 dias seguidos com todas as tarefas do dia concluídas.' WHERE achievement_id = 47;
UPDATE public.achievements SET description = 'Tenha tarefas marcadas em cada um dos próximos 7 dias.' WHERE achievement_id = 64;
UPDATE public.achievements SET description = 'Use personagem, árvore, arsenal, time, amigos, recompensas e tarefas recorrentes.' WHERE achievement_id = 73;
-- "Tarefa em menos de 1 minuto" premiaria justamente o que o anti-trapaça corta pela metade.
UPDATE public.achievements SET is_active = false WHERE achievement_id = 70;

-- Títulos e itens das conquistas grandes que já existiam.
UPDATE public.achievements a SET title_reward = v.title, item_reward = v.item
FROM (VALUES
    (12, 'Disciplina de Ferro', NULL), (14, 'Persistente', 'capa_persistencia'), (15, 'Imortal', NULL),
    (20, 'Herói da Rotina', NULL), (22, 'Lenda Viva', NULL), (28, 'Grão-Mestre', NULL), (35, 'Fênix', 'aura_fenix'),
    (41, 'Caçador de Chefões', 'escudo_cacador'), (42, 'Terror dos Chefões', NULL), (47, 'Ritualista', NULL),
    (61, 'Lendário', NULL), (69, 'Mestre da Guilda', NULL), (74, 'Veterano', NULL)
) AS v(id, title, item)
WHERE a.achievement_id = v.id;

-- Novas: 4 por atributo, árvore, arsenal, desafios, liga e secretas.
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type,
                                 requirement_value, rarity, icon, is_active, unlock_message, secret, hint, title_reward, item_reward)
SELECT v.* FROM (VALUES
    (101, 'Corpo Desperto',      'Chegue a Vigor 5.',      200, 50,   'ATTRIBUTE', 'ATTR_LEVEL_VIGOR', 5,  'COMMON',    NULL, true, '💪 Seu corpo começou a responder.', false, NULL, NULL, NULL),
    (102, 'Corpo Forte',         'Chegue a Vigor 10.',     600, 150,  'ATTRIBUTE', 'ATTR_LEVEL_VIGOR', 10, 'UNCOMMON',  NULL, true, '💪 Força de quem treina de verdade.', false, NULL, NULL, NULL),
    (103, 'Corpo de Aço',        'Chegue a Vigor 20.',     2000, 400, 'ATTRIBUTE', 'ATTR_LEVEL_VIGOR', 20, 'EPIC',      NULL, true, '💪 Poucos chegam tão longe.', false, NULL, NULL, NULL),
    (104, 'Titã',                'Chegue a Vigor 30.',     5000, 1000,'ATTRIBUTE', 'ATTR_LEVEL_VIGOR', 30, 'LEGENDARY', NULL, true, '💪 Um titã caminha entre nós.', false, NULL, 'Titã', NULL),
    (105, 'Mente Curiosa',       'Chegue a Intelecto 5.',  200, 50,   'ATTRIBUTE', 'ATTR_LEVEL_INTELLECT', 5,  'COMMON',    NULL, true, '📚 A curiosidade virou hábito.', false, NULL, NULL, NULL),
    (106, 'Mente Afiada',        'Chegue a Intelecto 10.', 600, 150,  'ATTRIBUTE', 'ATTR_LEVEL_INTELLECT', 10, 'UNCOMMON',  NULL, true, '📚 Cada estudo deixa a lâmina mais afiada.', false, NULL, NULL, NULL),
    (107, 'Erudito',             'Chegue a Intelecto 20.', 2000, 400, 'ATTRIBUTE', 'ATTR_LEVEL_INTELLECT', 20, 'EPIC',      NULL, true, '📚 A biblioteca já te conhece pelo nome.', false, NULL, NULL, NULL),
    (108, 'Sábio',               'Chegue a Intelecto 30.', 5000, 1000,'ATTRIBUTE', 'ATTR_LEVEL_INTELLECT', 30, 'LEGENDARY', NULL, true, '📚 Sabedoria de verdade.', false, NULL, 'Sábio', NULL),
    (109, 'Respiro Calmo',       'Chegue a Espírito 5.',   200, 50,   'ATTRIBUTE', 'ATTR_LEVEL_SPIRIT', 5,  'COMMON',    NULL, true, '🧘 Um momento de calma por dia.', false, NULL, NULL, NULL),
    (110, 'Mente Serena',        'Chegue a Espírito 10.',  600, 150,  'ATTRIBUTE', 'ATTR_LEVEL_SPIRIT', 10, 'UNCOMMON',  NULL, true, '🧘 A serenidade já é sua.', false, NULL, NULL, NULL),
    (111, 'Equilíbrio Interior', 'Chegue a Espírito 20.',  2000, 400, 'ATTRIBUTE', 'ATTR_LEVEL_SPIRIT', 20, 'EPIC',      NULL, true, '🧘 Nada te tira do eixo.', false, NULL, NULL, NULL),
    (112, 'Iluminado',           'Chegue a Espírito 30.',  5000, 1000,'ATTRIBUTE', 'ATTR_LEVEL_SPIRIT', 30, 'LEGENDARY', NULL, true, '🧘 Luz própria.', false, NULL, 'Iluminado', NULL),
    (113, 'Boa Companhia',       'Chegue a Carisma 5.',    200, 50,   'ATTRIBUTE', 'ATTR_LEVEL_CHARISMA', 5,  'COMMON',    NULL, true, '🤝 As pessoas gostam de estar perto.', false, NULL, NULL, NULL),
    (114, 'Ponte entre Pessoas', 'Chegue a Carisma 10.',   600, 150,  'ATTRIBUTE', 'ATTR_LEVEL_CHARISMA', 10, 'UNCOMMON',  NULL, true, '🤝 Você aproxima quem está em volta.', false, NULL, NULL, NULL),
    (115, 'Coração da Guilda',   'Chegue a Carisma 20.',   2000, 400, 'ATTRIBUTE', 'ATTR_LEVEL_CHARISMA', 20, 'EPIC',      NULL, true, '🤝 A guilda gira em torno de você.', false, NULL, NULL, NULL),
    (116, 'Diplomata',           'Chegue a Carisma 30.',   5000, 1000,'ATTRIBUTE', 'ATTR_LEVEL_CHARISMA', 30, 'LEGENDARY', NULL, true, '🤝 Laços que ninguém desfaz.', false, NULL, 'Diplomata', NULL),
    (117, 'Rotina em Pé',        'Chegue a Disciplina 5.', 200, 50,   'ATTRIBUTE', 'ATTR_LEVEL_DISCIPLINE', 5,  'COMMON',    NULL, true, '🛡️ A rotina ficou de pé.', false, NULL, NULL, NULL),
    (118, 'Organizado',          'Chegue a Disciplina 10.',600, 150,  'ATTRIBUTE', 'ATTR_LEVEL_DISCIPLINE', 10, 'UNCOMMON',  NULL, true, '🛡️ Tudo no lugar.', false, NULL, NULL, NULL),
    (119, 'Inabalável',          'Chegue a Disciplina 20.',2000, 400, 'ATTRIBUTE', 'ATTR_LEVEL_DISCIPLINE', 20, 'EPIC',      NULL, true, '🛡️ Chuva ou sol, você aparece.', false, NULL, NULL, NULL),
    (120, 'Muralha',             'Chegue a Disciplina 30.',5000, 1000,'ATTRIBUTE', 'ATTR_LEVEL_DISCIPLINE', 30, 'LEGENDARY', NULL, true, '🛡️ Uma muralha de constância.', false, NULL, 'Muralha', NULL),
    (121, 'Primeiro Galho',      'Aprenda a primeira habilidade da árvore.', 200, 50, 'SKILL', 'SKILLS_BOUGHT', 1, 'COMMON', NULL, true, '🌳 A árvore começou a crescer.', false, NULL, NULL, NULL),
    (122, 'Copa Frondosa',       'Aprenda 10 habilidades da árvore.', 1500, 300, 'SKILL', 'SKILLS_BOUGHT', 10, 'RARE', NULL, true, '🌳 Sua árvore já faz sombra.', false, NULL, NULL, NULL),
    (123, 'Primeira Peça',       'Ganhe ou compre seu primeiro equipamento.', 200, 50, 'ARMORY', 'ITEMS_OWNED', 1, 'COMMON', NULL, true, '⚔️ Agora sim, um aventureiro equipado.', false, NULL, NULL, NULL),
    (124, 'Colecionador do Arsenal', 'Tenha 20 equipamentos.', 2500, 500, 'ARMORY', 'ITEMS_OWNED', 20, 'EPIC', NULL, true, '⚔️ O arsenal está ficando pequeno.', false, NULL, 'Colecionador', NULL),
    (125, 'Armadura Completa',   'Equipe os 6 espaços ao mesmo tempo.', 800, 150, 'ARMORY', 'GEAR_SLOTS', 6, 'RARE', NULL, true, '⚔️ Da cabeça à aura.', false, NULL, NULL, NULL),
    (126, 'Primeiro Duelo',      'Vença um desafio contra um amigo.', 500, 100, 'SOCIAL', 'CHALLENGES_WON', 1, 'UNCOMMON', NULL, true, '⚔️ Vitória no duelo!', false, NULL, NULL, NULL),
    (127, 'Duelista',            'Vença 10 desafios.', 3000, 600, 'SOCIAL', 'CHALLENGES_WON', 10, 'EPIC', NULL, true, '⚔️ Ninguém quer te desafiar.', false, NULL, 'Duelista', 'espada_duelista'),
    (128, 'Subindo de Liga',     'Suba de divisão na liga.', 500, 100, 'SOCIAL', 'LEAGUE_PROMOTED', 1, 'UNCOMMON', NULL, true, '🏟️ Próxima divisão!', false, NULL, NULL, NULL),
    (129, 'Diamante',            'Chegue à liga Diamante.', 4000, 800, 'SOCIAL', 'LEAGUE_TIER', 4, 'LEGENDARY', NULL, true, '💎 O topo da liga.', false, NULL, 'Diamante', NULL),
    (130, 'Coruja',              'Conclua uma tarefa entre meia-noite e 4 da manhã.', 300, 50, 'SECRET', 'TASK_MIDNIGHT', 1, 'RARE', NULL, true, '🦉 Enquanto todos dormem...', true, 'Algo acontece de madrugada...', 'Coruja', NULL),
    (131, 'Ano Novo, Vida Nova', 'Conclua uma tarefa no dia 1º de janeiro.', 500, 100, 'SECRET', 'TASK_NEW_YEAR', 1, 'RARE', NULL, true, '🎆 Começou o ano fazendo!', true, 'Comece o ano com o pé direito.', NULL, NULL),
    (132, 'Fã Número Um',        'Mande 50 parabéns para amigos e colegas.', 1500, 300, 'SECRET', 'CHEERS_SENT', 50, 'EPIC', NULL, true, '👏 Quem apoia também evolui.', true, 'Torcer pelos outros conta.', 'Torcedor', NULL),
    (133, 'Volta Triunfal',      'Volte depois de 30 dias parado e mantenha 7 dias seguidos.', 2000, 400, 'SECRET', 'TRIUMPHANT_RETURN', 7, 'EPIC', NULL, true, '🔥 O herói voltou, e voltou para ficar.', true, 'Depois de uma longa ausência...', NULL, NULL)
) AS v(achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon,
       is_active, unlock_message, secret, hint, title_reward, item_reward)
ON CONFLICT (achievement_id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, xp_reward = EXCLUDED.xp_reward,
    points_reward = EXCLUDED.points_reward, category = EXCLUDED.category, requirement_type = EXCLUDED.requirement_type,
    requirement_value = EXCLUDED.requirement_value, rarity = EXCLUDED.rarity, unlock_message = EXCLUDED.unlock_message,
    secret = EXCLUDED.secret, hint = EXCLUDED.hint, title_reward = EXCLUDED.title_reward, item_reward = EXCLUDED.item_reward,
    updated_at = NOW();

SELECT setval(pg_get_serial_sequence('public.achievements', 'achievement_id'),
              GREATEST((SELECT MAX(achievement_id) FROM public.achievements), 1))
WHERE pg_get_serial_sequence('public.achievements', 'achievement_id') IS NOT NULL;

-- ------------------------------------------------------------
-- Quanto falta: um número por tipo de requisito
-- ------------------------------------------------------------

-- Dias com tarefa concluída, em ordem (base de pausas, voltas e dias ativos).
CREATE OR REPLACE FUNCTION game.activity_days(p_user_id integer) RETURNS SETOF date
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT DISTINCT t.completed_at::date FROM public.active_tasks t
WHERE t.user_id = p_user_id AND t.status = 'COMPLETED' AND t.completed_at IS NOT NULL
ORDER BY 1
$$;

-- Dias "perfeitos": havia tarefa marcada para o dia e todas foram concluídas.
CREATE OR REPLACE FUNCTION game.perfect_days(p_user_id integer) RETURNS SETOF date
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT t.due_date::date FROM public.active_tasks t
WHERE t.user_id = p_user_id AND t.due_date IS NOT NULL AND t.due_date::date <= CURRENT_DATE
GROUP BY 1 HAVING bool_and(t.status = 'COMPLETED')
ORDER BY 1
$$;

-- Maior sequência de dias seguidos de uma lista de datas.
CREATE OR REPLACE FUNCTION game.longest_run(p_days date[]) RETURNS integer
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT COALESCE(MAX(n), 0)::integer FROM (
    SELECT COUNT(*) AS n FROM (SELECT d, d - (ROW_NUMBER() OVER (ORDER BY d))::integer AS grp FROM unnest(p_days) d) x GROUP BY grp
) runs
$$;

CREATE OR REPLACE FUNCTION game.achievement_progress(p_user_id integer, p_type text) RETURNS integer
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v integer;
    v_days date[];
    v_back date;
BEGIN
    CASE
    WHEN p_type = 'TASK_COMPLETED' THEN
        SELECT COUNT(*) INTO v FROM active_tasks t WHERE t.user_id = p_user_id AND t.status = 'COMPLETED';
    WHEN p_type = 'LEVEL_REACHED' THEN
        SELECT COALESCE(u.current_level, 1) INTO v FROM users u WHERE u.user_id = p_user_id;
    WHEN p_type = 'XP_TOTAL' THEN
        SELECT COALESCE(u.current_xp, 0) INTO v FROM users u WHERE u.user_id = p_user_id;
    WHEN p_type = 'POINTS_EARNED' THEN
        SELECT COALESCE(SUM(ph.points_amount) FILTER (WHERE ph.transaction_type = 'EARNED'), 0) INTO v FROM points_history ph WHERE ph.user_id = p_user_id;
    WHEN p_type = 'STREAK_DAYS' THEN
        SELECT us.current_streak INTO v FROM user_streaks us WHERE us.user_id = p_user_id;
    WHEN p_type = 'STREAK_REBORN' THEN
        -- Perdeu uma sequência desse tamanho e já recomeçou outra.
        SELECT CASE WHEN us.current_streak >= 1 AND us.current_streak < us.longest_streak THEN us.longest_streak ELSE 0 END INTO v
        FROM user_streaks us WHERE us.user_id = p_user_id;
    WHEN p_type = 'STREAK_RECOVERED' THEN
        SELECT COUNT(*) INTO v FROM gold_history g WHERE g.user_id = p_user_id AND g.source = 'STREAK_RECOVERY';
    WHEN p_type = 'TASK_CREATED' THEN
        SELECT (SELECT COUNT(*) FROM active_tasks t WHERE t.user_id = p_user_id AND t.recurrent_task_id IS NULL)
             + (SELECT COUNT(*) FROM recurrent_tasks r WHERE r.user_id = p_user_id) INTO v;
    WHEN p_type = 'RECURRENT_CREATED' THEN
        SELECT COUNT(*) INTO v FROM recurrent_tasks r WHERE r.user_id = p_user_id;
    WHEN p_type = 'RECURRENT_ACTIVE' THEN
        SELECT COUNT(*) INTO v FROM recurrent_tasks r WHERE r.user_id = p_user_id AND r.is_active AND NOT r.is_archived;
    WHEN p_type = 'PLANNED_WEEK' THEN
        SELECT COUNT(DISTINCT t.due_date::date) INTO v FROM active_tasks t
        WHERE t.user_id = p_user_id AND t.due_date::date BETWEEN CURRENT_DATE AND CURRENT_DATE + 6;
    WHEN p_type = 'TASKS_IN_DAY' THEN
        SELECT COALESCE(MAX(n), 0) INTO v FROM (SELECT COUNT(*) AS n FROM active_tasks t
            WHERE t.user_id = p_user_id AND t.status = 'COMPLETED' GROUP BY t.completed_at::date) x;
    WHEN p_type = 'DAYS_ACTIVE' THEN
        SELECT COUNT(*) INTO v FROM game.activity_days(p_user_id);
    WHEN p_type = 'ALL_DAY_DONE' THEN
        SELECT COUNT(*) INTO v FROM game.perfect_days(p_user_id);
    WHEN p_type = 'PERFECT_DAYS_RUN' THEN
        v := game.longest_run(ARRAY(SELECT game.perfect_days(p_user_id)));
    WHEN p_type IN ('BREAKS', 'LONGEST_BREAK', 'TRIUMPHANT_RETURN') THEN
        v_days := ARRAY(SELECT game.activity_days(p_user_id));
        IF p_type = 'BREAKS' THEN
            -- Pausa: 3 dias ou mais sem concluir nada, e depois voltou.
            SELECT COUNT(*) INTO v FROM generate_subscripts(v_days, 1) i WHERE i > 1 AND v_days[i] - v_days[i - 1] > 3;
        ELSIF p_type = 'LONGEST_BREAK' THEN
            SELECT COALESCE(MAX(v_days[i] - v_days[i - 1] - 1), 0) INTO v FROM generate_subscripts(v_days, 1) i WHERE i > 1;
        ELSE
            -- Dias seguidos ativos logo depois da última pausa de 30 dias ou mais.
            SELECT MAX(v_days[i]) INTO v_back FROM generate_subscripts(v_days, 1) i WHERE i > 1 AND v_days[i] - v_days[i - 1] > 30;
            v := CASE WHEN v_back IS NULL THEN 0 ELSE game.longest_run(ARRAY(SELECT d FROM unnest(v_days) d WHERE d >= v_back)) END;
        END IF;
    WHEN p_type IN ('TASK_BEFORE_7', 'TASK_AFTER_22', 'TASK_MIDNIGHT', 'TASK_NEW_YEAR') THEN
        SELECT COUNT(*) INTO v FROM active_tasks t
        WHERE t.user_id = p_user_id AND t.status = 'COMPLETED' AND CASE p_type
            WHEN 'TASK_BEFORE_7' THEN t.completed_at::time < '07:00'
            WHEN 'TASK_AFTER_22' THEN t.completed_at::time >= '22:00'
            WHEN 'TASK_MIDNIGHT' THEN t.completed_at::time < '04:00'
            ELSE to_char(t.completed_at, 'MM-DD') = '01-01' END;
    WHEN p_type IN ('COMPLEX_DONE', 'SIMPLE_DONE', 'DIFFICULTY_KINDS') THEN
        SELECT CASE p_type WHEN 'DIFFICULTY_KINDS' THEN COUNT(DISTINCT w.weight_name)
                           ELSE COUNT(*) FILTER (WHERE w.weight_name = CASE p_type WHEN 'COMPLEX_DONE' THEN 'COMPLEX' ELSE 'SIMPLE' END) END
        INTO v FROM active_tasks t JOIN task_weights w ON w.weight_id = t.weight_id
        WHERE t.user_id = p_user_id AND t.status = 'COMPLETED';
    WHEN p_type = 'REWARD_PURCHASED' THEN
        SELECT COUNT(*) INTO v FROM user_rewards ur WHERE ur.user_id = p_user_id;
    WHEN p_type = 'TEAM_JOINED' THEN
        SELECT COUNT(*) INTO v FROM user_teams ut WHERE ut.user_id = p_user_id;
    WHEN p_type = 'TEAM_LEADER' THEN
        SELECT COUNT(*) INTO v FROM user_teams ut WHERE ut.user_id = p_user_id AND ut.role = 'LEADER';
    WHEN p_type = 'TEAM_MEMBERS' THEN
        SELECT COUNT(*) INTO v FROM user_teams ut
        WHERE ut.team_id = (SELECT l.team_id FROM user_teams l WHERE l.user_id = p_user_id AND l.role = 'LEADER' LIMIT 1);
    WHEN p_type = 'LEADER_BOSSES' THEN
        SELECT COUNT(*) INTO v FROM team_weeks w
        WHERE w.defeated_at IS NOT NULL AND w.team_id = (SELECT l.team_id FROM user_teams l WHERE l.user_id = p_user_id AND l.role = 'LEADER' LIMIT 1);
    WHEN p_type IN ('BOSS_FOUGHT', 'BOSS_DEFEATED', 'BOSS_KINDS', 'TEAM_MISSION') THEN
        SELECT CASE p_type
                 WHEN 'BOSS_FOUGHT' THEN COUNT(*) FILTER (WHERE tc.damage > 0)
                 WHEN 'BOSS_DEFEATED' THEN COUNT(*) FILTER (WHERE tc.damage > 0 AND w.defeated_at IS NOT NULL)
                 WHEN 'BOSS_KINDS' THEN COUNT(DISTINCT w.boss_name) FILTER (WHERE tc.damage > 0 AND w.defeated_at IS NOT NULL)
                 ELSE COUNT(*) FILTER (WHERE tc.tasks > 0 AND w.mission_done_at IS NOT NULL) END
        INTO v FROM team_contributions tc JOIN team_weeks w ON w.team_id = tc.team_id AND w.week_start = tc.week_start
        WHERE tc.user_id = p_user_id;
    WHEN p_type = 'CHEERS_SENT' THEN
        SELECT COUNT(*) INTO v FROM cheers c WHERE c.from_user = p_user_id;
    WHEN p_type = 'FEATURES_USED' THEN
        SELECT (EXISTS (SELECT 1 FROM characters x WHERE x.user_id = p_user_id))::integer
             + (EXISTS (SELECT 1 FROM user_skills x WHERE x.user_id = p_user_id))::integer
             + (EXISTS (SELECT 1 FROM user_items x WHERE x.user_id = p_user_id))::integer
             + (EXISTS (SELECT 1 FROM user_teams x WHERE x.user_id = p_user_id))::integer
             + (EXISTS (SELECT 1 FROM friendships x WHERE x.status = 'ACCEPTED' AND p_user_id IN (x.user_a, x.user_b)))::integer
             + (EXISTS (SELECT 1 FROM user_rewards x WHERE x.user_id = p_user_id))::integer
             + (EXISTS (SELECT 1 FROM recurrent_tasks x WHERE x.user_id = p_user_id))::integer
        INTO v;
    WHEN p_type LIKE 'ATTR_LEVEL_%' THEN
        SELECT l.level INTO v FROM game.attribute_level(COALESCE((SELECT ca.xp FROM character_attributes ca
            WHERE ca.user_id = p_user_id AND ca.attribute = substr(p_type, 12)), 0)) l;
    WHEN p_type = 'SKILLS_BOUGHT' THEN
        SELECT COUNT(*) INTO v FROM user_skills s WHERE s.user_id = p_user_id;
    WHEN p_type = 'ITEMS_OWNED' THEN
        SELECT COUNT(*) INTO v FROM user_items ui WHERE ui.user_id = p_user_id;
    WHEN p_type = 'GEAR_SLOTS' THEN
        SELECT COUNT(*) INTO v FROM characters c, jsonb_object_keys(COALESCE(c.appearance -> 'gear', '{}'::jsonb)) k WHERE c.user_id = p_user_id;
    WHEN p_type = 'CHALLENGES_WON' THEN
        SELECT COUNT(*) INTO v FROM challenges ch WHERE ch.status = 'DONE' AND ch.winner = p_user_id;
    WHEN p_type = 'LEAGUE_PROMOTED' THEN
        SELECT COUNT(*) INTO v FROM league_entries le WHERE le.user_id = p_user_id AND le.result = 'UP';
    WHEN p_type = 'LEAGUE_TIER' THEN
        SELECT MAX(array_position(game.league_tiers(), t)) INTO v FROM (
            SELECT lp.tier AS t FROM league_players lp WHERE lp.user_id = p_user_id
            UNION ALL SELECT le.tier FROM league_entries le WHERE le.user_id = p_user_id) x;
    ELSE
        RETURN NULL;
    END CASE;
    RETURN COALESCE(v, 0);
END
$$;

-- Item de conquista: entra no arsenal quando a conquista libera.
CREATE OR REPLACE FUNCTION game.achievement_item() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    PERFORM game.grant_item(NEW.user_id, a.item_reward) FROM public.achievements a
    WHERE a.achievement_id = NEW.achievement_id AND a.item_reward IS NOT NULL;
    RETURN NULL;
END
$$;
DROP TRIGGER IF EXISTS achievement_item ON public.user_achievements;
CREATE TRIGGER achievement_item AFTER INSERT ON public.user_achievements FOR EACH ROW EXECUTE FUNCTION game.achievement_item();

-- ------------------------------------------------------------
-- Liberar: mesma assinatura e mesmo retorno de antes; só a regra de quem libera mudou.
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
        FROM (SELECT DISTINCT a.requirement_type::text AS rt FROM public.achievements a WHERE a.is_active) t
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

-- A tela: libera o que já foi cumprido, mostra progresso de todas e esconde o texto das secretas.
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
        FROM (SELECT DISTINCT a.requirement_type::text AS rt FROM public.achievements a WHERE a.is_active) t
    ),
    ach AS (
        SELECT a.*, ua.achievement_id IS NOT NULL AS unlocked, ua.achieved_at AS at, COALESCE(ua.claimed, false) AS is_claimed,
               ua.claimed_at AS claimed_when, COALESCE(ua.notification_seen, false) AS seen,
               CASE WHEN p.v IS NULL THEN NULL ELSE LEAST(p.v, a.requirement_value) END AS cur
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
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dlu_authenticated') THEN
        GRANT EXECUTE ON FUNCTION api.achievements() TO dlu_authenticated;
    END IF;
END
$$;

-- ------------------------------------------------------------
-- Títulos: ficam em characters.appearance -> 'title', como os equipamentos
-- ------------------------------------------------------------

-- Editar a aparência não pode tirar equipamentos nem título.
CREATE OR REPLACE FUNCTION game.keep_gear() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT (NEW.appearance ? 'gear') AND OLD.appearance ? 'gear' THEN
        NEW.appearance := NEW.appearance || jsonb_build_object('gear', OLD.appearance -> 'gear');
    END IF;
    IF NOT (NEW.appearance ? 'title') AND OLD.appearance ? 'title' THEN
        NEW.appearance := NEW.appearance || jsonb_build_object('title', OLD.appearance -> 'title');
    END IF;
    RETURN NEW;
END
$$;

-- Usa um título de conquista já liberada; nulo tira o título.
CREATE OR REPLACE FUNCTION api.set_title(p_title text DEFAULT NULL)
    RETURNS TABLE(title text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    IF p_title IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.user_achievements ua JOIN public.achievements a ON a.achievement_id = ua.achievement_id
        WHERE ua.user_id = v_me AND a.title_reward = p_title) THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Esse título ainda não é seu.';
    END IF;
    UPDATE public.characters c
    SET appearance = CASE WHEN p_title IS NULL THEN c.appearance - 'title' ELSE c.appearance || jsonb_build_object('title', p_title) END,
        updated_at = NOW()
    WHERE c.user_id = v_me;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Crie o seu personagem primeiro.';
    END IF;
    RETURN QUERY SELECT p_title;
END
$$;

-- ------------------------------------------------------------
-- Recompensas da vida real que exigem nível de atributo
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.attribute_level_of(p_user_id integer, p_attribute text) RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT l.level FROM game.attribute_level(COALESCE((SELECT ca.xp FROM public.character_attributes ca
    WHERE ca.user_id = p_user_id AND ca.attribute = p_attribute), 0)) l
$$;

-- Resgatar antes da hora é recusado aqui, qualquer que seja o caminho do resgate.
CREATE OR REPLACE FUNCTION game.check_reward_attribute() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    r public.rewards%ROWTYPE;
BEGIN
    SELECT * INTO r FROM public.rewards x WHERE x.reward_id = NEW.reward_id;
    IF r.required_attribute IS NOT NULL AND game.attribute_level_of(NEW.user_id, r.required_attribute) < r.required_attribute_level THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = format('Essa recompensa libera com %s %s.',
            CASE r.required_attribute WHEN 'VIGOR' THEN 'Vigor' WHEN 'INTELLECT' THEN 'Intelecto' WHEN 'SPIRIT' THEN 'Espírito'
                                      WHEN 'CHARISMA' THEN 'Carisma' ELSE 'Disciplina' END, r.required_attribute_level);
    END IF;
    RETURN NEW;
END
$$;
DROP TRIGGER IF EXISTS check_reward_attribute ON public.user_rewards;
CREATE TRIGGER check_reward_attribute BEFORE INSERT ON public.user_rewards FOR EACH ROW EXECUTE FUNCTION game.check_reward_attribute();

-- Marca (ou tira, com nulo) o atributo exigido numa recompensa sua.
CREATE OR REPLACE FUNCTION api.set_reward_attribute(p_reward_id integer, p_attribute text DEFAULT NULL, p_level integer DEFAULT NULL)
    RETURNS TABLE(reward_id integer, required_attribute text, required_attribute_level integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    IF p_attribute IS NOT NULL AND (p_level IS NULL OR p_level NOT BETWEEN 1 AND 100
                                    OR p_attribute NOT IN ('VIGOR', 'INTELLECT', 'SPIRIT', 'CHARISMA', 'DISCIPLINE')) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Escolha um atributo e um nível de 1 a 100.';
    END IF;
    RETURN QUERY
    UPDATE public.rewards r
    SET required_attribute = p_attribute, required_attribute_level = CASE WHEN p_attribute IS NULL THEN NULL ELSE p_level END
    WHERE r.reward_id = p_reward_id AND r.user_id = v_me
    RETURNING r.reward_id, r.required_attribute, r.required_attribute_level;
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Só dá para mudar recompensas que você criou.';
    END IF;
END
$$;

-- Atributo exigido e seu nível atual, para a tela mostrar o cadeado e o progresso.
CREATE OR REPLACE FUNCTION api.reward_locks()
    RETURNS TABLE(reward_id integer, required_attribute text, required_attribute_level integer, current_level integer)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
SELECT r.reward_id, r.required_attribute, r.required_attribute_level, game.attribute_level_of(game.require_user(), r.required_attribute)
FROM public.rewards r
WHERE r.required_attribute IS NOT NULL AND (r.user_id IS NULL OR r.user_id = game.require_user())
$$;

REVOKE EXECUTE ON FUNCTION game.achievement_progress(integer, text), game.activity_days(integer), game.perfect_days(integer),
    game.attribute_level_of(integer, text) FROM PUBLIC;

NOTIFY pgrst, 'reload schema';

COMMIT;
