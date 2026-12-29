-- ============================================================
-- Daily Level Up
-- 014: arsenal (versão 1.4): loja, equipamentos e inventário
--
-- 34 itens em 6 espaços (elmo, peitoral, capa, arma, escudo, aura). Vêm da loja (ouro), da
-- patente, do nível de atributo, do baú do dia (chance) e de cada chefão derrotado com o time.
-- O que está equipado fica em characters.appearance -> 'gear' ({espaço: item}), e por isso
-- aparece em toda tela que já desenha o personagem, inclusive nos retratos da Jornada.
-- Alguns itens dão um pequeno bônus (+2 a +5%) num efeito da árvore; os itens equipados somam
-- até 10 por efeito, além do teto da árvore. Exige a 013. Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.equipment_items (
    item_key      TEXT    PRIMARY KEY,
    slot          TEXT    NOT NULL CHECK (slot IN ('elmo', 'peitoral', 'capa', 'arma', 'escudo', 'aura')),
    name          TEXT    NOT NULL,
    rarity        TEXT    NOT NULL CHECK (rarity IN ('COMUM', 'RARO', 'EPICO', 'LENDARIO')),
    source        TEXT    NOT NULL CHECK (source IN ('SHOP', 'RANK', 'ATTRIBUTE', 'CHEST', 'BOSS')),
    price         INTEGER CHECK (price > 0),
    req_rank      TEXT,
    req_attribute TEXT,
    req_level     INTEGER,
    boss_name     TEXT,
    effect        TEXT,
    effect_value  INTEGER NOT NULL DEFAULT 0 CHECK (effect_value BETWEEN 0 AND 5),
    sort          INTEGER NOT NULL DEFAULT 0,
    CHECK ((source = 'SHOP') = (price IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS public.user_items (
    user_id     INTEGER     NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    item_key    TEXT        NOT NULL REFERENCES public.equipment_items(item_key) ON DELETE CASCADE,
    acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    seen        BOOLEAN     NOT NULL DEFAULT false,
    PRIMARY KEY (user_id, item_key)
);

REVOKE ALL ON public.equipment_items, public.user_items FROM PUBLIC;
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dlu_authenticated', 'dlu_anon'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.equipment_items, public.user_items FROM %I', r);
        END IF;
    END LOOP;
END
$$;

-- O desenho de cada item fica em assets/js/character/equipment.js, pela mesma chave.
INSERT INTO public.equipment_items (item_key, slot, name, rarity, source, price, req_rank, req_attribute, req_level, boss_name, effect, effect_value, sort) VALUES
    ('capuz_marrom',    'elmo',     'Capuz de viajante',      'COMUM',    'SHOP',      40,  NULL, NULL, NULL, NULL, NULL, 0, 10),
    ('capuz_verde',     'elmo',     'Capuz do bosque',        'COMUM',    'SHOP',      60,  NULL, NULL, NULL, NULL, 'ATTR_XP_SPIRIT', 2, 11),
    ('elmo_ferro',      'elmo',     'Elmo de ferro',          'RARO',     'SHOP',      150, NULL, NULL, NULL, NULL, 'ATTR_XP_VIGOR', 3, 12),
    ('elmo_alado',      'elmo',     'Elmo alado',             'EPICO',    'RANK',      NULL, 'AVENTUREIRO', NULL, NULL, NULL, 'ATTR_XP_DISCIPLINE', 4, 13),
    ('coroa',           'elmo',     'Coroa do mestre',        'LENDARIO', 'RANK',      NULL, 'MESTRE', NULL, NULL, NULL, 'ATTR_XP_CHARISMA', 5, 14),
    ('chifres_dragao',  'elmo',     'Chifres do dragão',      'EPICO',    'BOSS',      NULL, NULL, NULL, NULL, 'Dragão da Procrastinação', 'ATTR_XP_VIGOR', 5, 15),

    ('gibao_couro',     'peitoral', 'Gibão de couro',         'COMUM',    'SHOP',      60,  NULL, NULL, NULL, NULL, 'ATTR_XP_VIGOR', 2, 20),
    ('manto_sabio',     'peitoral', 'Manto do sábio',         'RARO',     'SHOP',      160, NULL, NULL, NULL, NULL, 'ATTR_XP_INTELLECT', 3, 21),
    ('cota_malha',      'peitoral', 'Cota de malha',          'RARO',     'SHOP',      180, NULL, NULL, NULL, NULL, 'ATTR_XP_DISCIPLINE', 3, 22),
    ('armadura_ouro',   'peitoral', 'Armadura dourada',       'EPICO',    'RANK',      NULL, 'VETERANO', NULL, NULL, NULL, 'MISSION_GOLD', 5, 23),
    ('couraca_golem',   'peitoral', 'Couraça de pedra',       'EPICO',    'BOSS',      NULL, NULL, NULL, NULL, 'Golem da Preguiça', 'ATTR_XP_DISCIPLINE', 5, 24),

    ('capa_vermelha',   'capa',     'Capa vermelha',          'COMUM',    'SHOP',      80,  NULL, NULL, NULL, NULL, 'ATTR_XP_VIGOR', 2, 30),
    ('capa_azul',       'capa',     'Capa azul',              'COMUM',    'SHOP',      80,  NULL, NULL, NULL, NULL, 'ATTR_XP_INTELLECT', 2, 31),
    ('capa_verde',      'capa',     'Capa verde',             'COMUM',    'SHOP',      80,  NULL, NULL, NULL, NULL, 'ATTR_XP_SPIRIT', 2, 32),
    ('capa_roxa',       'capa',     'Capa do aprendiz',       'RARO',     'RANK',      NULL, 'APRENDIZ', NULL, NULL, NULL, 'ATTR_XP_SPIRIT', 3, 33),
    ('capa_dourada',    'capa',     'Capa dourada',           'EPICO',    'CHEST',     NULL, NULL, NULL, NULL, NULL, 'CHEST_GOLD', 5, 34),
    ('capa_lich',       'capa',     'Mortalha do lich',       'EPICO',    'BOSS',      NULL, NULL, NULL, NULL, 'Lich do Amanhã Eu Faço', 'ATTR_XP_INTELLECT', 5, 35),

    ('espada_madeira',  'arma',     'Espada de treino',       'COMUM',    'SHOP',      30,  NULL, NULL, NULL, NULL, NULL, 0, 40),
    ('espada_ferro',    'arma',     'Espada de ferro',        'RARO',     'SHOP',      140, NULL, NULL, NULL, NULL, 'ATTR_XP_VIGOR', 3, 41),
    ('cajado',          'arma',     'Cajado de carvalho',     'RARO',     'SHOP',      140, NULL, NULL, NULL, NULL, 'ATTR_XP_INTELLECT', 3, 42),
    ('espada_dourada',  'arma',     'Espada dourada',         'EPICO',    'CHEST',     NULL, NULL, NULL, NULL, NULL, 'EXPEDITION_GOLD', 5, 43),
    ('tridente_kraken', 'arma',     'Tridente do kraken',     'EPICO',    'BOSS',      NULL, NULL, NULL, NULL, 'Kraken do Celular', 'ATTR_XP_CHARISMA', 5, 44),
    ('espada_lendaria', 'arma',     'Lâmina da lenda',        'LENDARIO', 'RANK',      NULL, 'LENDA', NULL, NULL, NULL, 'ATTR_XP_DISCIPLINE', 5, 45),

    ('escudo_madeira',  'escudo',   'Escudo de madeira',      'COMUM',    'SHOP',      40,  NULL, NULL, NULL, NULL, NULL, 0, 50),
    ('livro',           'escudo',   'Grimório',               'RARO',     'SHOP',      120, NULL, NULL, NULL, NULL, 'ATTR_XP_INTELLECT', 3, 51),
    ('escudo_ferro',    'escudo',   'Escudo de ferro',        'RARO',     'SHOP',      150, NULL, NULL, NULL, NULL, 'ATTR_XP_DISCIPLINE', 3, 52),
    ('escudo_dourado',  'escudo',   'Escudo dourado',         'EPICO',    'CHEST',     NULL, NULL, NULL, NULL, NULL, 'MISSION_GOLD', 4, 53),
    ('escudo_hidra',    'escudo',   'Escudo de escamas',      'EPICO',    'BOSS',      NULL, NULL, NULL, NULL, 'Hidra das Distrações', 'ATTR_XP_SPIRIT', 5, 54),

    ('aura_vigor',      'aura',     'Aura do vigor',          'EPICO',    'ATTRIBUTE', NULL, NULL, 'VIGOR', 10, NULL, 'ATTR_XP_VIGOR', 5, 60),
    ('aura_intellect',  'aura',     'Aura do intelecto',      'EPICO',    'ATTRIBUTE', NULL, NULL, 'INTELLECT', 10, NULL, 'ATTR_XP_INTELLECT', 5, 61),
    ('aura_spirit',     'aura',     'Aura do espírito',       'EPICO',    'ATTRIBUTE', NULL, NULL, 'SPIRIT', 10, NULL, 'ATTR_XP_SPIRIT', 5, 62),
    ('aura_charisma',   'aura',     'Aura do carisma',        'EPICO',    'ATTRIBUTE', NULL, NULL, 'CHARISMA', 10, NULL, 'ATTR_XP_CHARISMA', 5, 63),
    ('aura_discipline', 'aura',     'Aura da disciplina',     'EPICO',    'ATTRIBUTE', NULL, NULL, 'DISCIPLINE', 10, NULL, 'ATTR_XP_DISCIPLINE', 5, 64),
    ('aura_quimera',    'aura',     'Névoa da quimera',       'EPICO',    'BOSS',      NULL, NULL, NULL, NULL, 'Quimera do Cansaço', 'CHEST_GOLD', 5, 65)
ON CONFLICT (item_key) DO UPDATE SET slot = EXCLUDED.slot, name = EXCLUDED.name, rarity = EXCLUDED.rarity, source = EXCLUDED.source,
    price = EXCLUDED.price, req_rank = EXCLUDED.req_rank, req_attribute = EXCLUDED.req_attribute, req_level = EXCLUDED.req_level,
    boss_name = EXCLUDED.boss_name, effect = EXCLUDED.effect, effect_value = EXCLUDED.effect_value, sort = EXCLUDED.sort;

ALTER TABLE public.hero_journal DROP CONSTRAINT IF EXISTS hero_journal_kind_check;
ALTER TABLE public.hero_journal ADD CONSTRAINT hero_journal_kind_check
    CHECK (kind IN ('ACCOUNT', 'CHARACTER', 'LEVEL', 'RANK', 'ATTRIBUTE', 'STREAK', 'ACHIEVEMENT', 'SKILL',
                    'REWARD', 'RECOVERY', 'COMEBACK', 'TEAM', 'BOSS', 'CHALLENGE', 'LEAGUE', 'RANKING', 'ITEM'));

-- ------------------------------------------------------------
-- Ganhar itens
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.grant_item(p_user_id integer, p_item_key text) RETURNS boolean
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    INSERT INTO public.user_items (user_id, item_key) VALUES (p_user_id, p_item_key) ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RETURN false; END IF;
    PERFORM game.journal(p_user_id, 'ITEM', p_item_key, 'Ganhou ' || (SELECT i.name FROM public.equipment_items i WHERE i.item_key = p_item_key));
    RETURN true;
END
$$;

CREATE OR REPLACE FUNCTION game.rank_index(p_rank text) RETURNS integer
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT array_position(ARRAY['NOVATO', 'APRENDIZ', 'AVENTUREIRO', 'VETERANO', 'MESTRE', 'LENDA'], p_rank) $$;

-- Itens de patente e de atributo que a pessoa já alcançou.
-- shortcut: libera ao abrir o arsenal, não no instante em que sobe; ligar a um gatilho se quiserem aviso na hora.
CREATE OR REPLACE FUNCTION game.unlock_items(p_user_id integer) RETURNS void
    LANGUAGE sql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
SELECT game.grant_item(p_user_id, i.item_key)
FROM public.equipment_items i
LEFT JOIN public.users u ON u.user_id = p_user_id
LEFT JOIN public.character_attributes ca ON ca.user_id = p_user_id AND ca.attribute = i.req_attribute
WHERE (i.source = 'RANK' AND game.rank_index(game.rank_for_level(COALESCE(u.current_level, 1))) >= game.rank_index(i.req_rank))
   OR (i.source = 'ATTRIBUTE' AND (SELECT l.level FROM game.attribute_level(COALESCE(ca.xp, 0)) l) >= i.req_level)
$$;

-- Baú do dia: chance de um item do baú que a pessoa ainda não tem.
CREATE OR REPLACE FUNCTION game.chest_item() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
DECLARE
    v_key text;
BEGIN
    IF random() >= COALESCE(NULLIF(current_setting('dlu.chest_item_chance', true), '')::numeric, 0.15) THEN RETURN NULL; END IF;
    SELECT i.item_key INTO v_key FROM public.equipment_items i
    WHERE i.source = 'CHEST' AND NOT EXISTS (SELECT 1 FROM public.user_items ui WHERE ui.user_id = NEW.user_id AND ui.item_key = i.item_key)
    ORDER BY random() LIMIT 1;
    IF v_key IS NOT NULL THEN PERFORM game.grant_item(NEW.user_id, v_key); END IF;
    RETURN NULL;
END
$$;
DROP TRIGGER IF EXISTS chest_item ON public.daily_chests;
CREATE TRIGGER chest_item AFTER INSERT ON public.daily_chests FOR EACH ROW EXECUTE FUNCTION game.chest_item();

-- Chefão derrotado: o item dele para todos que deram dano naquela semana.
CREATE OR REPLACE FUNCTION game.boss_item() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'game', 'pg_temp'
    AS $$
BEGIN
    PERFORM game.grant_item(tc.user_id, i.item_key)
    FROM public.team_contributions tc
    JOIN public.equipment_items i ON i.source = 'BOSS' AND i.boss_name = NEW.boss_name
    WHERE tc.team_id = NEW.team_id AND tc.week_start = NEW.week_start AND tc.damage > 0;
    RETURN NULL;
END
$$;
DROP TRIGGER IF EXISTS boss_item ON public.team_weeks;
CREATE TRIGGER boss_item AFTER UPDATE OF defeated_at ON public.team_weeks
    FOR EACH ROW WHEN (OLD.defeated_at IS NULL AND NEW.defeated_at IS NOT NULL) EXECUTE FUNCTION game.boss_item();

-- ------------------------------------------------------------
-- Bônus dos itens equipados
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION game.gear_bonus(p_user_id integer, p_effect text) RETURNS numeric
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
SELECT LEAST(COALESCE(SUM(i.effect_value), 0), 10)
FROM public.characters c
CROSS JOIN LATERAL jsonb_each_text(COALESCE(c.appearance -> 'gear', '{}'::jsonb)) g
JOIN public.equipment_items i ON i.item_key = g.value AND i.slot = g.key
WHERE c.user_id = p_user_id AND i.effect = p_effect
$$;

-- Árvore (com o teto dela) + itens equipados (até 10). Todo cálculo de bônus já passa por aqui.
CREATE OR REPLACE FUNCTION game.skill_bonus(p_user_id integer, p_effect text) RETURNS numeric
    LANGUAGE sql STABLE
    AS $$
SELECT LEAST(COALESCE(SUM(n.effect_value), 0), game.skill_bonus_cap(p_effect)) + game.gear_bonus(p_user_id, p_effect)
FROM public.user_skills s
JOIN public.skill_nodes n ON n.node_key = s.node_key
WHERE s.user_id = p_user_id AND n.effect = p_effect
$$;

-- Editar a aparência (api.update_character) não pode tirar os equipamentos.
CREATE OR REPLACE FUNCTION game.keep_gear() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NOT (NEW.appearance ? 'gear') AND OLD.appearance ? 'gear' THEN
        NEW.appearance := NEW.appearance || jsonb_build_object('gear', OLD.appearance -> 'gear');
    END IF;
    RETURN NEW;
END
$$;
DROP TRIGGER IF EXISTS keep_gear ON public.characters;
CREATE TRIGGER keep_gear BEFORE UPDATE OF appearance ON public.characters FOR EACH ROW EXECUTE FUNCTION game.keep_gear();

-- ------------------------------------------------------------
-- API
-- ------------------------------------------------------------

-- Catálogo inteiro, do ponto de vista de quem pergunta. Abrir marca os itens novos como vistos.
CREATE OR REPLACE FUNCTION api.armory()
    RETURNS TABLE(gold integer, gear jsonb, items jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_items jsonb;
BEGIN
    PERFORM game.unlock_items(v_me);
    PERFORM game.ensure_gold(v_me);
    SELECT jsonb_agg(jsonb_build_object(
               'key', i.item_key, 'slot', i.slot, 'name', i.name, 'rarity', i.rarity, 'source', i.source,
               'price', i.price, 'req_rank', i.req_rank, 'req_attribute', i.req_attribute, 'req_level', i.req_level,
               'boss_name', i.boss_name, 'effect', i.effect, 'effect_value', i.effect_value,
               'owned', ui.item_key IS NOT NULL, 'new', ui.item_key IS NOT NULL AND NOT ui.seen) ORDER BY i.sort)
    INTO v_items
    FROM public.equipment_items i
    LEFT JOIN public.user_items ui ON ui.user_id = v_me AND ui.item_key = i.item_key;
    UPDATE public.user_items ui SET seen = true WHERE ui.user_id = v_me AND NOT ui.seen;

    RETURN QUERY
    SELECT (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_me),
           COALESCE((SELECT c.appearance -> 'gear' FROM public.characters c WHERE c.user_id = v_me), '{}'::jsonb),
           v_items;
END
$$;

CREATE OR REPLACE FUNCTION api.buy_item(p_item_key text)
    RETURNS TABLE(item_key text, gold integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
    v_item public.equipment_items%ROWTYPE;
BEGIN
    SELECT * INTO v_item FROM public.equipment_items i WHERE i.item_key = p_item_key AND i.source = 'SHOP';
    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Esse item não está à venda.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_items ui WHERE ui.user_id = v_me AND ui.item_key = p_item_key) THEN
        RAISE EXCEPTION USING ERRCODE = '23505', MESSAGE = 'Você já tem esse item.';
    END IF;
    PERFORM game.ensure_gold(v_me);
    IF (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_me FOR UPDATE) < v_item.price THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Ouro insuficiente.';
    END IF;
    PERFORM game.add_gold(v_me, -v_item.price, 'SHOP', 'Comprou ' || v_item.name);
    INSERT INTO public.user_items (user_id, item_key, seen) VALUES (v_me, p_item_key, true);
    RETURN QUERY SELECT p_item_key, (SELECT g.gold FROM public.user_gold g WHERE g.user_id = v_me);
END
$$;

-- Equipa um item seu no espaço dele; p_item_key nulo esvazia o espaço.
CREATE OR REPLACE FUNCTION api.equip(p_slot text, p_item_key text DEFAULT NULL)
    RETURNS TABLE(gear jsonb)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth', 'game'
    AS $$
DECLARE
    v_me integer := game.require_user();
BEGIN
    IF p_slot NOT IN ('elmo', 'peitoral', 'capa', 'arma', 'escudo', 'aura') THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Espaço desconhecido.';
    END IF;
    IF p_item_key IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.user_items ui JOIN public.equipment_items i ON i.item_key = ui.item_key
        WHERE ui.user_id = v_me AND ui.item_key = p_item_key AND i.slot = p_slot) THEN
        RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Você não tem esse item para esse espaço.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.characters c WHERE c.user_id = v_me) THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'Crie o seu personagem primeiro.';
    END IF;

    RETURN QUERY
    UPDATE public.characters c
    SET appearance = jsonb_set(c.appearance, '{gear}',
            CASE WHEN p_item_key IS NULL THEN COALESCE(c.appearance -> 'gear', '{}'::jsonb) - p_slot
                 ELSE COALESCE(c.appearance -> 'gear', '{}'::jsonb) || jsonb_build_object(p_slot, p_item_key) END),
        updated_at = NOW()
    WHERE c.user_id = v_me
    RETURNING c.appearance -> 'gear';
END
$$;

REVOKE EXECUTE ON FUNCTION game.grant_item(integer, text), game.unlock_items(integer) FROM PUBLIC;

NOTIFY pgrst, 'reload schema';

COMMIT;
