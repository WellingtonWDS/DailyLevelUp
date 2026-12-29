/**
 * ============================================================
 * Daily Level Up
 * Peças do personagem, paletas e encaixes
 * ============================================================
 *
 * Regras em docs/personagem.md, seção 3. Um corpo base só, sempre na mesma pose; a variação
 * vem de pele, cabelo e roupa. As opções de aparência abaixo são as mesmas que o banco aceita
 * (game.check_appearance, migração 003): mudou aqui, mude lá.
 */

import { part, compose, newGrid, OUTLINE, SIZE } from "./pixel.js";
import { gearEquipment } from "./equipment.js";

// ------------------------------------------------------------ paletas (escuro, base, claro)

const RAMPS = {
    calca: ["#2b3445", "#414e66", "#5c6c8c"],
    bota: ["#2f1d12", "#4f321d", "#6e4829"],
    cinto: ["#24160d", "#3f2716", "#5e3c22"],
    metal: ["#4f5963", "#86939f", "#c4cdd6"],
    ouro: ["#8a5a12", "#d39a2a", "#f7d36a"],
    bronze: ["#5a3a1c", "#8a5a2c", "#b98447"],
    madeira: ["#3a2a20", "#5a4030", "#7a5a44"],
    roxo: ["#3b1f5c", "#6a3aa0", "#9b6ad6"]
};

const EYE_WHITE = "#f2f2f2", IRIS = "#2f4f86", PUPIL = "#0d0d14", MOUTH = "#6e2f2f", BLUSH = "rgba(232,110,110,0.35)";

// ------------------------------------------------------------ aparência escolhível

export const APPEARANCE_OPTIONS = {
    skin: [
        { key: "clara", label: "Clara", ramp: ["#b9805d", "#e8b893", "#fbd9bf"] },
        { key: "media", label: "Média", ramp: ["#8f5a3c", "#c08259", "#dca27a"] },
        { key: "escura", label: "Escura", ramp: ["#4f3020", "#74482f", "#97633f"] }
    ],
    hair: [
        { key: "curto", label: "Curto" },
        { key: "longo", label: "Longo" },
        { key: "raspado", label: "Raspado" }
    ],
    hairColor: [
        { key: "castanho", label: "Castanho", ramp: ["#2e1b10", "#4e2f1c", "#714629"], shine: "#8f5f3b" },
        { key: "preto", label: "Preto", ramp: ["#0e0d12", "#1f1d26", "#34313f"], shine: "#4d4a5c" },
        { key: "loiro", label: "Loiro", ramp: ["#8a6a2a", "#c9a14a", "#ecd07e"], shine: "#f6e3a8" },
        { key: "ruivo", label: "Ruivo", ramp: ["#5e1f10", "#93391c", "#c25a2e"], shine: "#de8250" },
        { key: "grisalho", label: "Grisalho", ramp: ["#5a5a62", "#8e8e98", "#c2c2ca"], shine: "#e2e2e8" }
    ],
    tunic: [
        { key: "marrom", label: "Marrom", ramp: ["#5e4b2c", "#8c7449", "#b39767"] },
        { key: "verde", label: "Verde", ramp: ["#2d4a2b", "#46703f", "#6a9a5c"] },
        { key: "azul", label: "Azul", ramp: ["#26395e", "#3a5689", "#5a7cb5"] },
        { key: "vinho", label: "Vinho", ramp: ["#4d1a24", "#7a2a39", "#a54456"] }
    ]
};

export const DEFAULT_APPEARANCE = { skin: "media", hair: "curto", hairColor: "castanho", tunic: "marrom" };

const option = (group, key) =>
    APPEARANCE_OPTIONS[group].find((o) => o.key === key) ?? APPEARANCE_OPTIONS[group].find((o) => o.key === DEFAULT_APPEARANCE[group]);

/** Aparência com só valores conhecidos (o que vier estranho volta ao padrão). */
export function normalizeAppearance(appearance = {}) {
    return Object.fromEntries(Object.keys(DEFAULT_APPEARANCE).map((group) => [group, option(group, appearance?.[group]).key]));
}

// ------------------------------------------------------------ camadas e encaixes

/** Ordem das camadas, de trás para frente (docs/personagem.md, tabela de encaixes). */
export const LAYERS = [
    "auraTras", "capaTras", "pernas", "pes", "roupa", "peitoral", "cintura", "bracos", "maos",
    "ombros", "cabeca", "cabelo", "elmo", "capaFrente", "maoPrincipal", "maoSecundaria", "auraFrente"
];

/** Encaixe de equipamento → camadas que ele ocupa. Capa e aura têm parte de trás e da frente. */
export const SLOTS = {
    aura: ["auraTras", "auraFrente"],
    capa: ["capaTras", "capaFrente"],
    pernas: ["pernas"],
    botas: ["pes"],
    peitoral: ["peitoral"],
    cinto: ["cintura"],
    bracadeiras: ["bracos"],
    luvas: ["maos"],
    ombreiras: ["ombros"],
    elmo: ["elmo"],
    maoPrincipal: ["maoPrincipal"],
    maoSecundaria: ["maoSecundaria"]
};

/** Camadas que não respiram (pernas e pés ficam fixos; o resto desce 1 px). */
const LOWER_LAYERS = new Set(["pernas", "pes"]);

// ------------------------------------------------------------ corpo base

function baseLayers({ skin, hair, hairColor, tunic }, b) {

    const pele = skin.ramp, cabelo = hairColor.ramp, roupa = tunic.ramp;
    const L = Object.fromEntries(LAYERS.map((name) => [name, { parts: [], details: [] }]));

    L.pernas.parts.push(part(RAMPS.calca, { shadow: 1 }).rect(26, 48, 30, 55).rect(34, 48, 38, 55));
    L.pes.parts.push(part(RAMPS.bota, { shadow: 1 }).rect(25, 56, 30, 59).rect(24, 58, 24, 59).rect(34, 56, 39, 59).rect(40, 58, 40, 59));

    // túnica de iniciante e mangas
    L.roupa.parts.push(part(roupa, { dy: b, shadow: 3 }).rect(23, 33, 41, 47).erase(23, 33, 23, 34).erase(41, 33, 41, 34).rect(22, 46, 42, 49));
    L.roupa.parts.push(part(roupa, { dy: b, shadow: 1 }).rect(19, 34, 22, 43).rect(42, 34, 45, 43));
    for (let y = 34; y <= 40; y++) if (y % 2) L.roupa.details.push([32, y + b, roupa[0]]); // cordão

    L.cintura.parts.push(part(RAMPS.cinto, { dy: b, shadow: 0 }).rect(23, 45, 41, 46));
    L.cintura.details.push(
        [31, 45 + b, RAMPS.ouro[2]], [32, 45 + b, RAMPS.ouro[1]], [33, 45 + b, RAMPS.ouro[1]],
        [31, 46 + b, RAMPS.ouro[1]], [32, 46 + b, RAMPS.ouro[0]], [33, 46 + b, RAMPS.ouro[0]]
    );

    L.maos.parts.push(part(pele, { dy: b, shadow: 1 }).ellipse(20.5, 45.5, 2, 2).ellipse(43.5, 45.5, 2, 2));

    // pescoço, cabeça e orelhas
    L.cabeca.parts.push(part(pele, { dy: b, shadow: 1 }).rect(30, 30, 34, 33));
    L.cabeca.parts.push(part(pele, { dy: b, shadow: 3 }).ellipse(32, 21, 11, 11).rect(20, 20, 20, 23).rect(44, 20, 44, 23));

    // cabelo
    if (hair.key === "raspado") {
        L.cabelo.parts.push(part(cabelo, { dy: b, shadow: 1 })
            .ellipse(32, 17, 11.5, 7.5).erase(0, 15, 63, 63)
            .rect(21, 14, 22, 18).rect(42, 14, 43, 18));
    } else {
        const p = part(cabelo, { dy: b, shadow: 2 })
            .ellipse(32, 17, 12.5, 9).erase(0, 18, 63, 63)
            .poly([[20, 15], [24, 15], [23, 27], [20, 24]])
            .poly([[40, 15], [45, 15], [44, 24], [41, 27]])
            .poly([[23, 16], [27, 16], [25, 21]])
            .poly([[26, 16], [33, 16], [30, 22]])
            .poly([[32, 16], [38, 16], [36, 20]])
            .poly([[37, 16], [41, 16], [41, 21]]);
        if (hair.key === "longo") {
            p.poly([[19, 15], [24, 15], [24, 35], [19, 33]]).poly([[40, 15], [45, 15], [45, 33], [40, 35]]);
        }
        L.cabelo.parts.push(p);
        for (const [x, y] of [[27, 10], [28, 10], [29, 10], [30, 10], [25, 11], [26, 11], [27, 11], [34, 10], [35, 10]]) {
            L.cabelo.details.push([x, y + b, hairColor.shine]);
        }
    }
    for (const x of [25, 26, 27, 37, 38, 39]) L.cabelo.details.push([x, 22 + b - 3, cabelo[0]]); // sobrancelhas

    return L;

}

function faceDetails(pele, b, blink) {

    const D = [], ey = 22 + b;

    if (blink) {
        for (const x of [26, 27, 28, 36, 37, 38]) D.push([x, ey + 1, OUTLINE]);
    } else {
        for (const ox of [26, 36]) {
            for (let y = ey; y <= ey + 2; y++) for (let x = ox; x <= ox + 2; x++) D.push([x, y, EYE_WHITE]);
            D.push([ox + 1, ey, IRIS], [ox + 1, ey + 1, PUPIL], [ox + 2, ey + 1, IRIS], [ox + 1, ey + 2, IRIS], [ox + 2, ey + 2, IRIS], [ox + 2, ey, EYE_WHITE]);
            for (let x = ox; x <= ox + 2; x++) D.push([x, ey - 1, OUTLINE]); // pálpebra
        }
    }

    D.push([32, ey + 3, pele[0]], [31, ey + 6, MOUTH], [32, ey + 6, MOUTH], [33, ey + 6, MOUTH], [30, ey + 5, MOUTH], [34, ey + 5, MOUTH]);
    D.push([26, ey + 4, BLUSH], [27, ey + 4, BLUSH], [37, ey + 4, BLUSH], [38, ey + 4, BLUSH]);

    return D;

}

// ------------------------------------------------------------ montagem

/**
 * Valida os equipamentos: um item por encaixe, encaixe conhecido, camadas do encaixe.
 * Item: { slot, hides?: [camadas], draw: (ctx) => ({ [camada]: { parts, details } }) }.
 * `ctx.b` é o deslocamento da respiração para a parte de cima (0 ou 1).
 */
export function checkEquipment(equipment = []) {

    const used = new Set();

    for (const item of equipment) {
        if (!SLOTS[item.slot]) throw new Error(`Encaixe desconhecido: ${item.slot}`);
        if (used.has(item.slot)) throw new Error(`Dois itens no encaixe ${item.slot}`);
        used.add(item.slot);
        for (const hidden of item.hides ?? []) if (!LAYERS.includes(hidden)) throw new Error(`Camada desconhecida: ${hidden}`);
    }

    return equipment;

}

/**
 * Monta o personagem 64×64 e devolve a grade de cores.
 * `breathe` 0/1 desce a parte de cima 1 px; `blink` fecha os olhos. Os itens de
 * `appearance.gear` (equipment.js) entram junto com `equipment`.
 */
export function buildCharacter({ appearance, breathe = 0, blink = false, equipment = [] } = {}) {

    const look = normalizeAppearance(appearance);
    const pieces = {
        skin: option("skin", look.skin), hair: option("hair", look.hair),
        hairColor: option("hairColor", look.hairColor), tunic: option("tunic", look.tunic)
    };

    const b = breathe ? 1 : 0;
    const layers = baseLayers(pieces, b);
    const hidden = new Set();
    const glow = [];

    for (const item of checkEquipment([...gearEquipment(appearance?.gear), ...equipment])) {
        for (const name of item.hides ?? []) hidden.add(name);
        const drawn = item.draw({ b, lower: 0 }) ?? {};
        for (const [name, content] of Object.entries(drawn)) {
            if (name === "under") { glow.push(...content); continue; }
            if (!SLOTS[item.slot].includes(name)) throw new Error(`${item.slot} não desenha na camada ${name}`);
            layers[name].parts.push(...(content.parts ?? []).map((p) => (LOWER_LAYERS.has(name) ? Object.assign(p, { dy: 0 }) : p)));
            layers[name].details.push(...(content.details ?? []));
        }
    }

    const parts = [], details = [];
    for (const name of LAYERS) {
        if (hidden.has(name)) continue;
        parts.push(...layers[name].parts);
        details.push(...layers[name].details);
    }

    // O rosto vem por cima, depois das camadas: só some se a cabeça for oculta.
    if (!hidden.has("cabeca")) details.push(...faceDetails(pieces.skin.ramp, b, blink));

    // sombra no chão, por baixo de tudo
    const under = [];
    for (let x = 18; x <= 46; x++) {
        for (const y of [60, 61]) if (((x - 32) / 14.5) ** 2 + ((y - 60.5) / 1.6) ** 2 <= 1) under.push([x, y, "rgba(0,0,0,0.35)"]);
    }

    return compose(parts, details, [...under, ...glow]);

}

// ------------------------------------------------------------ patentes e moldura

export const RANKS = {
    NOVATO: { label: "Novato", level: 1, border: RAMPS.madeira, gem: null },
    APRENDIZ: { label: "Aprendiz", level: 5, border: RAMPS.bronze, gem: null },
    AVENTUREIRO: { label: "Aventureiro", level: 10, border: RAMPS.metal, gem: RAMPS.ouro },
    VETERANO: { label: "Veterano", level: 20, border: RAMPS.ouro, gem: RAMPS.ouro },
    MESTRE: { label: "Mestre", level: 35, border: RAMPS.roxo, gem: RAMPS.ouro },
    LENDA: { label: "Lenda", level: 50, border: RAMPS.ouro, gem: RAMPS.roxo }
};

/** Mesma regra do banco (game.rank_for_level). */
export function rankForLevel(level) {
    const n = Number(level) || 1;
    return Object.entries(RANKS).reduce((found, [key, r]) => (n >= r.level ? key : found), "NOVATO");
}

export const FRAME_SIZE = 80;

/** Moldura de 80 px com o personagem no meio. Muda de material com a patente. */
export function frameCharacter(characterGrid, rankKey = "NOVATO") {

    const rank = RANKS[rankKey] ?? RANKS.NOVATO;
    const F = FRAME_SIZE, off = 8, [md, mb, ml] = rank.border;
    const g = newGrid(F);

    for (let y = 0; y < F; y++) {
        for (let x = 0; x < F; x++) {
            const d = Math.min(x, y, F - 1 - x, F - 1 - y);
            if (d === 0 || d === 4) g[y][x] = OUTLINE;
            else if (d === 1) g[y][x] = ml;
            else if (d === 2) g[y][x] = mb;
            else if (d === 3) g[y][x] = md;
            else g[y][x] = y > F * 0.8 ? ((x + y) % 2 ? "#262e44" : "#1f2638") : "#1b2132";
        }
    }

    if (rank.gem) {
        const [od, ob, ol] = rank.gem;
        for (const [cx, cy] of [[2, 2], [F - 3, 2], [2, F - 3], [F - 3, F - 3]]) {
            for (let y = -3; y <= 3; y++) {
                for (let x = -3; x <= 3; x++) {
                    const d = Math.abs(x) + Math.abs(y), px = cx + x, py = cy + y;
                    if (px < 0 || py < 0 || px >= F || py >= F) continue;
                    g[py][px] = d === 3 ? OUTLINE : d === 2 ? od : d === 1 ? ob : ol;
                }
            }
        }
        // emblema no topo: escudo com estrela
        const ex = F >> 1;
        for (let y = 0; y <= 8; y++) {
            for (let x = -5; x <= 5; x++) {
                const w = y < 5 ? 5 : 5 - (y - 4);
                if (Math.abs(x) > w) continue;
                g[y][ex + x] = Math.abs(x) === w || y === 0 || y === 8 ? OUTLINE : x > 1 ? od : x < -1 ? ol : ob;
            }
        }
        g[3][ex] = ol; g[4][ex - 1] = ol; g[4][ex] = "#fff6cf"; g[4][ex + 1] = ol; g[5][ex] = ol;
    }

    const out = g.map((row) => row.slice());
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) if (characterGrid[y][x]) out[y + off - 2][x + off] = characterGrid[y][x];
    }
    // a borda volta por cima, para o personagem não invadir a moldura
    for (let y = 0; y < F; y++) {
        for (let x = 0; x < F; x++) {
            if (Math.min(x, y, F - 1 - x, F - 1 - y) <= 4 || (rank.gem && y <= 8 && Math.abs(x - 40) <= 5)) out[y][x] = g[y][x];
        }
    }

    return out;

}

/** Busto: cabeça e ombros, 40×40 recortados da mesma montagem. */
export const BUST = { x: 12, y: 4, size: 40 };
