/**
 * ============================================================
 * Daily Level Up
 * Chefão e missão do time (tela Times e cartão em Hoje)
 * ============================================================
 */

import { escapeHtml, formatNumber } from "../shared/format.js";

const bar = (value, max, color) => `
    <div class="h-3 overflow-hidden rounded-full bg-game-deep">
        <div class="h-full rounded-full ${color} transition-all" style="width:${Math.min(100, Math.round((value / Math.max(1, max)) * 100))}%"></div>
    </div>`;

/** Vida do chefão e progresso da missão coletiva da semana. */
export function bossBlock(week) {
    const hp = Math.max(0, week.boss_hp - week.damage);
    return `
        <div data-boss>
            <div class="flex items-center justify-between gap-2 text-sm">
                <p class="font-semibold">${week.defeated ? "💀" : "👹"} ${escapeHtml(week.boss_name)}</p>
                <p class="text-xs text-gray-400" data-boss-hp>${week.defeated ? "Derrotado!" : `${formatNumber(hp)} / ${formatNumber(week.boss_hp)} de vida`}</p>
            </div>
            <div class="mt-1">${bar(hp, week.boss_hp, "bg-gradient-to-r from-red-600 to-orange-500")}</div>
            <div class="mt-3 flex items-center justify-between gap-2 text-sm">
                <p>${week.mission_done ? "✅" : "🎯"} Missão: ${week.mission_target} tarefas do time</p>
                <p class="text-xs text-gray-400" data-mission>${week.tasks} / ${week.mission_target}</p>
            </div>
            <div class="mt-1">${bar(week.tasks, week.mission_target, "bg-gradient-to-r from-sky-500 to-purple-500")}</div>
        </div>`;
}
