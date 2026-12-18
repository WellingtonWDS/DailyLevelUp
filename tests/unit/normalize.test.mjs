import { test } from "node:test";
import assert from "node:assert/strict";
import { firstRow, invalidIdResponse, rowList, toIsoDate, toNonNegativeInteger, toPositiveId } from "../../assets/js/shared/normalize.js";

test("toNonNegativeInteger", () => {
    assert.equal(toNonNegativeInteger("7"), 7);
    assert.equal(toNonNegativeInteger(0), 0);
    assert.equal(toNonNegativeInteger(-1), 0);
    assert.equal(toNonNegativeInteger(2.5, 9), 9);
    assert.equal(toNonNegativeInteger("x", null), null);
});

test("toIsoDate aceita data e timestamp, rejeita o resto", () => {
    assert.equal(toIsoDate("2026-12-18"), "2026-12-18");
    assert.equal(toIsoDate("2026-12-18T10:00:00Z"), "2026-12-18");
    assert.equal(toIsoDate("18/12/2026"), null);
    assert.equal(toIsoDate(null), null);
});

test("toPositiveId", () => {
    assert.equal(toPositiveId("12"), 12);
    assert.equal(toPositiveId(0), null);
    assert.equal(toPositiveId(1.5), null);
    assert.equal(toPositiveId(undefined), null);
});

test("firstRow devolve a primeira linha ou erro", () => {
    assert.deepEqual(firstRow({ success: true, status: 200, data: [{ id: 1 }, { id: 2 }] }, "vazio"), { success: true, status: 200, data: { id: 1 } });
    assert.deepEqual(firstRow({ success: true, status: 200, data: [] }, "vazio"), { success: false, status: 500, data: { message: "vazio" } });
    const erro = { success: false, status: 400, data: { message: "x" } };
    assert.equal(firstRow(erro, "vazio"), erro);
});

test("rowList exige array", () => {
    const ok = { success: true, status: 200, data: [] };
    assert.equal(rowList(ok, "m"), ok);
    assert.deepEqual(rowList({ success: true, status: 200, data: {} }, "m"), { success: false, status: 500, data: { message: "m" } });
});

test("invalidIdResponse", () => {
    assert.deepEqual(invalidIdResponse("ruim"), { success: false, status: 400, data: { message: "ruim" } });
});
