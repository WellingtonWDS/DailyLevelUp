/**
 * ============================================================
 * Daily Level Up
 * Personagem na tela: corpo inteiro com moldura ou busto
 * ============================================================
 */

import { paint, crop } from "./pixel.js";
import { buildCharacter, frameCharacter, BUST } from "./parts.js";

const BREATH_MS = 600;
const BLINK_EVERY_MS = 3200;
const BLINK_MS = 150;

/** Grade pronta para pintar. `framing`: "full" (com moldura da patente) ou "bust". */
export function characterGrid({ appearance, rank = "NOVATO", framing = "full", breathe = 0, blink = false, equipment = [] }) {
    const grid = buildCharacter({ appearance, breathe, blink, equipment });
    return framing === "bust" ? crop(grid, BUST.x, BUST.y, BUST.size, BUST.size) : frameCharacter(grid, rank);
}

/**
 * Desenha o personagem num canvas. Com `animate`, respira e pisca até o canvas sair da página
 * (ou até chamar a função devolvida). Sem animação para quem pediu menos movimento no sistema.
 */
export function renderCharacter(canvas, { appearance, rank, framing = "full", scale = 4, animate = true, equipment } = {}) {

    const draw = (breathe, blink) => paint(canvas, characterGrid({ appearance, rank, framing, breathe, blink, equipment }), scale);
    draw(0, false);

    const reduceMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduceMotion) return () => {};

    let elapsed = 0;
    const timer = setInterval(() => {
        if (!canvas.isConnected) {
            clearInterval(timer);
            return;
        }
        elapsed += 50;
        draw(Math.floor(elapsed / BREATH_MS) % 2, elapsed % BLINK_EVERY_MS > BLINK_EVERY_MS - BLINK_MS);
    }, 50);

    return () => clearInterval(timer);

}
