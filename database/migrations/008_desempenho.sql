-- ============================================================
-- Daily Level Up
-- 008: desempenho da árvore e do personagem
--
-- game.attribute_level somava de novo todos os níveis anteriores para cada um dos 100 níveis
-- (cerca de 5.000 contas por chamada), e a árvore chama a função centenas de vezes: a tela
-- passava de 7 s. Agora a soma é acumulada numa única passada, com o mesmo resultado.
-- Pode rodar mais de uma vez.
-- ============================================================

BEGIN;

CREATE OR REPLACE FUNCTION game.attribute_level(p_xp integer)
    RETURNS TABLE(level integer, level_xp integer, next_level_xp integer)
    LANGUAGE sql IMMUTABLE
    AS $$
WITH soma AS (
    -- XP total para chegar a cada nível: o nível n exige a soma de 20 × k^1,2 para k < n.
    SELECT k + 1 AS n, ROUND(SUM(20 * POWER(k, 1.2)) OVER (ORDER BY k))::integer AS xp
    FROM generate_series(1, 99) AS k
    UNION ALL
    SELECT 1, 0
),
tabela AS (
    SELECT n, xp, LEAD(xp) OVER (ORDER BY n) AS proximo FROM soma
)
SELECT n, GREATEST(p_xp, 0) - xp, proximo - xp
FROM tabela
WHERE xp <= GREATEST(p_xp, 0)
ORDER BY n DESC
LIMIT 1
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
