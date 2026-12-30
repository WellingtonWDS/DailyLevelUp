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

// O mesmo visual volta muitas vezes (miniaturas do arsenal, listas, redesenho da tela): a grade
// montada é guardada. Ninguém altera a grade depois de pronta, então dá para reaproveitar.
const GRIDS = new Map();
const GRID_LIMIT = 300;

/** Grade pronta para pintar. `framing`: "full" (com moldura da patente) ou "bust". */
export function characterGrid({ appearance, rank = "NOVATO", framing = "full", breathe = 0, blink = false, equipment = [] }) {
    const cacheable = !equipment.length; // equipamento avulso traz funções de desenho: não vira chave
    const key = JSON.stringify([appearance, rank, framing, breathe, blink]);
    if (cacheable && GRIDS.has(key)) return GRIDS.get(key);
    const grid = buildCharacter({ appearance, breathe, blink, equipment });
    const out = framing === "bust" ? crop(grid, BUST.x, BUST.y, BUST.size, BUST.size) : frameCharacter(grid, rank);
    if (cacheable) {
        if (GRIDS.size >= GRID_LIMIT) GRIDS.delete(GRIDS.keys().next().value);
        GRIDS.set(key, out);
    }
    return out;
}

/**
 * Desenha o personagem num canvas. Com `animate`, respira e pisca até o canvas sair da página
 * (ou até chamar a função devolvida). Sem animação para quem pediu menos movimento no sistema.
 */
export function renderCharacter(canvas, { appearance, rank, framing = "full", scale = 4, animate = true, equipment } = {}) {

    // Só existem 4 quadros (respira 0/1 × pisca): cada um é montado uma vez e depois só copiado.
    const frames = new Map();
    const frame = (breathe, blink) => {
        const key = breathe * 2 + Number(blink);
        if (!frames.has(key)) {
            const off = document.createElement("canvas");
            paint(off, characterGrid({ appearance, rank, framing, breathe, blink, equipment }), scale);
            frames.set(key, off);
        }
        return frames.get(key);
    };

    paint(canvas, characterGrid({ appearance, rank, framing, breathe: 0, blink: false, equipment }), scale);

    const reduceMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduceMotion) return () => {};

    const ctx = canvas.getContext("2d");
    let elapsed = 0;
    let shown = 0;
    const timer = setInterval(() => {
        if (!canvas.isConnected) {
            clearInterval(timer);
            return;
        }
        elapsed += 50;
        if (document.hidden) return; // aba em segundo plano: nada a desenhar
        const breathe = Math.floor(elapsed / BREATH_MS) % 2;
        const blink = elapsed % BLINK_EVERY_MS > BLINK_EVERY_MS - BLINK_MS;
        const key = breathe * 2 + Number(blink);
        if (key === shown) return; // mesmo quadro: não redesenha
        shown = key;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(frame(breathe, blink), 0, 0);
    }, 50);

    return () => clearInterval(timer);

}
