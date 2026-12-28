-- ============================================================
-- Daily Level Up
-- Dados de configuração do jogo (retrato de 18/12/2026)
--
-- Níveis, pesos das tarefas, conquistas, títulos, bônus de sequência, chefões e missões de
-- time. Sem dados de usuários. NÃO rode na VPS: serve para montar um banco de teste com
-- 001_base.sql (ver tests/db).
-- ============================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.10 (Debian 17.10-1.pgdg13+1)
-- Dumped by pg_dump version 17.10 (Debian 17.10-1.pgdg13+1)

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
-- Data for Name: achievements; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (1, 'Primeiro Passo', 'Complete sua primeira missão.', 50, 10, 'TASK', 'TASK_COMPLETED', 1, 'COMMON', 'first_step.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 08:58:52.545756', '🔥 A chama da sua jornada foi acesa! Você completou sua primeira missão e deu o primeiro passo rumo à evolução.', 1);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (9, 'Chama Inicial', 'Mantenha uma sequência de 5 dias.', 200, 50, 'STREAK', 'STREAK_DAYS', 5, 'COMMON', 'fire_small.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '🔥 Uma pequena chama nasceu! Sua consistência começou a forjar um novo hábito.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (2, 'Recruta da Guilda', 'Crie sua primeira tarefa recorrente.', 100, 20, 'PLANNING', 'TASK_CREATED', 1, 'COMMON', 'guild_recruit.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '📜 A Guilda reconhece sua iniciativa! Você criou sua primeira missão recorrente e começou a construir sua própria rotina de evolução.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (3, 'Aventureiro Iniciante', 'Complete 5 tarefas.', 100, 25, 'TASK', 'TASK_COMPLETED', 5, 'COMMON', 'beginner.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⚔️ Pequenas vitórias constroem grandes heróis! Você completou suas primeiras 5 missões.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (4, 'Primeiro Combo', 'Complete 3 tarefas no mesmo dia.', 150, 30, 'TASK', 'CUSTOM', 3, 'COMMON', 'combo.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🔥 Combo realizado! Três missões concluídas no mesmo dia mostram que sua determinação está crescendo.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (5, 'Dia Produtivo', 'Complete todas as tarefas do dia.', 200, 50, 'TASK', 'CUSTOM', 100, 'UNCOMMON', 'productive_day.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🏆 Um dia digno de um verdadeiro aventureiro! Você concluiu todas as missões planejadas para hoje.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (6, 'Primeiro Nível', 'Alcance o nível 2.', 100, 20, 'XP', 'LEVEL_REACHED', 2, 'COMMON', 'level_up.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⬆️ Seu poder aumentou! Você alcançou o nível 2 e sua jornada acaba de começar.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (8, 'Começando a Jornada', 'Use o sistema por 7 dias.', 300, 100, 'SPECIAL', 'CUSTOM', 7, 'UNCOMMON', 'journey.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🗺️ Sua jornada foi oficialmente registrada na Guilda. Você já faz parte desta aventura há 7 dias.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (16, 'Primeiro Monstro Derrotado', 'Complete 10 tarefas.', 300, 50, 'TASK', 'TASK_COMPLETED', 10, 'COMMON', 'monster1.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⚔️ Seu primeiro grande desafio foi vencido! Dez missões completadas e novos desafios aguardam.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (17, 'Caçador de Missões', 'Complete 50 tarefas.', 700, 150, 'TASK', 'TASK_COMPLETED', 50, 'UNCOMMON', 'hunter.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🏹 Você se tornou um caçador de missões! Cinquenta objetivos concluídos.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (18, 'Guerreiro Produtivo', 'Complete 100 tarefas.', 1500, 300, 'TASK', 'TASK_COMPLETED', 100, 'RARE', 'warrior.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⚔️ Centenas de batalhas vencidas moldaram seu caminho. Você é oficialmente um guerreiro produtivo.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (19, 'Veterano da Guilda', 'Complete 250 tarefas.', 3000, 500, 'TASK', 'TASK_COMPLETED', 250, 'RARE', 'veteran.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🛡️ Sua experiência impressiona até os veteranos da Guilda. Duzentas e cinquenta missões concluídas.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (20, 'Herói da Rotina', 'Complete 500 tarefas.', 6000, 1000, 'TASK', 'TASK_COMPLETED', 500, 'EPIC', 'hero.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🏆 Seu nome começa a ser lembrado entre os grandes aventureiros. Quinhentas missões realizadas.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (21, 'Mestre das Missões', 'Complete 1000 tarefas.', 12000, 3000, 'TASK', 'TASK_COMPLETED', 1000, 'EPIC', 'master_task.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '📚 Mil missões concluídas! Você domina a arte da execução e planejamento.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (22, 'Lenda Viva', 'Complete 5000 tarefas.', 50000, 10000, 'TASK', 'TASK_COMPLETED', 5000, 'LEGENDARY', 'living_legend.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🌟 Uma lenda nasceu. Cinco mil missões completadas mostram uma dedicação extraordinária.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (23, 'Aprendiz', 'Acumule 1000 XP.', 100, 50, 'XP', 'XP_TOTAL', 1000, 'COMMON', 'apprentice.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '✨ Sua experiência cresce! Você acumulou conhecimento suficiente para deixar de ser um iniciante.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (24, 'Aventureiro', 'Acumule 5000 XP.', 500, 100, 'XP', 'XP_TOTAL', 5000, 'UNCOMMON', 'adventurer.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⚔️ Sua jornada evoluiu. Você já possui experiência digna de um aventureiro.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (25, 'Guerreiro', 'Acumule 10000 XP.', 1000, 200, 'XP', 'XP_TOTAL', 10000, 'RARE', 'fighter.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🛡️ Você alcançou o caminho dos guerreiros. Seu progresso é reconhecido pela Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (26, 'Elite', 'Acumule 25000 XP.', 2500, 500, 'XP', 'XP_TOTAL', 25000, 'RARE', 'elite.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '💎 Poucos chegam neste estágio. Sua evolução alcançou um novo patamar.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (27, 'Mestre', 'Acumule 50000 XP.', 5000, 1000, 'XP', 'XP_TOTAL', 50000, 'EPIC', 'master.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '👑 Seu conhecimento e disciplina transformaram você em um verdadeiro mestre.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (28, 'Grão Mestre', 'Acumule 100000 XP.', 10000, 3000, 'XP', 'XP_TOTAL', 100000, 'LEGENDARY', 'grand_master.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🌌 Uma conquista reservada aos grandes. Você alcançou o título de Grão Mestre.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (29, 'Planejador', 'Crie 5 tarefas.', 300, 50, 'PLANNING', 'TASK_CREATED', 5, 'COMMON', 'planner.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '📋 Organização é poder! Você começou a dominar a arte do planejamento.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (30, 'Estrategista', 'Crie 20 tarefas.', 800, 150, 'PLANNING', 'TASK_CREATED', 20, 'UNCOMMON', 'strategist.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🧠 Estratégia e execução caminham juntas. Sua capacidade de planejar evoluiu.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (31, 'Arquiteto da Rotina', 'Crie 50 tarefas.', 2000, 500, 'PLANNING', 'TASK_CREATED', 50, 'RARE', 'architect.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🏰 Você construiu uma verdadeira arquitetura de hábitos e objetivos.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (32, 'Mestre do Planejamento', 'Tenha 10 tarefas recorrentes ativas.', 3000, 500, 'PLANNING', 'CUSTOM', 10, 'EPIC', 'planning_master.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '📜 Sua rotina está sob controle. Você se tornou um mestre do planejamento.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (33, 'Retorno do Herói', 'Volte ao sistema após uma pausa.', 500, 100, 'SPECIAL', 'CUSTOM', 1, 'UNCOMMON', 'return.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🔥 Heróis também precisam descansar. O importante é retornar à batalha.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (34, 'Ressurgimento', 'Retorne após 30 dias parado.', 1500, 300, 'SPECIAL', 'CUSTOM', 30, 'RARE', 'phoenix.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🦅 Como uma fênix, você voltou mais forte após um longo período afastado.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (35, 'Fênix', 'Recupere uma sequência perdida.', 2500, 500, 'SPECIAL', 'CUSTOM', 1, 'EPIC', 'phoenix_fire.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🔥 A chama que parecia apagada voltou a brilhar. Você recuperou sua sequência.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (36, 'Primeiro Companheiro', 'Entre em uma guilda.', 300, 50, 'SOCIAL', 'TEAM_JOINED', 1, 'COMMON', 'friend.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🤝 Nenhum herói caminha sozinho. Você encontrou seus primeiros companheiros.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (37, 'Fundador da Guilda', 'Crie uma guilda.', 1000, 200, 'SOCIAL', 'CUSTOM', 1, 'RARE', 'founder.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🏰 Uma nova Guilda nasceu sob sua liderança. Seu legado começou.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (38, 'Líder Natural', 'Tenha 5 membros na guilda.', 3000, 500, 'SOCIAL', 'CUSTOM', 5, 'EPIC', 'leader.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '👑 Sua liderança inspira outros aventureiros. A Guilda reconhece seu comando.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (39, 'Primeiro Combate', 'Participe de uma batalha contra chefe.', 500, 100, 'BOSS', 'CUSTOM', 1, 'COMMON', 'battle.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⚔️ O combate começou! Você encarou seu primeiro grande desafio.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (40, 'Matador de Monstros', 'Derrote seu primeiro chefe.', 1500, 300, 'BOSS', 'BOSS_DEFEATED', 1, 'RARE', 'monster_slayer.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🐉 Um monstro caiu diante da sua força. Sua primeira vitória épica foi conquistada.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (41, 'Caçador Elite', 'Derrote 10 chefes.', 5000, 1000, 'BOSS', 'BOSS_DEFEATED', 10, 'EPIC', 'elite_hunter.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '⚔️ Dez inimigos derrotados! Seu nome começa a ecoar pelos salões da Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (42, 'Lenda da Guilda', 'Derrote um chefe lendário.', 15000, 5000, 'BOSS', 'BOSS_DEFEATED', 1, 'LEGENDARY', 'guild_legend.png', true, '2026-07-22 10:58:29.353503', '2026-07-22 10:58:29.353503', '🐲 Apenas os maiores aventureiros chegam aqui. Um chefe lendário foi derrotado.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (43, 'Executor Implacável', 'Complete 10 tarefas em um único dia.', 500, 100, 'TASK', 'CUSTOM', 10, 'RARE', 'executor.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '⚔️ Um verdadeiro dia de batalha! Você concluiu 10 missões em apenas um dia. Sua produtividade impressiona a Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (44, 'Semana Perfeita', 'Complete todas as tarefas planejadas durante uma semana.', 1000, 200, 'STREAK', 'CUSTOM', 7, 'EPIC', 'perfect_week.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🏆 Uma semana sem falhas! Sua disciplina alcançou um novo nível.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (45, 'Mestre da Manhã', 'Complete uma tarefa antes das 07:00.', 300, 50, 'SPECIAL', 'CUSTOM', 1, 'UNCOMMON', 'morning_master.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🌅 Enquanto o mundo ainda desperta, você já está evoluindo. A Guilda reconhece sua iniciativa.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (46, 'Guardião da Noite', 'Complete uma tarefa depois das 22:00.', 300, 50, 'SPECIAL', 'CUSTOM', 1, 'UNCOMMON', 'night_guardian.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🌙 Mesmo nas últimas horas do dia, sua determinação permanece ativa.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (47, 'Ritual Completo', 'Complete todas as tarefas diárias por 30 dias.', 5000, 1000, 'STREAK', 'CUSTOM', 30, 'LEGENDARY', 'ritual.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🔮 Trinta dias seguindo seu ritual. Sua rotina agora é uma poderosa habilidade.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (48, 'Desafiador', 'Complete sua primeira tarefa complexa.', 500, 100, 'DIFFICULTY', 'CUSTOM', 1, 'UNCOMMON', 'challenger.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🗡️ Você enfrentou um desafio maior e provou que está preparado para evoluir.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (49, 'Quebrador de Barreiras', 'Complete 25 tarefas complexas.', 3000, 500, 'DIFFICULTY', 'CUSTOM', 25, 'RARE', 'barrier_breaker.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '💥 Grandes desafios criam grandes aventureiros. Vinte e cinco missões difíceis foram vencidas.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (50, 'Sem Medo', 'Complete 100 tarefas complexas.', 10000, 2000, 'DIFFICULTY', 'CUSTOM', 100, 'EPIC', 'fearless.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🐺 O medo não controla mais sua jornada. Cem desafios foram superados.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (51, 'Rei das Pequenas Vitórias', 'Complete 100 tarefas simples.', 1000, 200, 'DIFFICULTY', 'CUSTOM', 100, 'UNCOMMON', 'small_wins.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🌱 Pequenas ações criam grandes mudanças. Você domina a arte da consistência.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (52, 'Equilíbrio Perfeito', 'Complete tarefas simples, moderadas e complexas.', 2000, 500, 'DIFFICULTY', 'CUSTOM', 3, 'RARE', 'balance.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '⚖️ Um verdadeiro aventureiro sabe equilibrar todos os tipos de desafios.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (53, 'Primeiro Tesouro', 'Ganhe 500 moedas.', 300, 100, 'POINTS', 'POINTS_EARNED', 500, 'COMMON', 'treasure.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '💰 Seu primeiro tesouro foi conquistado. Continue acumulando riquezas.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (54, 'Colecionador', 'Ganhe 5000 moedas.', 1000, 300, 'POINTS', 'POINTS_EARNED', 5000, 'RARE', 'collector.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '💎 Sua coleção de moedas começa a impressionar a Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (55, 'Banqueiro da Guilda', 'Acumule 10000 moedas.', 3000, 1000, 'POINTS', 'POINTS_EARNED', 10000, 'EPIC', 'banker.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🏦 Sua riqueza cresceu. Você se tornou um dos grandes acumuladores da Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (56, 'Primeira Compra', 'Compre sua primeira recompensa.', 300, 50, 'POINTS', 'REWARD_PURCHASED', 1, 'COMMON', 'first_purchase.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🎁 Você trocou seus esforços por uma recompensa merecida.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (57, 'Consumidor Consciente', 'Compre 5 recompensas.', 1000, 200, 'POINTS', 'REWARD_PURCHASED', 5, 'UNCOMMON', 'smart_buyer.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🛒 Você aprendeu a transformar progresso em conquistas reais.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (58, 'Nível 5', 'Alcance o nível 5.', 500, 100, 'XP', 'LEVEL_REACHED', 5, 'COMMON', 'level5.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '⭐ Sua experiência cresce! Você alcançou um novo patamar.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (59, 'Nível 10', 'Alcance o nível 10.', 1500, 300, 'XP', 'LEVEL_REACHED', 10, 'UNCOMMON', 'level10.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '⚔️ Dez níveis conquistados. Sua jornada começa a ficar lendária.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (60, 'Nível 25', 'Alcance o nível 25.', 5000, 1000, 'XP', 'LEVEL_REACHED', 25, 'EPIC', 'level25.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '👑 Poucos aventureiros chegam tão longe. Seu poder é reconhecido.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (61, 'Nível 50', 'Alcance o nível 50.', 20000, 5000, 'XP', 'LEVEL_REACHED', 50, 'LEGENDARY', 'level50.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🌟 Um verdadeiro mestre da evolução alcançou o nível máximo da jornada.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (62, 'Criador de Missões', 'Crie 100 tarefas.', 2000, 500, 'PLANNING', 'TASK_CREATED', 100, 'RARE', 'quest_creator.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '📜 Você não apenas cumpre missões, você cria sua própria jornada.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (63, 'Rotina Blindada', 'Tenha 20 tarefas recorrentes ativas.', 3000, 700, 'PLANNING', 'CUSTOM', 20, 'EPIC', 'fortified_routine.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🏰 Sua rotina foi construída como uma fortaleza.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (64, 'Preparado para Tudo', 'Planeje tarefas para todos os dias da semana.', 1500, 300, 'PLANNING', 'CUSTOM', 7, 'RARE', 'prepared.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🗺️ Um verdadeiro estrategista sempre está preparado.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (65, 'Nunca Desista', 'Retome sua jornada 5 vezes após pausas.', 3000, 500, 'SPECIAL', 'CUSTOM', 5, 'EPIC', 'never_quit.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🔥 Cair faz parte da jornada. O verdadeiro herói é aquele que retorna.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (66, 'Renascimento', 'Recomece após perder uma sequência de 30 dias.', 5000, 1000, 'SPECIAL', 'CUSTOM', 30, 'LEGENDARY', 'rebirth.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🦅 Das cinzas nasce uma nova força. Sua determinação venceu o fracasso.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (67, 'Espírito de Equipe', 'Complete uma missão em grupo.', 1000, 200, 'SOCIAL', 'CUSTOM', 1, 'UNCOMMON', 'teamwork.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🤝 Grandes feitos são realizados por grandes equipes.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (68, 'Companheiro Leal', 'Ajude um membro da guilda.', 1000, 200, 'SOCIAL', 'CUSTOM', 1, 'UNCOMMON', 'loyal_friend.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🛡️ Sua ajuda fortaleceu outro aventureiro.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (69, 'Mestre da Guilda', 'Lidere uma guilda nível 10.', 10000, 3000, 'SOCIAL', 'CUSTOM', 10, 'LEGENDARY', 'guild_master.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '👑 Seu nome será lembrado nos salões da Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (70, 'Velocista', 'Complete uma tarefa em menos de 1 minuto.', 500, 100, 'SPECIAL', 'CUSTOM', 1, 'RARE', 'speedster.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '⚡ Rápido e eficiente! Sua velocidade surpreendeu a Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (71, 'Máquina de Produção', 'Complete 20 tarefas em um dia.', 5000, 1000, 'SPECIAL', 'CUSTOM', 20, 'LEGENDARY', 'machine.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🤖 Você operou em nível extraordinário. Uma verdadeira máquina de produtividade.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (72, 'Primeira Semana', 'Use o sistema por 7 dias.', 500, 100, 'SPECIAL', 'CUSTOM', 7, 'COMMON', 'first_week.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '📅 Uma semana concluída! Sua jornada está oficialmente em andamento.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (73, 'Explorador', 'Use todas as funcionalidades principais.', 2000, 500, 'SPECIAL', 'CUSTOM', 1, 'EPIC', 'explorer.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🧭 Você explorou todos os caminhos disponíveis da Guilda.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (74, 'Veterano', 'Use o sistema por 180 dias.', 10000, 3000, 'SPECIAL', 'CUSTOM', 180, 'LEGENDARY', 'veteran_user.png', true, '2026-07-22 11:02:39.22925', '2026-07-22 11:02:39.22925', '🏆 Centenas de dias de evolução transformaram você em um verdadeiro veterano.', 0);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (10, 'Fogo Constante', 'Mantenha uma sequência de 7 dias.', 500, 100, 'STREAK', 'STREAK_DAYS', 7, 'UNCOMMON', 'fire_medium.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '🔥🔥 Sua chama permanece acesa! Sete dias de dedicação provaram sua força de vontade.', 1);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (11, 'Força de Vontade', 'Mantenha uma sequência de 14 dias.', 1000, 200, 'STREAK', 'STREAK_DAYS', 14, 'RARE', 'willpower.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '⚔️ Sua determinação supera obstáculos. Duas semanas mantendo o ritmo são dignas de um guerreiro.', 1);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (12, 'Disciplina de Ferro', 'Mantenha uma sequência de 30 dias.', 2500, 500, 'STREAK', 'STREAK_DAYS', 30, 'EPIC', 'iron_discipline.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '🛡️ Sua disciplina foi forjada como aço. Trinta dias de consistência conquistados.', 1);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (13, 'Mestre da Consistência', 'Mantenha uma sequência de 60 dias.', 5000, 1000, 'STREAK', 'STREAK_DAYS', 60, 'EPIC', 'master_consistency.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '👑 Você se tornou um exemplo para outros aventureiros. Sessenta dias mantendo sua evolução.', 1);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (14, 'Lenda da Persistência', 'Mantenha uma sequência de 100 dias.', 10000, 2500, 'STREAK', 'STREAK_DAYS', 100, 'LEGENDARY', 'legend.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '🏅 Poucos chegam até aqui. Cem dias de disciplina revelam um verdadeiro mestre da jornada.', 2);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (15, 'Imortal', 'Mantenha uma sequência de 365 dias.', 50000, 10000, 'STREAK', 'STREAK_DAYS', 365, 'LEGENDARY', 'immortal.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '🌟 Uma conquista lendária! Um ano inteiro mantendo sua chama viva. A Guilda se curva diante da sua persistência.', 3);
INSERT INTO public.achievements (achievement_id, title, description, xp_reward, points_reward, category, requirement_type, requirement_value, rarity, icon, is_active, created_at, updated_at, unlock_message, reward_streak_shields) VALUES (7, 'Disciplina Despertada', 'Mantenha uma sequência de 3 dias.', 200, 50, 'STREAK', 'STREAK_DAYS', 3, 'COMMON', 'discipline.png', true, '2026-07-22 10:58:29.353503', '2026-07-30 09:07:45.738942', '🌱 A disciplina começou a florescer. Você manteve seu compromisso por 3 dias consecutivos.', 1);


--
-- Data for Name: bosses; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (1, 'O Goblin da Procrastinação', 'Uma criatura sorrateira que aparece sempre que uma missão importante é adiada.', 'EASY', 1000, 500, 100, 1, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (2, 'A Névoa da Desorganização', 'A névoa que confunde aventureiros e impede que eles encontrem seus objetivos.', 'EASY', 1500, 800, 150, 3, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (3, 'O Dragão da Preguiça', 'Uma criatura ancestral que tenta convencer aventureiros a abandonar sua jornada.', 'MEDIUM', 5000, 2000, 500, 10, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (4, 'O Guardião das Desculpas', 'Um poderoso inimigo alimentado por justificativas e promessas nunca cumpridas.', 'MEDIUM', 7000, 3000, 700, 15, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (5, 'O Senhor do Caos', 'O caos cresce quando planos são abandonados. Apenas disciplina pode derrotá-lo.', 'HARD', 20000, 8000, 2000, 30, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (6, 'O Titã da Zona de Conforto', 'Um gigante que impede aventureiros de alcançar novos patamares.', 'HARD', 35000, 12000, 3000, 40, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (7, 'O Rei da Procrastinação Eterna', 'O soberano de todos os atrasos. Apenas os mais disciplinados conseguem vencê-lo.', 'LEGENDARY', 100000, 50000, 10000, 60, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (8, 'O Devorador de Sonhos', 'Uma entidade que cresce quando objetivos são esquecidos.', 'LEGENDARY', 150000, 75000, 15000, 70, false);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (9, 'A Legião da Desordem', 'Uma horda que só pode ser derrotada quando uma Guilda trabalha em conjunto.', 'HARD', 250000, 50000, 10000, 30, true);
INSERT INTO public.bosses (boss_id, name, description, difficulty, hp_total, xp_reward, points_reward, min_level, is_team_boss) VALUES (10, 'O Apocalipse da Inércia', 'A ameaça final contra todos os aventureiros que buscam evolução.', 'LEGENDARY', 1000000, 250000, 50000, 80, true);


--
-- Data for Name: boss_rewards; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.boss_rewards (boss_reward_id, boss_id, reward_type, reward_value) VALUES (1, 1, 'TITLE', 'Matador de Monstros');
INSERT INTO public.boss_rewards (boss_reward_id, boss_id, reward_type, reward_value) VALUES (2, 3, 'AVATAR', 'dragon_slayer');
INSERT INTO public.boss_rewards (boss_reward_id, boss_id, reward_type, reward_value) VALUES (3, 7, 'TITLE', 'Lenda da Disciplina');


--
-- Data for Name: game_settings; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.game_settings (setting_key, setting_value) VALUES ('xp_multiplier', '1');
INSERT INTO public.game_settings (setting_key, setting_value) VALUES ('daily_xp_limit', '500');
INSERT INTO public.game_settings (setting_key, setting_value) VALUES ('streak_bonus_7_days', '50');
INSERT INTO public.game_settings (setting_key, setting_value) VALUES ('streak_bonus_30_days', '200');
INSERT INTO public.game_settings (setting_key, setting_value) VALUES ('boss_damage_multiplier', '1');


--
-- Data for Name: levels; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (1, 1, 0, 500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (2, 2, 100, 600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (3, 3, 250, 700);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (4, 4, 450, 800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (5, 5, 700, 900);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (6, 6, 1000, 1000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (7, 7, 1400, 1100);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (8, 8, 1900, 1200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (9, 9, 2500, 1300);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (10, 10, 3200, 1400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (11, 11, 4100, 1500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (12, 12, 5200, 1600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (13, 13, 6500, 1700);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (14, 14, 8000, 1800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (15, 15, 9800, 1900);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (16, 16, 12000, 2000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (17, 17, 14500, 2100);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (18, 18, 17500, 2200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (19, 19, 21000, 2300);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (20, 20, 25000, 2500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (21, 21, 30000, 2600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (22, 22, 36000, 2700);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (23, 23, 43000, 2800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (24, 24, 51000, 2900);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (25, 25, 60000, 3000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (26, 26, 70000, 3200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (27, 27, 82000, 3400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (28, 28, 95000, 3600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (29, 29, 110000, 3800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (30, 30, 130000, 4000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (31, 31, 155000, 4200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (32, 32, 185000, 4400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (33, 33, 220000, 4600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (34, 34, 260000, 4800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (35, 35, 305000, 5000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (36, 36, 355000, 5200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (37, 37, 410000, 5400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (38, 38, 470000, 5600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (39, 39, 540000, 5800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (40, 40, 620000, 6000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (41, 41, 710000, 6200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (42, 42, 810000, 6400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (43, 43, 920000, 6600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (44, 44, 1040000, 6800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (45, 45, 1170000, 7000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (46, 46, 1320000, 7200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (47, 47, 1490000, 7400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (48, 48, 1680000, 7600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (49, 49, 1900000, 7800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (50, 50, 2150000, 8000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (51, 51, 2450000, 8200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (52, 52, 2800000, 8400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (53, 53, 3200000, 8600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (54, 54, 3650000, 8800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (55, 55, 4150000, 9000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (56, 56, 4700000, 9200);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (57, 57, 5300000, 9400);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (58, 58, 5950000, 9600);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (59, 59, 6700000, 9800);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (60, 60, 7500000, 10000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (61, 61, 8400000, 10500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (62, 62, 9400000, 11000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (63, 63, 10500000, 11500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (64, 64, 11700000, 12000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (65, 65, 13000000, 12500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (66, 66, 14400000, 13000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (67, 67, 15900000, 13500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (68, 68, 17500000, 14000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (69, 69, 19200000, 14500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (70, 70, 21000000, 15000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (71, 71, 23000000, 15500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (72, 72, 25200000, 16000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (73, 73, 27600000, 16500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (74, 74, 30200000, 17000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (75, 75, 33000000, 17500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (76, 76, 36000000, 18000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (77, 77, 39200000, 18500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (78, 78, 42600000, 19000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (79, 79, 46200000, 19500);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (80, 80, 50000000, 20000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (81, 81, 55000000, 21000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (82, 82, 60500000, 22000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (83, 83, 66500000, 23000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (84, 84, 73000000, 24000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (85, 85, 80000000, 25000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (86, 86, 87500000, 26000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (87, 87, 95500000, 27000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (88, 88, 104000000, 28000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (89, 89, 113000000, 29000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (90, 90, 123000000, 30000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (91, 91, 135000000, 32000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (92, 92, 148000000, 34000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (93, 93, 162000000, 36000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (94, 94, 178000000, 38000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (95, 95, 195000000, 40000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (96, 96, 215000000, 42000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (97, 97, 240000000, 45000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (98, 98, 270000000, 50000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (99, 99, 305000000, 60000);
INSERT INTO public.levels (level_id, level_number, xp_required, daily_xp_cap) VALUES (100, 100, 350000000, 75000);


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.messages (message_id, message_type, message_text) VALUES (1, 'CONGRATULATION', '🎉 Excelente trabalho, aventureiro! Sua dedicação trouxe resultados.');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (2, 'CONGRATULATION', '⚔️ Missão concluída! A Guilda reconhece seu esforço.');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (3, 'LEVEL_UP', '⬆️ Seu poder aumentou! Você alcançou um novo nível.');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (4, 'LEVEL_UP', '🌟 Uma nova fase começa. Continue evoluindo.');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (5, 'ACHIEVEMENT', '🏆 Uma nova conquista foi desbloqueada!');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (6, 'ACHIEVEMENT', '✨ Seu progresso foi registrado nos pergaminhos da Guilda.');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (7, 'PENALTY', '⚠️ Uma batalha foi perdida, mas todo herói pode retornar.');
INSERT INTO public.messages (message_id, message_type, message_text) VALUES (8, 'PENALTY', '🔥 A queda faz parte da jornada. Levante-se novamente.');


--
-- Data for Name: onboarding_tasks; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: streak_bonus_rules; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.streak_bonus_rules (streak_bonus_rule_id, minimum_streak_days, xp_bonus_percent, points_bonus_percent, is_active, created_at, updated_at, description, display_order, title) OVERRIDING SYSTEM VALUE VALUES (1, 3, 2.00, 2.00, true, '2026-07-29 09:16:17.312177-03', '2026-07-29 09:17:40.893885-03', 'Mantenha uma sequência de 3 dias para receber bônus nas tarefas.', 1, 'Consistente');
INSERT INTO public.streak_bonus_rules (streak_bonus_rule_id, minimum_streak_days, xp_bonus_percent, points_bonus_percent, is_active, created_at, updated_at, description, display_order, title) OVERRIDING SYSTEM VALUE VALUES (2, 7, 5.00, 5.00, true, '2026-07-29 09:16:17.312177-03', '2026-07-29 09:17:40.893885-03', 'Mantenha uma sequência de 7 dias para ampliar os bônus das tarefas.', 2, 'Comprometido');
INSERT INTO public.streak_bonus_rules (streak_bonus_rule_id, minimum_streak_days, xp_bonus_percent, points_bonus_percent, is_active, created_at, updated_at, description, display_order, title) OVERRIDING SYSTEM VALUE VALUES (3, 14, 10.00, 10.00, true, '2026-07-29 09:16:17.312177-03', '2026-07-29 09:17:40.893885-03', 'Mantenha uma sequência de 14 dias para receber bônus avançados nas tarefas.', 3, 'Dedicado');
INSERT INTO public.streak_bonus_rules (streak_bonus_rule_id, minimum_streak_days, xp_bonus_percent, points_bonus_percent, is_active, created_at, updated_at, description, display_order, title) OVERRIDING SYSTEM VALUE VALUES (4, 30, 15.00, 15.00, true, '2026-07-29 09:16:17.312177-03', '2026-07-29 09:17:40.893885-03', 'Mantenha uma sequência de 30 dias para receber bônus elevados nas tarefas.', 4, 'Mestre da Consistência');
INSERT INTO public.streak_bonus_rules (streak_bonus_rule_id, minimum_streak_days, xp_bonus_percent, points_bonus_percent, is_active, created_at, updated_at, description, display_order, title) OVERRIDING SYSTEM VALUE VALUES (5, 100, 25.00, 25.00, true, '2026-07-29 09:16:17.312177-03', '2026-07-29 09:17:40.893885-03', 'Mantenha uma sequência de 100 dias para atingir o maior bônus disponível.', 5, 'Lendário');


--
-- Data for Name: task_weights; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.task_weights (weight_id, weight_name, xp_value, points_value, penalty_value) VALUES (1, 'SIMPLE', 10, 5, 5);
INSERT INTO public.task_weights (weight_id, weight_name, xp_value, points_value, penalty_value) VALUES (2, 'MODERATE', 25, 15, 10);
INSERT INTO public.task_weights (weight_id, weight_name, xp_value, points_value, penalty_value) VALUES (3, 'COMPLEX', 50, 30, 25);


--
-- Data for Name: team_mission_templates; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (8, 'Primeira Expedição', 'A Guilda deve completar missões coletivamente para provar sua força e iniciar sua jornada.', 'TASK_COMPLETED', 50, 500, 100, 'EASY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (9, 'Construindo Nossa Base', 'Os membros devem criar novas tarefas para fortalecer a organização da Guilda.', 'TASK_CREATED', 25, 700, 150, 'EASY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (10, 'O Primeiro Tesouro', 'A Guilda deve acumular moedas através do esforço coletivo.', 'POINTS_EARNED', 5000, 1000, 200, 'EASY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (11, 'Semana da Disciplina', 'A Guilda precisa manter seus aventureiros focados durante uma semana completa.', 'STREAK_DAYS', 7, 1500, 300, 'MEDIUM', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (12, 'Forjando Hábitos', 'Os membros devem completar tarefas recorrentes para fortalecer seus hábitos.', 'RECURRENT_TASK_COMPLETED', 100, 2500, 500, 'MEDIUM', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (13, 'A Força da Rotina', 'A Guilda deve completar tarefas diariamente durante 30 dias.', 'DAILY_ACTIVITY', 30, 5000, 1000, 'HARD', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (14, 'A Grande Maratona', 'Uma prova de resistência: a Guilda deve completar mil missões.', 'TASK_COMPLETED', 1000, 10000, 2000, 'EPIC', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (15, 'Caçada ao Goblin da Procrastinação', 'O Goblin da Procrastinação apareceu novamente. A Guilda deve unir forças para derrotá-lo.', 'BOSS_DAMAGE', 5000, 5000, 1000, 'HARD', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (16, 'O Retorno do Dragão da Preguiça', 'O Dragão voltou mais forte. Apenas uma Guilda disciplinada conseguirá vencê-lo.', 'BOSS_DAMAGE', 25000, 15000, 3000, 'EPIC', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (17, 'A Batalha Final Contra o Caos', 'O Senhor do Caos ameaça destruir os hábitos da Guilda. Derrote-o antes que seja tarde.', 'BOSS_DAMAGE', 100000, 50000, 10000, 'LEGENDARY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (18, 'Conhecimento Compartilhado', 'A Guilda deve acumular experiência através das conquistas dos membros.', 'XP_EARNED', 10000, 3000, 500, 'MEDIUM', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (19, 'A Ascensão da Guilda', 'Os membros devem conquistar experiência suficiente para elevar o nome da Guilda.', 'XP_EARNED', 100000, 15000, 3000, 'HARD', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (20, 'Lendas da Evolução', 'A Guilda deve alcançar uma quantidade lendária de experiência acumulada.', 'XP_EARNED', 1000000, 100000, 20000, 'LEGENDARY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (21, 'Primeira Aliança', 'A Guilda deve reunir seus primeiros aventureiros.', 'MEMBERS_JOINED', 5, 1000, 200, 'EASY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (22, 'Expansão da Guilda', 'A Guilda deve crescer e conquistar novos membros.', 'MEMBERS_JOINED', 20, 5000, 1000, 'MEDIUM', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (23, 'Grande Comunidade', 'A Guilda deve se tornar referência reunindo muitos aventureiros.', 'MEMBERS_JOINED', 100, 25000, 5000, 'LEGENDARY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (24, 'Companheiros de Batalha', 'Os membros devem apoiar uns aos outros durante a jornada.', 'TEAM_INTERACTION', 25, 2000, 400, 'MEDIUM', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (25, 'Honra da Guilda', 'A Guilda deve realizar ações positivas ajudando seus membros.', 'TEAM_HELP', 100, 5000, 1000, 'HARD', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (26, 'Arquitetos do Futuro', 'Os membros devem planejar seus próximos objetivos.', 'GOAL_CREATED', 50, 3000, 500, 'MEDIUM', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (27, 'Mapa da Jornada', 'A Guilda deve criar uma estratégia coletiva de evolução.', 'TEAM_GOAL_COMPLETED', 10, 5000, 1000, 'HARD', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (28, 'Festival da Evolução', 'Durante este evento especial, a Guilda deve demonstrar seu crescimento.', 'EVENT_PROGRESS', 100, 10000, 2000, 'EPIC', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (29, 'Temporada dos Heróis', 'A Guilda deve completar desafios durante uma temporada inteira.', 'SEASON_PROGRESS', 1000, 50000, 10000, 'LEGENDARY', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (30, 'O Chamado dos Veteranos', 'Apenas aventureiros experientes conseguirão concluir este desafio.', 'HIGH_LEVEL_TASK', 100, 15000, 3000, 'HARD', '2026-07-22 11:53:11.554138');
INSERT INTO public.team_mission_templates (template_id, title, description, mission_type, target_value, xp_reward, points_reward, difficulty, created_at) VALUES (31, 'O Legado da Guilda', 'A maior prova de união: construir um legado que será lembrado.', 'CUSTOM', 1, 100000, 25000, 'LEGENDARY', '2026-07-22 11:53:11.554138');


--
-- Data for Name: titles; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (1, 'Novato da Guilda', 'Primeiro título recebido por novos aventureiros.', 'Entrar no DailyLevelUp');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (2, 'Aventureiro', 'Um usuário que começou sua jornada de evolução.', 'Alcançar nível 10');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (3, 'Guerreiro da Disciplina', 'Conquistado por manter hábitos constantes.', 'Alcançar streak de 30 dias');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (4, 'Mestre da Rotina', 'Domina sua própria evolução diária.', 'Completar 500 tarefas');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (5, 'Lenda Viva', 'Um dos maiores aventureiros da Guilda.', 'Alcançar nível 100');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (6, 'Matador de Dragões', 'Derrotou desafios que poucos conseguem enfrentar.', 'Derrotar 5 bosses');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (7, 'Grande Estrategista', 'Planeja sua evolução como um verdadeiro líder.', 'Criar 100 tarefas');
INSERT INTO public.titles (title_id, title_name, description, requirements) VALUES (8, 'Fundador da Guilda', 'Criou uma comunidade de evolução.', 'Criar uma equipe');


--
-- Name: achievements_achievement_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.achievements_achievement_id_seq', 107, true);


--
-- Name: boss_rewards_boss_reward_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.boss_rewards_boss_reward_id_seq', 3, true);


--
-- Name: bosses_boss_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.bosses_boss_id_seq', 10, true);


--
-- Name: levels_level_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.levels_level_id_seq', 100, true);


--
-- Name: messages_message_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.messages_message_id_seq', 8, true);


--
-- Name: onboarding_tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.onboarding_tasks_id_seq', 1, false);


--
-- Name: streak_bonus_rules_streak_bonus_rule_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.streak_bonus_rules_streak_bonus_rule_id_seq', 10, true);


--
-- Name: task_weights_weight_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.task_weights_weight_id_seq', 3, true);


--
-- Name: team_mission_templates_template_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.team_mission_templates_template_id_seq', 31, true);


--
-- Name: titles_title_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.titles_title_id_seq', 8, true);


--
-- PostgreSQL database dump complete
--


