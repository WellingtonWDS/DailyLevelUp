/**
 * ============================================================
 * Daily Level Up
 * Pixel art: grade, peças, sombreamento e contorno
 * ============================================================
 *
 * Uma peça é uma máscara de pixels com uma paleta de 3 tons (escuro, base, claro).
 * O sombreamento vem da forma: luz de cima à esquerda. O contorno escuro é aplicado
 * na silhueta já montada, para peças de épocas diferentes terem a mesma cara.
 */

export const SIZE = 64;
export const OUTLINE = "#160f1c";

export const newGrid = (width = SIZE, height = width) =>
    Array.from({ length: height }, () => Array(width).fill(null));

/** Peça desenhada com retângulos, elipses e polígonos. `dy` desloca na respiração. */
export function part(ramp, { shadow = 2, dy = 0, size = SIZE, volume = false } = {}) {

    const mask = newGrid(size);
    const set = (x, y) => {
        if (x >= 0 && y >= 0 && x < size && y < size) mask[y][x] = true;
    };

    const p = {
        ramp, mask, shadow, dy, volume,

        rect(x0, y0, x1, y1) {
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y);
            return p;
        },

        ellipse(cx, cy, rx, ry) {
            for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
                for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
                    if (((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 <= 1) set(x, y);
                }
            }
            return p;
        },

        // Polígono preenchido (regra par-ímpar no centro do pixel).
        poly(points) {
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    let inside = false;
                    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
                        const [xi, yi] = points[i], [xj, yj] = points[j];
                        if ((yi > y + 0.5) !== (yj > y + 0.5) &&
                            x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi) inside = !inside;
                    }
                    if (inside) set(x, y);
                }
            }
            return p;
        },

        erase(x0, y0, x1, y1) {
            for (let y = Math.max(y0, 0); y <= Math.min(y1, size - 1); y++) {
                for (let x = Math.max(x0, 0); x <= Math.min(x1, size - 1); x++) mask[y][x] = null;
            }
            return p;
        }
    };

    return p;

}

/** Borda direita e de baixo escurecem; borda esquerda e de cima clareiam. */
export function shade(p) {

    const size = p.mask.length;
    const out = newGrid(size);
    const has = (x, y) => p.mask[y]?.[x] === true;

    if (p.volume) return shadeVolume(p, size, has);

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (!has(x, y)) continue;
            let dark = !has(x, y + 1);
            for (let k = 1; k <= p.shadow; k++) if (!has(x + k, y)) dark = true;
            const tone = dark ? 0 : (!has(x - 1, y) || !has(x, y - 1)) ? 2 : 1;
            out[y][x] = p.ramp[tone];
        }
    }

    return out;

}

/**
 * Sombreamento de volume (chefões, que têm áreas grandes): a luz vem de um ponto acima e à
 * esquerda do centro da peça; entre um tom e outro, um xadrez (dithering) suaviza a passagem.
 */
function shadeVolume(p, size, has) {

    const out = newGrid(size);
    let x0 = size, y0 = size, x1 = 0, y1 = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (!has(x, y)) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const lx = x0 + w * 0.3, ly = y0 + h * 0.28;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (!has(x, y)) continue;
            const t = Math.hypot((x - lx) / w, (y - ly) / h);
            const checker = (x + y) % 2 === 0;
            let tone = t < 0.22 ? 2 : t < 0.3 ? (checker ? 2 : 1) : t < 0.58 ? 1 : t < 0.68 ? (checker ? 1 : 0) : 0;
            if (!has(x, y + 1) || !has(x + 1, y)) tone = 0;
            else if ((!has(x - 1, y) || !has(x, y - 1)) && tone > 0) tone = 2;
            out[y][x] = p.ramp[tone];
        }
    }

    return out;

}

/**
 * Junta as peças na ordem dada, aplica a respiração, os detalhes (pixels soltos: olhos,
 * fivela) e o contorno da silhueta. `under` fica por baixo do contorno (sombra no chão).
 */
export function compose(parts, details = [], under = []) {

    const SIZE = parts[0]?.mask.length ?? 64; // o personagem tem 64; o chefão, 128
    const img = newGrid(SIZE);

    for (const p of parts) {
        const px = shade(p);
        for (let y = 0; y < SIZE; y++) {
            for (let x = 0; x < SIZE; x++) {
                const ty = y + p.dy;
                if (px[y][x] && ty >= 0 && ty < SIZE) img[ty][x] = px[y][x];
            }
        }
    }

    for (const [x, y, c] of details) if (y >= 0 && y < SIZE && x >= 0 && x < SIZE) img[y][x] = c;

    const out = img.map((row) => row.slice());
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            if (img[y][x]) continue;
            if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => img[y + dy]?.[x + dx])) out[y][x] = OUTLINE;
        }
    }

    for (const [x, y, c] of under) if (!out[y]?.[x]) out[y][x] = c;

    return out;

}

/** Recorta um retângulo da grade (usado no busto). */
export function crop(grid, x0, y0, width, height) {
    return grid.slice(y0, y0 + height).map((row) => row.slice(x0, x0 + width));
}

/** Pinta a grade num canvas, cada pixel virando um quadrado de `scale` px. */
export function paint(canvas, grid, scale) {

    const h = grid.length, w = grid[0].length;
    canvas.width = w * scale;
    canvas.height = h * scale;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (!grid[y][x]) continue;
            ctx.fillStyle = grid[y][x];
            ctx.fillRect(x * scale, y * scale, scale, scale);
        }
    }

}
