/**
 * ============================================================
 * Daily Level Up
 * Chefão e missão do time (tela Times e cartão em Hoje)
 * ============================================================
 */

import { escapeHtml, formatNumber } from "../shared/format.js";
import { renderBoss, BOSS_SIZE } from "../character/bosses.js";

const bar = (value, max, color) => `
    <div class="h-3 overflow-hidden rounded-full bg-game-deep">
        <div class="h-full rounded-full ${color} transition-all" style="width:${Math.min(100, Math.round((value / Math.max(1, max)) * 100))}%"></div>
    </div>`;

/** Vida do chefão e progresso da missão coletiva da semana. */
export function bossBlock(week, { scale = 2 } = {}) {
    const hp = Math.max(0, week.boss_hp - week.damage);
    const px = BOSS_SIZE * scale;
    return `
        <div data-boss>
            <div class="mb-3 flex justify-center">
                <canvas data-boss-art data-name="${escapeHtml(week.boss_name)}" data-defeated="${week.defeated}" data-scale="${scale}"
                        width="${px}" height="${px}" style="width:${px}px;max-width:100%;height:auto"
                        class="[image-rendering:pixelated] ${week.defeated ? "" : "boss-idle"}" role="img"
                        aria-label="${escapeHtml(week.boss_name)}${week.defeated ? ", derrotado" : ""}"></canvas>
            </div>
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

/** Desenha os chefões que `bossBlock` deixou na página. */
export function paintBosses(root) {
    root.querySelectorAll("canvas[data-boss-art]").forEach((canvas) =>
        renderBoss(canvas, canvas.dataset.name, { defeated: canvas.dataset.defeated === "true", scale: Number(canvas.dataset.scale) }));
}
