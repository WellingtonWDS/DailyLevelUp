import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { INITIAL_GUIDE_STEPS, getInitialGuideStep } from "../../assets/js/onboarding/initial-guide.steps.js";
import { INITIAL_GUIDE_CONFIG } from "../../assets/js/onboarding/onboarding.config.js";

test("etapas numeradas em sequência e total igual à configuração", () => {
    assert.deepEqual(INITIAL_GUIDE_STEPS.map((s) => s.step), Array.from({ length: INITIAL_GUIDE_CONFIG.totalSteps }, (_, i) => i + 1));
    assert.deepEqual(INITIAL_GUIDE_STEPS.filter((s) => s.isFinal).map((s) => s.step), [INITIAL_GUIDE_CONFIG.totalSteps]);
});

test("toda etapa aponta para uma rota registrada e um alvo que existe no código", () => {
    const app = readFileSync(new URL("../../assets/js/app.js", import.meta.url), "utf8");
    const sources = ["pages/dashboard.js", "pages/tasks.js", "pages/rewards.js", "pages/profile/profile.page.js"]
        .map((f) => readFileSync(new URL(`../../assets/js/${f}`, import.meta.url), "utf8")).join("\n");

    for (const step of INITIAL_GUIDE_STEPS) {
        assert.ok(app.includes(`"${step.route}"`) || new RegExp(`^\\s+${step.route}: \\{`, "m").test(app), `rota não registrada: ${step.route}`);
        assert.ok(sources.includes(`data-onboarding-target="${step.target}"`), `alvo inexistente: ${step.target}`);
        assert.ok(step.title && step.description, `etapa ${step.step} sem texto`);
    }
});

test("etapa desconhecida volta para a primeira", () => {
    assert.equal(getInitialGuideStep(99).step, 1);
    assert.equal(getInitialGuideStep("7").target, "tasks-recurrent-tab");
});
