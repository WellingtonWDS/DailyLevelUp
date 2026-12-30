/**
 * ============================================================
 * Daily Level Up
 * Cartão do personagem no Perfil › Visão geral
 * ============================================================
 *
 * Corpo inteiro com a moldura da patente, radar dos 5 atributos (dia 1 em cinza × hoje)
 * e barras de cada atributo com o XP até o próximo nível.
 */

import { escapeHtml, formatNumber, formatDateTime } from "../shared/format.js";
import { ATTRIBUTES, getAttribute } from "./attributes.js";
import { RANKS } from "./parts.js";
import { renderCharacter } from "./character.ui.js";

const RADAR = { size: 220, center: 110, radius: 80 };

/**
 * Pontos do radar. O raio usa o nível do atributo numa escala que cresce com o maior nível
 * (mínimo 5), para o dia 1 não sumir no centro e a forma continuar comparável.
 */
export function radarPoints(levels, scaleMax) {
    return levels.map((level, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / levels.length;
        const r = RADAR.radius * Math.min(level / scaleMax, 1);
        return [RADAR.center + r * Math.cos(angle), RADAR.center + r * Math.sin(angle)].map((n) => Math.round(n * 10) / 10);
    });
}

export const levelsOf = (attributes = []) =>
    ATTRIBUTES.map((a) => Number(attributes.find((x) => x.attribute === a.key)?.level ?? 1));

export function radarSvg(today, dayOne) {

    const scaleMax = Math.max(5, ...today, ...dayOne);
    const polygon = (points) => points.map((p) => p.join(",")).join(" ");
    const rings = [0.25, 0.5, 0.75, 1].map((f) => polygon(radarPoints(ATTRIBUTES.map(() => scaleMax * f), scaleMax)));
    const axes = radarPoints(ATTRIBUTES.map(() => scaleMax), scaleMax);
    const labels = radarPoints(ATTRIBUTES.map(() => scaleMax * 1.22), scaleMax);

    return `
        <svg viewBox="0 0 ${RADAR.size} ${RADAR.size}" class="h-auto w-full max-w-[260px]" role="img"
             aria-label="Atributos hoje comparados ao dia 1: ${ATTRIBUTES.map((a, i) => `${a.label} nível ${today[i]}`).join(", ")}">
            ${rings.map((r) => `<polygon points="${r}" fill="none" stroke="#2f2f37" stroke-width="1"/>`).join("")}
            ${axes.map(([x, y]) => `<line x1="${RADAR.center}" y1="${RADAR.center}" x2="${x}" y2="${y}" stroke="#2f2f37"/>`).join("")}
            <polygon points="${polygon(radarPoints(dayOne, scaleMax))}" fill="rgba(156,163,175,0.15)" stroke="#9ca3af" stroke-dasharray="4 3" data-radar="dia1"/>
            <polygon points="${polygon(radarPoints(today, scaleMax))}" fill="rgba(168,85,247,0.25)" stroke="#a855f7" stroke-width="2" data-radar="hoje"/>
            ${labels.map(([x, y], i) => `<text x="${x}" y="${y}" fill="#d1d5db" font-size="10" text-anchor="middle" dominant-baseline="middle">${ATTRIBUTES[i].emoji} ${today[i]}</text>`).join("")}
        </svg>
    `;

}

function attributeBars(attributes) {

    return ATTRIBUTES.map((a) => {
        const row = attributes.find((x) => x.attribute === a.key) ?? { level: 1, level_xp: 0, next_level_xp: 20, xp: 0 };
        const percent = Math.min(100, Math.round((Number(row.level_xp) / Math.max(1, Number(row.next_level_xp))) * 100));
        return `
            <li data-attribute="${a.key}">
                <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-gray-200">${a.emoji} ${a.label} <span class="text-gray-500">· ${a.area}</span></span>
                    <span class="text-gray-400">Nível ${row.level}</span>
                </div>
                <div class="mt-1 h-2 overflow-hidden rounded-full bg-game-raise"
                     role="progressbar" aria-label="${a.label}" aria-valuemin="0" aria-valuemax="${row.next_level_xp}" aria-valuenow="${row.level_xp}">
                    <div class="h-full rounded-full" style="width:${percent}%;background:${a.color}"></div>
                </div>
                <p class="mt-1 text-[11px] text-gray-500">${formatNumber(row.level_xp)} / ${formatNumber(row.next_level_xp)} XP para o nível ${Number(row.level) + 1}</p>
            </li>
        `;
    }).join("");

}

function focusText(character) {

    const names = (character.focus ?? []).map((key) => `${getAttribute(key).emoji} ${getAttribute(key).label}`).join(" e ");
    const until = character.focus_bonus_until ? new Date(character.focus_bonus_until) : null;

    if (until && until > new Date()) return `Foco em ${names}: +10% de XP até ${formatDateTime(character.focus_bonus_until)}.`;
    return `Foco em ${names}.`;

}

/** Monta o cartão. `onEdit` abre a edição. Devolve a função que para a animação. */
export function renderCharacterCard(container, character, { onEdit } = {}) {

    const rank = RANKS[character.rank] ?? RANKS.NOVATO;
    const nextRank = Object.values(RANKS).find((r) => r.level > Number(character.current_level));
    const today = levelsOf(character.attributes);
    const dayOne = levelsOf(character.day_one?.attributes);

    container.innerHTML = `
        <article class="rounded-2xl border border-game-edge bg-game-panel p-5 sm:p-6" id="profile-character-card">

            <div class="grid gap-6 lg:grid-cols-[auto,1fr,1fr] lg:items-center">

                <div class="flex flex-col items-center gap-2">
                    <canvas class="h-[240px] w-[240px] [image-rendering:pixelated]" aria-label="${escapeHtml(character.name)}, ${rank.label}"></canvas>
                    <h2 class="text-lg font-bold">${escapeHtml(character.name)}</h2>
                    ${character.appearance?.title ? `<p class="text-xs text-yellow-200" data-hero-title>🏷️ ${escapeHtml(character.appearance.title)}</p>` : ""}
                    <p class="text-sm text-purple-300" data-rank="${character.rank}">${rank.label} · nível ${character.current_level}</p>
                    <p class="text-center text-[11px] text-gray-500">
                        ${nextRank ? `Próxima patente: ${nextRank.label} no nível ${nextRank.level}.` : "Patente máxima."}
                    </p>
                    <button type="button" data-character-edit
                            class="mt-1 rounded-lg border border-game-edge2 px-3 py-1.5 text-xs text-gray-300 transition hover:border-purple-500/50">
                        Editar personagem
                    </button>
                </div>

                <div class="flex flex-col items-center">
                    ${radarSvg(today, dayOne)}
                    <p class="mt-2 flex items-center gap-4 text-[11px] text-gray-400">
                        <span class="flex items-center gap-1"><span class="h-0.5 w-4 bg-purple-500"></span>Hoje</span>
                        <span class="flex items-center gap-1"><span class="h-0.5 w-4 border-t border-dashed border-gray-400"></span>Dia 1</span>
                    </p>
                </div>

                <div>
                    <p class="mb-3 text-xs text-gray-400">${focusText(character)}</p>
                    <ul class="space-y-3">${attributeBars(character.attributes ?? [])}</ul>
                </div>

            </div>

        </article>
    `;

    container.querySelector("[data-character-edit]").addEventListener("click", () => onEdit?.(character));

    return renderCharacter(container.querySelector("canvas"), { appearance: character.appearance, rank: character.rank, scale: 3 });

}
