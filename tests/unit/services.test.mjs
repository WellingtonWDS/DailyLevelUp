import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { calls, mockFetch, resetBrowser } from "../helpers/browser.mjs";
import { completeTask, createTask, getTasks, updateTask } from "../../assets/js/services/tasks.service.js";
import { getRewards, redeemReward, updateReward } from "../../assets/js/services/rewards.service.js";
import { recurrentTaskPayload, toggleRecurrentTask } from "../../assets/js/services/recurrent-tasks.service.js";
import { login, register } from "../../assets/js/services/auth.service.js";

beforeEach(resetBrowser);

test("tarefas: id inválido não chama a API", async () => {
    mockFetch([]);
    for (const call of [() => updateTask("abc", {}), () => completeTask(0), () => redeemReward(-1), () => toggleRecurrentTask(null, true)]) {
        const response = await call();
        assert.equal(response.status, 400);
    }
    assert.equal(calls.length, 0);
});

test("tarefas: payload e primeira linha da resposta", async () => {
    mockFetch([{ task_id: 5, title: "Ler" }]);
    const response = await createTask({ title: "Ler", weightId: "2", dueDate: "2026-12-20" });
    assert.deepEqual(response.data, { task_id: 5, title: "Ler" });
    assert.deepEqual(calls[0].body, { p_title: "Ler", p_description: null, p_weight_id: 2, p_due_date: "2026-12-20" });

    mockFetch([{ task_id: 5 }]);
    await updateTask("5", { title: "Ler mais", weightId: 1, dueDate: null });
    assert.equal(calls[1].url.endsWith("/rpc/update_task"), true);
    assert.equal(calls[1].body.p_task_id, 5);
});

test("listas: formato inesperado vira erro", async () => {
    mockFetch({ nada: true });
    assert.equal((await getTasks()).success, false);
    mockFetch([{ reward_id: 1 }]);
    assert.deepEqual((await getRewards()).data, [{ reward_id: 1 }]);
});

test("recompensas: nível mínimo padrão 1", async () => {
    mockFetch([{ reward_id: 3 }]);
    await updateReward(3, { title: "Café", pointsCost: "20" });
    assert.deepEqual(calls[0].body, { p_reward_id: 3, p_title: "Café", p_description: null, p_points_cost: 20, p_category: null, p_reward_type: null, p_minimum_level: 1 });
});

test("recorrentes: payload limpa dias e textos", () => {
    assert.deepEqual(
        recurrentTaskPayload({ title: "  Treinar ", description: "  ", frequency: "weekly", weightId: "1", daysOfWeek: ["1", 3, 9, "x"] }),
        {
            p_title: "Treinar", p_description: null, p_frequency: "WEEKLY", p_weight_id: 1, p_interval_value: 1,
            p_days_of_week: [1, 3], p_day_of_month: null, p_month_of_year: null, p_scheduled_time: "23:59:59", p_start_date: null
        }
    );
    assert.equal(recurrentTaskPayload({ daysOfWeek: [8] }).p_days_of_week, null);
});

test("recorrentes: estado precisa ser booleano", async () => {
    mockFetch([]);
    assert.equal((await toggleRecurrentTask(1, "sim")).data.message, "O estado da tarefa recorrente é inválido.");
    assert.equal(calls.length, 0);
});

test("login guarda token e usuário; resposta incompleta é recusada", async () => {
    mockFetch({ success: true, token: "t", user: { user_id: 1 } });
    assert.equal((await login("a@b.c", "12345678")).success, true);
    assert.equal(localStorage.getItem("dlu_token"), "t");

    resetBrowser();
    mockFetch({ success: true });
    assert.equal((await login("a@b.c", "12345678")).success, false);
    assert.equal(localStorage.getItem("dlu_token"), null);
});

test("cadastro exige success:true", async () => {
    mockFetch({ success: true, message: "Conta criada com sucesso." }, 201);
    assert.equal((await register({})).success, true);
    mockFetch({}, 201);
    assert.equal((await register({})).success, false);
    mockFetch({ success: false, message: "Este e-mail já está cadastrado." }, 409);
    assert.equal((await register({})).data.message, "Este e-mail já está cadastrado.");
});
