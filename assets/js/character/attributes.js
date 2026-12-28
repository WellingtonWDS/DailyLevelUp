/**
 * ============================================================
 * Daily Level Up
 * Os 5 atributos (áreas das tarefas)
 * ============================================================
 *
 * Mesmas chaves do banco (game.attribute_keys, migração 003). Tarefa sem área conta como
 * Disciplina.
 */

export const ATTRIBUTES = [
    { key: "VIGOR", label: "Vigor", emoji: "💪", area: "corpo e saúde", color: "#ef4444", badge: "border-red-500/30 bg-red-500/10 text-red-300" },
    { key: "INTELLECT", label: "Intelecto", emoji: "📚", area: "estudo e trabalho", color: "#3b82f6", badge: "border-blue-500/30 bg-blue-500/10 text-blue-300" },
    { key: "SPIRIT", label: "Espírito", emoji: "🧘", area: "mente e bem-estar", color: "#a855f7", badge: "border-purple-500/30 bg-purple-500/10 text-purple-300" },
    { key: "CHARISMA", label: "Carisma", emoji: "🤝", area: "relações", color: "#f59e0b", badge: "border-amber-500/30 bg-amber-500/10 text-amber-300" },
    { key: "DISCIPLINE", label: "Disciplina", emoji: "🛡️", area: "rotina e organização", color: "#22c55e", badge: "border-green-500/30 bg-green-500/10 text-green-300" }
];

export const DEFAULT_ATTRIBUTE = "DISCIPLINE";

export const getAttribute = (key) => ATTRIBUTES.find((a) => a.key === key) ?? ATTRIBUTES.find((a) => a.key === DEFAULT_ATTRIBUTE);
