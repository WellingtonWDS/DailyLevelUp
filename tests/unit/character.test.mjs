// Desenho do personagem: aparência, patentes, encaixes de equipamento e respiração.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    APPEARANCE_OPTIONS, DEFAULT_APPEARANCE, LAYERS, SLOTS, RANKS,
    normalizeAppearance, rankForLevel, checkEquipment, buildCharacter, frameCharacter, FRAME_SIZE
} from "../../assets/js/character/parts.js";
import { part, SIZE } from "../../assets/js/character/pixel.js";
import { characterGrid } from "../../assets/js/character/character.ui.js";

const migration = readFileSync(new URL("../../database/migrations/003_personagem.sql", import.meta.url), "utf8");

test("opções de aparência são as mesmas que o banco aceita (migração 003)", () => {
    for (const [group, sqlKey] of [["skin", "skin"], ["hair", "hair"], ["hairColor", "hairColor"], ["tunic", "tunic"]]) {
        const line = migration.match(new RegExp(`v ->> '${sqlKey}' = ANY \\(ARRAY\\[([^\\]]+)\\]`))[1];
        const allowed = line.match(/'([^']+)'/g).map((s) => s.slice(1, -1));
        assert.deepEqual(APPEARANCE_OPTIONS[group].map((o) => o.key), allowed, group);
    }
});

test("patente: mesmos limites do banco (game.rank_for_level)", () => {
    const levels = [1, 4, 5, 10, 19, 20, 35, 50, 100];
    assert.deepEqual(levels.map(rankForLevel), ["NOVATO", "NOVATO", "APRENDIZ", "AVENTUREIRO", "AVENTUREIRO", "VETERANO", "MESTRE", "LENDA", "LENDA"]);
    for (const [key, { level }] of Object.entries(RANKS)) assert.match(migration, new RegExp(`p_level >= ${level} THEN '${key}'|ELSE '${key}'`));
});

test("aparência desconhecida volta ao padrão, campo a campo", () => {
    assert.deepEqual(normalizeAppearance(undefined), DEFAULT_APPEARANCE);
    assert.deepEqual(normalizeAppearance({ skin: "escura", hair: "moicano" }), { ...DEFAULT_APPEARANCE, skin: "escura" });
});

test("encaixes cobrem as 17 camadas, sem repetir", () => {
    assert.equal(LAYERS.length, 17);
    const used = Object.values(SLOTS).flat();
    assert.equal(new Set(used).size, used.length);
    for (const layer of used) assert.ok(LAYERS.includes(layer), layer);
});

test("equipamento: um por encaixe e só encaixes e camadas conhecidos", () => {
    assert.throws(() => checkEquipment([{ slot: "chapeu" }]), /Encaixe desconhecido/);
    assert.throws(() => checkEquipment([{ slot: "elmo" }, { slot: "elmo" }]), /Dois itens/);
    assert.throws(() => checkEquipment([{ slot: "elmo", hides: ["franja"] }]), /Camada desconhecida/);
    assert.throws(() => buildCharacter({ equipment: [{ slot: "elmo", draw: () => ({ pes: { parts: [] } }) }] }), /não desenha na camada pes/);
});

test("item no encaixe aparece no boneco e esconde o que declara (elmo esconde o cabelo)", () => {
    const hairPixel = (grid) => grid[12][30]; // topo da cabeça
    const semElmo = buildCharacter({ appearance: { hairColor: "loiro" } });
    const loiro = APPEARANCE_OPTIONS.hairColor.find((o) => o.key === "loiro").ramp;
    assert.ok(loiro.includes(hairPixel(semElmo)) || hairPixel(semElmo) === "#f6e3a8");

    const PRETO = ["#0f0f14", "#25252e", "#474753"];
    const elmo = {
        slot: "elmo", hides: ["cabelo"],
        draw: ({ b }) => ({ elmo: { parts: [part(PRETO, { dy: b }).ellipse(32, 17, 13, 9.5).erase(0, 20, 63, 63)] } })
    };
    const comElmo = buildCharacter({ appearance: { hairColor: "loiro" }, equipment: [elmo] });
    assert.ok(PRETO.includes(hairPixel(comElmo)));
    assert.ok(!comElmo.flat().some((c) => loiro.includes(c)), "nenhum pixel de cabelo sobra");
});

test("respiração desce a parte de cima e deixa pernas e pés no lugar", () => {
    const parado = buildCharacter({ breathe: 0 }), solto = buildCharacter({ breathe: 1 });
    assert.deepEqual(parado.slice(52), solto.slice(52), "pés iguais");
    assert.notDeepEqual(parado.slice(0, 40), solto.slice(0, 40), "cabeça desce");
    assert.deepEqual(solto[21], parado[20], "o rosto inteiro desce 1 px");
});

test("moldura de 80 px e busto de 40 px", () => {
    const full = characterGrid({ rank: "LENDA" });
    assert.equal(full.length, FRAME_SIZE);
    assert.equal(full[0].length, FRAME_SIZE);
    assert.notDeepEqual(frameCharacter(buildCharacter(), "NOVATO")[1], frameCharacter(buildCharacter(), "LENDA")[1], "material muda com a patente");

    const bust = characterGrid({ framing: "bust" });
    assert.equal(bust.length, 40);
    assert.equal(bust[0].length, 40);
    assert.equal(SIZE, 64);
});
