/**
 * ============================================================
 * Daily Level Up
 * Chefões do time em pixel art (128×128, o dobro do personagem em cada lado)
 * ============================================================
 *
 * Mesma técnica do personagem: peças com 3 tons, luz de cima à esquerda e contorno na
 * silhueta. A ordem das peças é de trás para a frente.
 */

import { part, compose, paint } from "./pixel.js";

export const BOSS_SIZE = 128;

const P = (ramp, shadow = 3) => part(ramp, { shadow, size: BOSS_SIZE, volume: true });

/** Sombra no chão, por baixo do contorno. */
const floor = (cx, rx, y = 121) => {
    const px = [];
    for (let x = cx - rx; x <= cx + rx; x++) for (let dy = -2; dy <= 2; dy++) {
        if (((x - cx) / rx) ** 2 + (dy / 2.5) ** 2 <= 1) px.push([x, y + dy, "#0b0812"]);
    }
    return px;
};

const R = {
    verde: ["#1f4a3a", "#2f7a55", "#58b878"],
    verdeClaro: ["#5f8a3a", "#93c25a", "#cfe88c"],
    roxo: ["#3a1f5c", "#6a35a0", "#9d6bd8"],
    roxoEsc: ["#24133b", "#3e2266", "#5d3890"],
    pedra: ["#3f3f4c", "#6b6b7c", "#9b9bab"],
    musgo: ["#2c4a24", "#4b7a35", "#76a84f"],
    rosa: ["#6b1f3a", "#b23a5e", "#e8708f"],
    tela: ["#0f2a4a", "#1f6fd0", "#7fd3ff"],
    preto: ["#141019", "#24202c", "#3a3446"],
    osso: ["#8c8577", "#c9c2ae", "#efe9d6"],
    manto: ["#2a1240", "#4a1f6e", "#7340a0"],
    ouro: ["#7a5410", "#c99a24", "#f6d55c"],
    leao: ["#6b3d14", "#b06a24", "#e3a14b"],
    juba: ["#4a2410", "#7a3c14", "#b06428"],
    cabra: ["#6e6a62", "#a9a49a", "#ddd8cc"],
    cobra: ["#2c4a1a", "#4f8a2a", "#86c24a"],
    areia: ["#6b5530", "#a8874a", "#d9be7c"],
    vidro: ["#3a6a8a", "#7fb8d8", "#d4f0ff"]
};

/** Linha de pixels (Bresenham), para membranas, rachaduras e dobras. */
function line(x0, y0, x1, y1, c) {
    const px = [];
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
        px.push([x0, y0, c]);
        if (x0 === x1 && y0 === y1) return px;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
    }
}

/** Escamas em arco, uma fileira sim outra não deslocada. */
const scales = (x0, y0, x1, y1, c) => {
    const px = [];
    for (let y = y0; y <= y1; y += 5) for (let x = x0 + ((y - y0) / 5 % 2) * 3; x <= x1; x += 6) px.push([x, y, c], [x + 1, y + 1, c], [x + 2, y + 1, c], [x + 3, y, c]);
    return px;
};

const EYE_RED = "#ff4040";
const EYE_GLOW = "#fff27a";
const GHOST = "#7dffb0";

/** Olho de 4×3: íris, pupila em fenda e brilho. */
const eye = (x, y, color = EYE_RED) => [
    ...[0, 1, 2, 3].flatMap((dx) => [0, 1, 2].map((dy) => [x + dx, y + dy, color])),
    [x + 2, y, "#1a0a0a"], [x + 2, y + 1, "#1a0a0a"], [x + 2, y + 2, "#1a0a0a"], [x, y, "#ffffff"]
];

function dragon() {
    const tail = P(R.verde).poly([[20, 112], [6, 96], [10, 80], [18, 88], [16, 100], [30, 108]]);
    const wingL = P(R.verdeClaro, 2).poly([[34, 58], [8, 24], [22, 30], [26, 18], [36, 30], [42, 22], [48, 46]]);
    const wingR = P(R.verdeClaro, 2).poly([[86, 54], [112, 18], [106, 34], [120, 36], [104, 50], [114, 58], [90, 66]]);
    const body = P(R.verde).ellipse(60, 88, 30, 26);
    const belly = P(R.areia, 2).ellipse(62, 94, 17, 18);
    const legL = P(R.verde).rect(32, 100, 46, 116).ellipse(38, 116, 10, 4);
    const legR = P(R.verde).rect(74, 100, 88, 116).ellipse(82, 116, 10, 4);
    const neck = P(R.verde).poly([[64, 70], [78, 40], [92, 44], [84, 74]]);
    const head = P(R.verde).ellipse(88, 36, 16, 12).rect(92, 34, 112, 46);
    const horn1 = P(R.osso, 1).poly([[80, 26], [72, 8], [86, 22]]);
    const horn2 = P(R.osso, 1).poly([[92, 24], [96, 6], [100, 24]]);
    // Ampulheta rachada na barriga: o tempo que ele rouba.
    const glass = P(R.vidro, 1).poly([[54, 84], [70, 84], [62, 96]]).poly([[54, 108], [70, 108], [62, 96]]);
    const frame = P(R.ouro, 1).rect(52, 82, 72, 84).rect(52, 108, 72, 110);
    const sand = P(R.areia, 1).poly([[57, 107], [67, 107], [62, 100]]);
    const details = [
        ...eye(94, 34), [110, 42, "#0b1a12"], [108, 42, "#0b1a12"],
        ...[96, 100, 104, 108].map((x) => [x, 47, "#efe9d6"]),
        [61, 90, "#2a1a08"], [62, 91, "#2a1a08"], [63, 92, "#2a1a08"],
        ...line(34, 56, 14, 28, "#3f6a26"), ...line(36, 50, 26, 22, "#3f6a26"), ...line(40, 48, 40, 26, "#3f6a26"),
        ...line(88, 58, 108, 24, "#3f6a26"), ...line(92, 58, 114, 40, "#3f6a26"),
        ...[[36, 112], [40, 112], [44, 112], [78, 112], [82, 112], [86, 112]].map(([x, y]) => [x, y + 4, "#efe9d6"])
    ];
    return compose([tail, wingL, wingR, body, legL, legR, neck, head, horn1, horn2, belly, frame, glass, sand], details, floor(58, 36));
}

function hydra() {
    const necks = [
        P(R.roxo).poly([[46, 86], [22, 50], [34, 44], [58, 80]]),
        P(R.roxo).poly([[58, 80], [60, 30], [72, 30], [72, 80]]),
        P(R.roxo).poly([[70, 80], [96, 46], [106, 54], [84, 88]])
    ];
    const heads = [
        P(R.roxo).ellipse(26, 42, 13, 10).rect(4, 42, 20, 50),
        P(R.roxo).ellipse(66, 24, 13, 11),
        P(R.roxo).ellipse(102, 46, 13, 10).rect(106, 46, 124, 54)
    ];
    const body = P(R.roxo).ellipse(64, 98, 36, 22);
    const belly = P(R.roxoEsc, 2).ellipse(64, 104, 22, 12);
    const feet = P(R.roxoEsc).ellipse(38, 116, 12, 5).ellipse(90, 116, 12, 5);
    // Cada cabeça olha para uma distração: sino, balão de mensagem, coração de curtida.
    const bell = P(R.ouro, 1).ellipse(66, 6, 5, 4).rect(61, 7, 71, 10);
    const bubble = P(R.tela, 1).rect(2, 18, 18, 28).poly([[6, 28], [10, 28], [6, 33]]);
    const heart = P(R.rosa, 1).ellipse(112, 28, 4, 4).ellipse(120, 28, 4, 4).poly([[108, 29], [124, 29], [116, 38]]);
    const details = [
        ...eye(22, 40, EYE_GLOW), ...eye(62, 22, EYE_GLOW), ...eye(68, 22, EYE_GLOW), ...eye(104, 44, EYE_GLOW),
        [66, 30, "#1a0a26"], [64, 31, "#1a0a26"], [68, 31, "#1a0a26"],
        [6, 22, "#ffffff"], [9, 22, "#ffffff"], [12, 22, "#ffffff"], [66, 11, "#7a5410"]
    ];
    return compose([...necks, ...heads, body, feet, belly, bell, bubble, heart], [...details, ...scales(44, 86, 84, 110, "#4d2880")], floor(64, 44));
}

function golem() {
    const ground = P(R.pedra).ellipse(64, 118, 50, 6);
    const body = P(R.pedra).poly([[26, 112], [22, 60], [40, 40], [88, 40], [106, 60], [102, 112]]);
    const head = P(R.pedra).rect(44, 18, 84, 44).erase(44, 18, 46, 20).erase(82, 18, 84, 20);
    const armL = P(R.pedra).rect(8, 58, 26, 104).ellipse(17, 106, 11, 8);
    const armR = P(R.pedra).rect(102, 58, 120, 104).ellipse(111, 106, 11, 8);
    const moss = P(R.musgo, 1).ellipse(52, 18, 10, 4).ellipse(76, 20, 8, 3).ellipse(30, 60, 8, 4).ellipse(104, 60, 7, 3)
        .rect(40, 40, 46, 44).rect(80, 40, 86, 43);
    const rune = P(R.verdeClaro, 1).poly([[64, 62], [74, 74], [64, 86], [54, 74]]).erase(62, 72, 66, 76);
    // Olhos semicerrados e o "Zzz" do sono eterno.
    const details = [
        ...[54, 55, 56, 57, 58].map((x) => [x, 30, "#1a1a22"]), ...[70, 71, 72, 73, 74].map((x) => [x, 30, "#1a1a22"]),
        ...[54, 55, 56, 57, 58].map((x) => [x, 31, EYE_GLOW]), ...[70, 71, 72, 73, 74].map((x) => [x, 31, EYE_GLOW]),
        ...[58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69].map((x) => [x, 38, "#2a2a33"]),
        ...[[96, 8], [97, 8], [98, 8], [98, 9], [97, 10], [96, 11], [96, 12], [97, 12], [98, 12]].map(([x, y]) => [x, y, "#cfe0ff"]),
        ...[[104, 2], [105, 2], [105, 3], [104, 4], [104, 5], [105, 5]].map(([x, y]) => [x, y, "#cfe0ff"]),
        ...line(34, 70, 44, 88, "#2f2f3a"), ...line(44, 88, 40, 100, "#2f2f3a"), ...line(90, 80, 84, 96, "#2f2f3a"),
        ...line(50, 24, 54, 28, "#2f2f3a"), ...line(12, 74, 18, 82, "#2f2f3a"), ...line(112, 66, 108, 76, "#2f2f3a"),
        [64, 74, "#f6ffd0"], [63, 74, "#f6ffd0"], [65, 74, "#f6ffd0"]
    ];
    return compose([ground, armL, armR, body, head, moss, rune], details);
}

function kraken() {
    const tentacles = [
        [[30, 76], [6, 96], [4, 118], [14, 112], [16, 100], [40, 86]],
        [[42, 84], [26, 110], [36, 124], [40, 112], [52, 90]],
        [[60, 88], [58, 124], [68, 124], [70, 90]],
        [[78, 88], [90, 112], [96, 124], [100, 110], [88, 84]],
        [[94, 78], [118, 94], [124, 116], [112, 110], [110, 98], [88, 86]]
    ].map((pts) => P(R.rosa).poly(pts));
    const armUp = P(R.rosa).poly([[86, 60], [108, 40], [116, 46], [94, 70]]);
    const head = P(R.rosa).ellipse(62, 50, 34, 38);
    const spots = P(R.rosa.map(() => R.rosa[0]), 0).ellipse(48, 30, 3, 3).ellipse(72, 24, 4, 3).ellipse(80, 44, 3, 3).ellipse(40, 50, 2, 2);
    // O celular que ele não larga: a luz da tela no rosto.
    const phone = P(R.preto, 1).rect(104, 14, 122, 46);
    const screen = P(R.tela, 0).rect(106, 17, 120, 42);
    const details = [
        ...eye(46, 56, "#7fd3ff"), ...eye(70, 56, "#7fd3ff"), ...eye(47, 57, "#7fd3ff"), ...eye(71, 57, "#7fd3ff"),
        ...[108, 110, 112, 114, 116].map((x) => [x, 22, "#ffffff"]), ...[108, 110, 112].map((x) => [x, 27, "#ffffff"]),
        [118, 36, "#ff4040"], [119, 36, "#ff4040"], [118, 37, "#ff4040"], [119, 37, "#ff4040"],
        ...[54, 56, 58, 60, 62, 64, 66, 68].map((x) => [x, 72, "#4a0f24"]),
        ...[[10, 104], [12, 96], [18, 90], [34, 112], [36, 104], [44, 96], [62, 104], [62, 112], [64, 120], [92, 110], [88, 100],
            [114, 104], [110, 96], [104, 92], [98, 58], [104, 52]].flatMap(([x, y]) => [[x, y, "#f6b3c4"], [x + 1, y, "#f6b3c4"], [x, y + 1, "#8a2a46"]])
    ];
    return compose([...tentacles, head, spots, armUp, phone, screen], details, floor(64, 52));
}

function lich() {
    const robe = P(R.manto).poly([[30, 120], [44, 52], [84, 52], [98, 120]]);
    const hood = P(R.manto).ellipse(64, 40, 22, 22);
    const skull = P(R.osso, 2).ellipse(64, 44, 13, 13).rect(56, 52, 72, 60);
    const armL = P(R.manto).poly([[44, 60], [20, 86], [28, 92], [50, 72]]);
    const handL = P(R.osso, 1).ellipse(22, 90, 5, 5);
    const staff = P(R.juba, 1).rect(98, 20, 102, 122);
    const orb = P(R.verdeClaro, 1).ellipse(100, 16, 9, 9);
    const armR = P(R.manto).poly([[82, 60], [98, 74], [96, 82], [78, 70]]);
    const crown = P(R.ouro, 1).rect(50, 18, 78, 22).poly([[50, 18], [54, 8], [58, 18]]).poly([[61, 18], [64, 4], [67, 18]]).poly([[70, 18], [74, 8], [78, 18]]);
    // O calendário de "amanhã eu faço", com o dia de hoje riscado.
    const calendar = P(R.osso, 1).rect(6, 64, 30, 88);
    const calTop = P(R.rosa, 1).rect(6, 64, 30, 69);
    const sash = P(R.ouro, 1).rect(46, 76, 82, 79);
    const details = [
        ...eye(58, 42, GHOST), ...eye(68, 42, GHOST),
        [64, 49, "#3a3426"], [63, 50, "#3a3426"], [65, 50, "#3a3426"],
        ...[58, 60, 62, 64, 66, 68, 70].map((x) => [x, 56, "#3a3426"]),
        ...[10, 14, 18, 22, 26].flatMap((x) => [[x, 74, "#6b6b7c"], [x, 80, "#6b6b7c"]]),
        ...[0, 1, 2, 3, 4].map((i) => [17 + i, 77 + i, "#e01a1a"]), ...[0, 1, 2, 3, 4].map((i) => [21 - i, 77 + i, "#e01a1a"]),
        [97, 12, "#ffffff"], [98, 12, "#ffffff"], [97, 13, "#ffffff"]
    ];
    return compose([robe, armL, staff, orb, hood, skull, armR, crown, sash, calendar, calTop, handL],
        [...details, ...line(52, 84, 46, 118, "#2a1240"), ...line(76, 84, 82, 118, "#2a1240"), ...line(64, 84, 64, 118, "#2a1240")], floor(64, 40));
}

function chimera() {
    const tail = P(R.cobra).poly([[16, 82], [4, 56], [10, 40], [16, 50], [12, 60], [26, 80]]);
    const snakeHead = P(R.cobra).ellipse(14, 36, 8, 6);
    const body = P(R.leao).ellipse(60, 84, 38, 22);
    const legs = P(R.leao).rect(28, 94, 40, 118).rect(46, 98, 56, 118).rect(70, 98, 80, 118).rect(86, 94, 98, 118);
    const goatNeck = P(R.cabra).rect(40, 50, 52, 70);
    const goatHead = P(R.cabra).ellipse(44, 44, 10, 9);
    const goatHorns = P(R.pedra, 1).poly([[38, 36], [30, 20], [40, 30]]).poly([[48, 34], [52, 16], [54, 34]]);
    const mane = P(R.juba).ellipse(94, 56, 26, 26);
    const lion = P(R.leao).ellipse(98, 58, 16, 15);
    const muzzle = P(R.areia, 1).ellipse(104, 66, 9, 6);
    // Todas as cabeças com olheira e cara de sono, e a xícara de café vazia.
    const cup = P(R.osso, 1).rect(108, 104, 122, 118).ellipse(124, 110, 3, 4);
    const details = [
        ...[90, 91, 92, 93].map((x) => [x, 54, "#1a0f08"]), ...[102, 103, 104, 105].map((x) => [x, 54, "#1a0f08"]),
        ...[90, 91, 92, 93].map((x) => [x, 55, EYE_GLOW]), ...[102, 103, 104, 105].map((x) => [x, 55, EYE_GLOW]),
        ...[90, 91, 92, 93].map((x) => [x, 57, "#5a2a5a"]), ...[102, 103, 104, 105].map((x) => [x, 57, "#5a2a5a"]),
        [103, 64, "#1a0f08"], [104, 64, "#1a0f08"], [105, 64, "#1a0f08"], ...[100, 102, 104, 106, 108].map((x) => [x, 70, "#4a2410"]),
        [41, 42, "#1a1a22"], [42, 42, "#1a1a22"], [46, 42, "#1a1a22"], [47, 42, "#1a1a22"],
        [11, 34, EYE_RED], [16, 34, EYE_RED], [8, 40, "#e01a1a"], [7, 41, "#e01a1a"],
        ...[[112, 98], [113, 96], [114, 94], [117, 99], [118, 97], [119, 95]].map(([x, y]) => [x, y, "#9b9bab"])
    ];
    return compose([tail, snakeHead, goatNeck, goatHead, goatHorns, legs, body, mane, lion, muzzle, cup],
        [...details, ...[[30, 118], [34, 118], [48, 118], [52, 118], [72, 118], [76, 118], [88, 118], [92, 118]].map(([x, y]) => [x, y, "#3a200a"]),
         ...line(80, 40, 86, 50, "#4a2410"), ...line(110, 42, 104, 50, "#4a2410"), [44, 50, "#5a5550"], [45, 50, "#5a5550"]], floor(64, 46));
}

// shortcut: o chefão é achado pelo nome que o banco sorteia (game.team_week na 011); se mudar lá, mude aqui.
const BOSSES = {
    "Dragão da Procrastinação": dragon,
    "Hidra das Distrações": hydra,
    "Golem da Preguiça": golem,
    "Kraken do Celular": kraken,
    "Lich do Amanhã Eu Faço": lich,
    "Quimera do Cansaço": chimera
};

const cache = new Map();

/** Grade 128×128 do chefão (o dragão se o nome for desconhecido). Derrotado fica cinza. */
export function bossGrid(name, { defeated = false } = {}) {
    const key = `${name}|${defeated}`;
    if (!cache.has(key)) {
        const grid = (BOSSES[name] ?? dragon)();
        cache.set(key, defeated ? grid.map((row) => row.map((c) => c && gray(c))) : grid);
    }
    return cache.get(key);
}

function gray(hex) {
    const n = parseInt(hex.slice(1), 16);
    const v = Math.round((((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) * 0.7);
    return `#${[v, v, v].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export const BOSS_NAMES = Object.keys(BOSSES);

/** Desenha num canvas; `scale` 2 dá 256 px. */
export function renderBoss(canvas, name, { defeated = false, scale = 2 } = {}) {
    paint(canvas, bossGrid(name, { defeated }), scale);
}
