/**
 * ============================================================
 * Daily Level Up · conector MCP
 * Ferramentas que o Claude enxerga
 * ============================================================
 *
 * Poucas e diretas: ler o dia, listar, criar e concluir tarefa, ver o personagem.
 * Editar e excluir ficam de fora de propósito (o app continua sendo o lugar para isso).
 */

import { z } from "zod";

const TZ = "America/Sao_Paulo";
const WEIGHTS = { simples: 1, moderada: 2, complexa: 3 };
const AREAS = { vigor: "VIGOR", intelecto: "INTELLECT", espirito: "SPIRIT", carisma: "CHARISMA", disciplina: "DISCIPLINE" };
const AREA_NAMES = Object.fromEntries(Object.entries(AREAS).map(([pt, key]) => [key, pt]));

/** Data de hoje em Brasília, AAAA-MM-DD (o banco guarda prazos no horário de Brasília). */
export const todayInBrasilia = (date = new Date()) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const slimTask = (t) => ({
    tarefa_id: t.task_id,
    titulo: t.title,
    descricao: t.description || undefined,
    status: { PENDING: "pendente", COMPLETED: "concluida", FAILED: "falhou" }[t.status] ?? t.status,
    prazo: t.due_date,
    atrasada: Boolean(t.is_overdue),
    dificuldade: t.weight_name,
    xp: t.xp_reward,
    pontos: t.points_reward,
    recorrente: Boolean(t.is_recurrent),
    area: t.attribute ? AREA_NAMES[t.attribute] : undefined
});

const ok = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 1) }] });
const fail = (message) => ({ content: [{ type: "text", text: message }], isError: true });

/** Tarefas com a área de cada uma (a área vem de outra função da API). */
async function tasksWithArea(api) {
    const [tasks, areas] = await Promise.all([api.rpc("tasks"), api.rpc("task_attributes").catch(() => [])]);
    const byId = new Map(areas.map((a) => [a.task_id, a.attribute]));
    return tasks.map((t) => ({ ...t, attribute: byId.get(t.task_id) }));
}

export const TOOLS = [
    {
        name: "resumo_do_dia",
        config: {
            title: "Resumo do dia",
            description: "Nível, XP, pontos, sequência de dias e as tarefas pendentes que vencem hoje ou estão atrasadas no Daily Level Up.",
            inputSchema: {},
            annotations: { readOnlyHint: true }
        },
        async run(api) {
            const [dashboard, streak, tasks, day] = await Promise.all([
                api.rpc("dashboard"), api.rpc("streak_summary"), tasksWithArea(api),
                api.rpc("today").then((rows) => rows[0]).catch(() => null) // banco sem a migração 005
            ]);
            const d = dashboard[0] ?? {}, s = streak[0] ?? {};
            const today = todayInBrasilia();
            const pending = tasks.filter((t) => t.status === "PENDING");
            return ok({
                hoje: today,
                nivel: d.current_level, titulo: d.title_name, xp: d.current_xp, xp_para_o_proximo_nivel: d.xp_remaining, pontos: d.total_points,
                sequencia_dias: s.current_streak ?? 0, recorde_dias: s.longest_streak ?? 0, escudos: s.available_shields ?? 0,
                atrasadas: pending.filter((t) => t.is_overdue).map(slimTask),
                vencem_hoje: pending.filter((t) => !t.is_overdue && String(t.due_date).slice(0, 10) === today).map(slimTask),
                pendentes_total: pending.length,
                ...(day && {
                    meta: { nivel: day.goal.toLowerCase(), xp_meta: day.goal_xp, xp_hoje: day.goal_progress, cumprida: day.goal_met },
                    missoes: (day.missions ?? []).map((m) => ({ titulo: m.title, progresso: `${m.progress}/${m.target}`, ouro: m.gold, cumprida: m.completed })),
                    bau_disponivel: Boolean(day.chest?.available),
                    ouro: day.gold,
                    expedicao: { ouro_para_coletar: day.expedition?.gold_ready, horas_fora: Number(day.expedition?.hours), teto_horas: day.expedition?.cap_hours }
                })
            });
        }
    },
    {
        name: "listar_tarefas",
        config: {
            title: "Listar tarefas",
            description: "Lista as tarefas avulsas do Daily Level Up. Prazos no horário de Brasília.",
            inputSchema: {
                status: z.enum(["pendentes", "atrasadas", "concluidas", "todas"]).default("pendentes").describe("Quais tarefas listar")
            },
            annotations: { readOnlyHint: true }
        },
        async run(api, { status = "pendentes" }) {
            const tasks = await tasksWithArea(api);
            const keep = {
                pendentes: (t) => t.status === "PENDING",
                atrasadas: (t) => t.status === "PENDING" && t.is_overdue,
                concluidas: (t) => t.status === "COMPLETED",
                todas: () => true
            }[status];
            const list = tasks.filter(keep).map(slimTask);
            return ok({ status, total: list.length, tarefas: list.slice(0, 100) });
        }
    },
    {
        name: "criar_tarefa",
        config: {
            title: "Criar tarefa",
            description: "Cria uma tarefa avulsa no Daily Level Up. O prazo é no horário de Brasília.",
            inputSchema: {
                titulo: z.string().trim().min(3).max(100).describe("Título, de 3 a 100 caracteres"),
                prazo: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).describe("Data e hora do prazo, AAAA-MM-DDTHH:MM, horário de Brasília"),
                dificuldade: z.enum(["simples", "moderada", "complexa"]).default("moderada").describe("simples 10 XP, moderada 25 XP, complexa 50 XP"),
                area: z.enum(["vigor", "intelecto", "espirito", "carisma", "disciplina"]).default("disciplina").describe("Atributo do personagem que a tarefa treina"),
                descricao: z.string().trim().max(500).optional().describe("Detalhes, opcional")
            }
        },
        async run(api, { titulo, prazo, dificuldade = "moderada", area = "disciplina", descricao }) {
            const [task] = await api.rpc("create_task", {
                p_title: titulo, p_description: descricao || null, p_weight_id: WEIGHTS[dificuldade], p_due_date: prazo
            });
            // Banco sem a migração 003: a tarefa fica criada, só sem área.
            const withArea = await api.rpc("set_task_attribute", { p_task_id: task.task_id, p_attribute: AREAS[area] })
                .then(() => AREAS[area]).catch(() => undefined);
            return ok({ criada: slimTask({ ...task, attribute: withArea }) });
        }
    },
    {
        name: "concluir_tarefa",
        config: {
            title: "Concluir tarefa",
            description: "Marca uma tarefa pendente como concluída e devolve o XP, os pontos e o que subiu de nível. Não dá para desfazer.",
            inputSchema: { tarefa_id: z.number().int().positive().describe("tarefa_id que aparece em listar_tarefas") },
            annotations: { destructiveHint: false, idempotentHint: false }
        },
        async run(api, { tarefa_id }) {
            const [c] = await api.rpc("complete_task", { p_task_id: tarefa_id });
            return ok({
                tarefa_id,
                xp_ganho: c.xp_awarded, pontos_ganhos: c.points_awarded,
                subiu_de_nivel: Boolean(c.leveled_up), nivel: c.current_level,
                xp_cortado_pelo_limite_diario: c.base_xp_reward > c.xp_awarded ? c.base_xp_reward - c.xp_awarded : 0,
                atributo: c.attribute ? AREA_NAMES[c.attribute] : undefined,
                xp_no_atributo: c.attribute_xp_awarded, bonus_de_foco: c.focus_bonus,
                atributo_subiu_de_nivel: c.attribute_leveled_up, nivel_do_atributo: c.attribute_level,
                sequencia_dias: c.streak?.current_streak,
                conquistas: (c.achievements_unlocked ?? []).map((a) => a.name ?? a.title ?? a)
            });
        }
    },
    {
        name: "listar_recorrentes",
        config: {
            title: "Listar tarefas recorrentes",
            description: "Lista as tarefas recorrentes (diárias, semanais, mensais) do Daily Level Up.",
            inputSchema: {},
            annotations: { readOnlyHint: true }
        },
        async run(api) {
            const list = await api.rpc("recurrent_tasks");
            return ok({
                total: list.length,
                recorrentes: list.map((r) => ({
                    recorrente_id: r.recurrent_task_id, titulo: r.title, frequencia: r.frequency_label ?? r.frequency,
                    ativa: r.is_active !== false, dificuldade: r.weight_name, proximo_prazo: r.next_due_date
                }))
            });
        }
    },
    {
        name: "ver_personagem",
        config: {
            title: "Ver personagem",
            description: "Nome, patente, nível geral, áreas de foco e o nível de cada atributo do personagem.",
            inputSchema: {},
            annotations: { readOnlyHint: true }
        },
        async run(api) {
            const [c] = await api.rpc("character");
            if (!c) return ok({ personagem: null, aviso: "Ainda não há personagem: ele é criado no primeiro acesso ao app." });
            return ok({
                nome: c.name, patente: c.rank, nivel_geral: c.current_level,
                foco: (c.focus ?? []).map((k) => AREA_NAMES[k]), bonus_de_foco_ate: c.focus_bonus_until,
                atributos: Object.fromEntries((c.attributes ?? []).map((a) => [AREA_NAMES[a.attribute], { nivel: a.level, xp: a.xp }]))
            });
        }
    }
];

/** Roda a ferramenta e converte erro da API em resposta de erro legível (sem derrubar a sessão). */
export async function runTool(tool, api, args) {
    try {
        return await tool.run(api, args ?? {});
    } catch (error) {
        return fail(error?.message || "Não foi possível falar com o Daily Level Up.");
    }
}
