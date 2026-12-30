/**
 * ============================================================
 * Daily Level Up
 * Desenho dos equipamentos (versão 1.4)
 * ============================================================
 *
 * Uma função por item, pela mesma chave da tabela equipment_items (migração 014). Cada uma
 * devolve as camadas do encaixe (parts.js, SLOTS) e, se quiser, `under`: pixels que só
 * aparecem onde não há corpo (o brilho da aura). Coordenadas no corpo base de 64×64: cabeça
 * centrada em (32, 21), tronco de 23 a 41 × 33 a 47, mãos em (20, 45) e (44, 45).
 */

import { part } from "./pixel.js";

const R = {
    couro: ["#4a2e1a", "#7a4e2c", "#a8744a"],
    capuz: ["#4a3a26", "#6e5838", "#94784e"],
    metal: ["#4f5963", "#86939f", "#c4cdd6"],
    ouro: ["#8a5a12", "#d39a2a", "#f7d36a"],
    madeira: ["#5a3c22", "#8a6038", "#b98a55"],
    cabo: ["#2f1d12", "#4f321d", "#6e4829"],
    vermelho: ["#6e1a1a", "#a82a2a", "#d64a3a"],
    azul: ["#1e2f6e", "#2f4fa8", "#4f7ad6"],
    verde: ["#1f4a24", "#2f7a36", "#4fa853"],
    roxo: ["#3b1f5c", "#6a3aa0", "#9b6ad6"],
    lich: ["#1a1424", "#2e2440", "#4a3c66"],
    pedra: ["#3c4038", "#646a5c", "#8e9682"],
    osso: ["#7a6a4a", "#bfae80", "#e8dcb4"],
    escama: ["#1c4a3a", "#2e7a5c", "#4fae86"],
    kraken: ["#1a4a5a", "#2e7a8e", "#5ab4c4"],
    asa: ["#9aa4b4", "#d8dee8", "#ffffff"],
    papel: ["#b8ad90", "#e8e0c8", "#fffaf0"],
    orbe: ["#1e4a8e", "#3a8ae0", "#a8dcff"]
};
const GEM_RED = "#e04040", GEM_BLUE = "#4a8ae8", GEM_PURPLE = "#b06aff";

/** Espelha um ponto em torno do centro do rosto (olhos em 26 e 38). */
const mirror = (points) => points.map(([x, y]) => [64 - x, y]);
const dot = (b, color) => ([x, y]) => [x, y + b, color];

// ------------------------------------------------------------ elmo

const capuz = (ramp) => ({ b }) => ({
    elmo: {
        parts: [part(ramp, { dy: b, shadow: 2 }).ellipse(32, 19, 13.5, 12.5).erase(22, 17, 42, 40).rect(21, 30, 43, 33)],
        details: [...[17, 19, 21, 23, 25, 27].map((y) => [21, y + b, ramp[0]]), ...[17, 19, 21, 23, 25, 27].map((y) => [43, y + b, ramp[0]])]
    }
});

function helmet(ramp, b) {
    return part(ramp, { dy: b, shadow: 2 })
        .ellipse(32, 16, 12.5, 9.5).erase(0, 19, 63, 63)
        .rect(19, 15, 45, 18).rect(19, 18, 21, 27).rect(43, 18, 45, 27).rect(31, 18, 33, 23);
}
const rivets = (b) => [[21, 16], [27, 16], [37, 16], [43, 16]].map(dot(b, R.metal[2]));

const ELMO = {
    capuz_marrom: capuz(R.capuz),
    capuz_verde: capuz(R.verde),
    elmo_ferro: ({ b }) => ({ elmo: { parts: [helmet(R.metal, b)], details: rivets(b) } }),
    elmo_alado: ({ b }) => {
        const wing = [[19, 15], [11, 6], [13, 12], [10, 13], [14, 17], [19, 19]];
        return { elmo: { parts: [helmet(R.metal, b), part(R.asa, { dy: b, shadow: 1 }).poly(wing).poly(mirror(wing))], details: rivets(b) } };
    },
    coroa: ({ b }) => ({
        elmo: {
            parts: [part(R.ouro, { dy: b, shadow: 1 }).rect(22, 9, 42, 12)
                .poly([[22, 9], [24, 3], [26, 9]]).poly([[30, 9], [32, 1], [34, 9]]).poly([[38, 9], [40, 3], [42, 9]])],
            details: [[32, 10, GEM_RED], [32, 11, GEM_RED], [26, 10, GEM_BLUE], [38, 10, GEM_BLUE], [32, 4, GEM_RED]].map(([x, y, c]) => [x, y + b, c])
        }
    }),
    chifres_dragao: ({ b }) => {
        const horn = [[21, 14], [15, 3], [18, 2], [25, 11]];
        return {
            elmo: {
                parts: [part(R.osso, { dy: b, shadow: 1 }).poly(horn).poly(mirror(horn))],
                details: [[17, 5], [19, 8], [47, 5], [45, 8]].map(dot(b, R.osso[0]))
            }
        };
    }
};

// ------------------------------------------------------------ peitoral

const plate = (ramp, b, y1 = 45) => part(ramp, { dy: b, shadow: 3 }).rect(23, 33, 41, y1).erase(23, 33, 23, 34).erase(41, 33, 41, 34);

const PEITORAL = {
    gibao_couro: ({ b }) => ({
        peitoral: { parts: [plate(R.couro, b, 44)], details: [[31, 35], [33, 36], [31, 37], [33, 38], [31, 39], [33, 40]].map(dot(b, R.couro[2])) }
    }),
    manto_sabio: ({ b }) => ({
        peitoral: {
            parts: [part(R.azul, { dy: b, shadow: 3 }).poly([[24, 33], [40, 33], [44, 55], [20, 55]])],
            details: [[27, 40], [37, 46], [29, 51], [35, 37], [26, 50], [38, 52]].map(dot(b, R.ouro[2]))
        }
    }),
    cota_malha: ({ b }) => {
        const rings = [];
        for (let y = 35; y <= 45; y += 2) for (let x = 24 + (y % 4 === 1 ? 1 : 0); x <= 40; x += 2) rings.push([x, y + b, R.metal[0]]);
        return { peitoral: { parts: [plate(R.metal, b, 46)], details: rings } };
    },
    armadura_ouro: ({ b }) => ({
        peitoral: {
            parts: [plate(R.ouro, b)],
            details: [
                ...[25, 26, 27, 28, 29, 35, 36, 37, 38, 39].flatMap((x) => [[x, 40 + b, R.ouro[0]], [x, 43 + b, R.ouro[0]]]),
                ...[[31, 36], [32, 36], [33, 36], [31, 37], [32, 37], [33, 37]].map(dot(b, GEM_RED)), [31, 36 + b, "#ffb0b0"]
            ]
        }
    }),
    couraca_golem: ({ b }) => ({
        peitoral: {
            parts: [plate(R.pedra, b, 46)],
            details: [
                ...[[25, 35], [26, 35], [26, 36], [38, 41], [39, 41], [39, 42], [29, 44], [30, 44]].map(dot(b, "#5a8a3a")),
                ...[[34, 34], [35, 35], [35, 36], [36, 37], [27, 39], [28, 40], [28, 41]].map(dot(b, R.pedra[0]))
            ]
        }
    })
};

// ------------------------------------------------------------ capa

const cape = (ramp, { torn = false } = {}) => ({ b }) => {
    const back = part(ramp, { dy: b, shadow: 4 }).poly([[22, 31], [42, 31], [48, 58], [16, 58]]);
    if (torn) back.erase(17, 56, 19, 58).erase(24, 57, 26, 58).erase(31, 56, 33, 58).erase(39, 57, 41, 58).erase(45, 55, 47, 58);
    return {
        capaTras: { parts: [back], details: [] },
        capaFrente: { parts: [part(ramp, { dy: b, shadow: 1 }).rect(22, 31, 42, 32)], details: [[31, 32], [32, 32], [33, 32]].map(dot(b, R.ouro[2])) }
    };
};

const CAPA = {
    capa_vermelha: cape(R.vermelho),
    capa_azul: cape(R.azul),
    capa_verde: cape(R.verde),
    capa_roxa: cape(R.roxo),
    capa_dourada: cape(R.ouro),
    capa_lich: cape(R.lich, { torn: true }),
    // Conquista "Persistente": manto escuro com barra dourada.
    capa_persistencia: (ctx) => {
        const c = cape(R.lich)(ctx);
        c.capaTras.details.push(...[18, 22, 26, 30, 34, 38, 42, 46].map((x) => [x, 56 + ctx.b, R.ouro[2]]), ...[17, 47].map((x) => [x, 57 + ctx.b, R.ouro[1]]));
        c.capaFrente.details.push([30, 32 + ctx.b, GEM_PURPLE], [34, 32 + ctx.b, GEM_PURPLE]);
        return c;
    }
};

// ------------------------------------------------------------ arma (mão do lado esquerdo da tela)

const sword = (blade, guard, { top = 24, wide = false } = {}) => ({ b }) => ({
    maoPrincipal: {
        parts: [
            part(blade, { dy: b, shadow: 1 }).rect(wide ? 19 : 20, top, wide ? 22 : 21, 41).poly([[wide ? 19 : 20, top], [20.5, top - 3], [wide ? 22 : 21, top]]),
            part(guard, { dy: b, shadow: 1 }).rect(wide ? 15 : 17, 42, wide ? 26 : 24, 43).rect(20, 49, 21, 49),
            part(R.cabo, { dy: b, shadow: 0 }).rect(20, 44, 21, 48)
        ],
        details: []
    }
});

const ARMA = {
    espada_madeira: sword(R.madeira, R.cabo, { top: 28, wide: true }),
    espada_ferro: sword(R.metal, R.couro),
    espada_dourada: sword(R.ouro, R.vermelho),
    espada_lendaria: (ctx) => {
        const s = sword(R.metal, R.ouro, { top: 17, wide: true })(ctx);
        s.maoPrincipal.details.push(...[[20, 22], [21, 26], [20, 30], [21, 34], [20, 38], [20, 42], [21, 42]].map(dot(ctx.b, GEM_PURPLE)));
        return s;
    },
    cajado: ({ b }) => ({
        maoPrincipal: {
            parts: [part(R.madeira, { dy: b, shadow: 1 }).rect(20, 15, 21, 58), part(R.orbe, { dy: b, shadow: 1 }).ellipse(20.5, 11.5, 3, 3)],
            details: [[19, 10, "#ffffff"]].map(([x, y, c]) => [x, y + b, c])
        }
    }),
    // Conquista "Duelista": florete fino com guarda em arco.
    espada_duelista: ({ b }) => ({
        maoPrincipal: {
            parts: [
                part(R.metal, { dy: b, shadow: 0 }).rect(20, 16, 20, 41),
                part(R.ouro, { dy: b, shadow: 1 }).rect(17, 42, 24, 42).rect(17, 43, 17, 47).rect(24, 43, 24, 45),
                part(R.cabo, { dy: b, shadow: 0 }).rect(20, 43, 21, 48)
            ],
            details: [[20, 15, R.metal[2]], [20, 49, GEM_RED], [21, 49, GEM_RED]].map(([x, y, c]) => [x, y + b, c])
        }
    }),
    tridente_kraken: ({ b }) => ({
        maoPrincipal: {
            parts: [part(R.kraken, { dy: b, shadow: 1 })
                .rect(20, 17, 21, 57).rect(16, 10, 17, 17).rect(20, 7, 21, 17).rect(24, 10, 25, 17).rect(16, 16, 25, 17)],
            details: [[16, 10], [20, 7], [24, 10]].map(dot(b, R.kraken[2]))
        }
    })
};

// ------------------------------------------------------------ escudo (mão do lado direito da tela)

const kite = [[41, 35], [51, 35], [51, 43], [46, 51], [41, 43]];

const ESCUDO = {
    escudo_madeira: ({ b }) => ({
        maoSecundaria: {
            parts: [part(R.madeira, { dy: b, shadow: 2 }).rect(41, 36, 51, 46).poly([[41, 46], [51, 46], [46, 51]])],
            details: [
                ...[37, 38, 39, 40, 43, 44, 45, 46, 47].flatMap((y) => [[44, y + b, R.madeira[0]], [48, y + b, R.madeira[0]]]),
                ...[[45, 41], [46, 41], [47, 41], [45, 42], [46, 42], [47, 42]].map(dot(b, R.metal[1]))
            ]
        }
    }),
    escudo_ferro: ({ b }) => ({
        maoSecundaria: { parts: [part(R.metal, { dy: b, shadow: 2 }).poly(kite)], details: [42, 43, 44, 45, 46, 47, 48, 49, 50].map((x) => [x, 39 + b, R.metal[0]]) }
    }),
    escudo_dourado: ({ b }) => ({
        maoSecundaria: {
            parts: [part(R.ouro, { dy: b, shadow: 2 }).poly(kite)],
            details: [...[[45, 40], [46, 40], [47, 40], [45, 41], [46, 41], [47, 41], [45, 42], [46, 42], [47, 42]].map(dot(b, GEM_PURPLE)), [45, 40 + b, "#e8d0ff"]]
        }
    }),
    escudo_hidra: ({ b }) => {
        const scales = [];
        for (let y = 37; y <= 49; y += 2) for (let x = 42 + ((y - 37) % 4 ? 1 : 0); x <= 50; x += 2) {
            if (((x - 46) / 5) ** 2 + ((y - 43) / 7) ** 2 < 0.8) scales.push([x, y + b, R.escama[0]]);
        }
        return { maoSecundaria: { parts: [part(R.escama, { dy: b, shadow: 2 }).ellipse(46, 43, 5.5, 7.5)], details: scales } };
    },
    // Conquista "Caçador de Chefões": escudo de osso com olho do chefe.
    escudo_cacador: ({ b }) => ({
        maoSecundaria: {
            parts: [part(R.osso, { dy: b, shadow: 2 }).poly(kite)],
            details: [
                ...[42, 44, 46, 48, 50].map((x) => [x, 36 + b, R.osso[0]]),
                ...[[45, 41], [46, 41], [47, 41], [45, 42], [47, 42], [45, 43], [46, 43], [47, 43]].map(dot(b, GEM_RED)), [46, 42 + b, "#1a0a0a"]
            ]
        }
    }),
    livro: ({ b }) => ({
        maoSecundaria: {
            parts: [part(R.roxo, { dy: b, shadow: 1 }).rect(41, 39, 48, 49), part(R.papel, { dy: b, shadow: 0 }).rect(49, 40, 50, 48)],
            // Anel (lua) na capa: nada de cruz.
            details: [[44, 43], [45, 43], [46, 43], [44, 44], [46, 44], [44, 45], [45, 45], [46, 45], [41, 39], [48, 39], [41, 49], [48, 49]].map(dot(b, R.ouro[2]))
        }
    })
};

// ------------------------------------------------------------ aura (brilho atrás do corpo e faíscas)

const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

const aura = (color, spark) => ({ b }) => {
    const glow = [];
    for (let y = 4; y < 62; y++) for (let x = 8; x < 57; x++) {
        const d = ((x - 32) / 22) ** 2 + ((y - 33) / 29) ** 2;
        if (d <= 1) glow.push([x, y, rgba(color, d > 0.78 ? 0.4 : d > 0.5 && (x + y) % 2 === 0 ? 0.26 : 0.12)]);
    }
    const sparks = [[13, 22], [51, 17], [11, 41], [53, 45], [17, 9], [47, 31]]
        .flatMap(([x, y]) => [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([px, py], i) => [px, py + b, i ? color : spark]));
    return { under: glow, auraFrente: { parts: [], details: sparks } };
};

const AURA = {
    aura_vigor: aura("#ef4444", "#ffd0d0"),
    aura_intellect: aura("#3b82f6", "#d0e4ff"),
    aura_spirit: aura("#a855f7", "#ecd8ff"),
    aura_charisma: aura("#f59e0b", "#fff0c8"),
    aura_discipline: aura("#22c55e", "#d4ffe0"),
    aura_quimera: aura("#c4b5fd", "#ffffff"),
    // Conquista "Fênix": chama laranja com faíscas que sobem.
    aura_fenix: (ctx) => {
        const a = aura("#f97316", "#fff3a0")(ctx);
        a.auraFrente.details.push(...[[22, 6], [32, 3], [42, 6], [27, 10], [37, 10]].map(([x, y]) => [x, y + ctx.b, "#ffd24a"]));
        return a;
    }
};

// ------------------------------------------------------------ catálogo

const SLOT_OF = { elmo: ["elmo", ELMO], peitoral: ["peitoral", PEITORAL], capa: ["capa", CAPA], arma: ["maoPrincipal", ARMA], escudo: ["maoSecundaria", ESCUDO], aura: ["aura", AURA] };

/** Chave do item → { slot do banco, encaixe do desenho, draw }. */
export const ITEM_ART = Object.fromEntries(Object.entries(SLOT_OF).flatMap(([slot, [fit, items]]) =>
    Object.entries(items).map(([key, draw]) => [key, { slot, fit, draw }])));

/** `appearance.gear` ({espaço: item}) → lista de equipamentos para o montador. Item desconhecido é ignorado. */
export function gearEquipment(gear) {
    if (!gear || typeof gear !== "object") return [];
    return Object.entries(gear)
        .map(([slot, key]) => ITEM_ART[key]?.slot === slot ? { slot: ITEM_ART[key].fit, draw: ITEM_ART[key].draw } : null)
        .filter(Boolean);
}
