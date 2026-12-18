import { test } from "node:test";
import assert from "node:assert/strict";
import { clampPercentage, escapeHtml, formatDateTime, formatNumber } from "../../assets/js/shared/format.js";

test("escapeHtml neutraliza HTML e aceita vazio", () => {
    assert.equal(escapeHtml(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#039;b&#039;)&quot;&gt;&amp;");
    assert.equal(escapeHtml(null), "");
    assert.equal(escapeHtml(0), "0");
});

test("formatNumber usa o padrão brasileiro e trata inválidos como 0", () => {
    assert.equal(formatNumber(1234567), "1.234.567");
    assert.equal(formatNumber("abc"), "0");
    assert.equal(formatNumber(undefined), "0");
});

test("formatDateTime", () => {
    assert.equal(formatDateTime(null), "—");
    assert.equal(formatDateTime("", "Sem prazo"), "Sem prazo");
    assert.equal(formatDateTime("não é data"), "Data inválida");
    assert.match(formatDateTime("2026-12-18T15:30:00"), /^18\/12\/2026,? 15:30$/);
});

test("clampPercentage fica entre 0 e 100", () => {
    assert.equal(clampPercentage(150), 100);
    assert.equal(clampPercentage(-5), 0);
    assert.equal(clampPercentage("42.5"), 42.5);
    assert.equal(clampPercentage(undefined), 0);
});

test("formatPercent usa vírgula e no máximo 1 casa", async () => {
    const { formatPercent } = await import("../../assets/js/shared/format.js");
    assert.equal(formatPercent(42.456), "42,5%");
    assert.equal(formatPercent(0), "0%");
    assert.equal(formatPercent("x"), "0%");
});
