/**
 * ============================================================
 * Daily Level Up
 * HUD de jogo: nível, barra de XP, ouro, pontos, sequência e som, fixo no topo
 * ============================================================
 *
 * Atualiza a cada troca de tela e quando alguém dispara PROGRESS_EVENT (tarefa concluída,
 * baú, expedição). Os números contam até o valor novo e pulam quando mudam.
 */

import { rpc } from "../api.js";
import { ROUTE_RENDERED_EVENT } from "../router.js";
import { formatNumber } from "../shared/format.js";
import { soundOn, toggleSound } from "./juice.ui.js";

export const PROGRESS_EVENT = "dlu:progress";

let last = {};
let loading = null;

const first = (r) => (r.success && Array.isArray(r.data) ? r.data[0] ?? null : null);

function countTo(el, value) {
    const from = Number(el.dataset.value ?? value);
    el.dataset.value = value;
    if (from === value) {
        el.textContent = formatNumber(value);
        return;
    }
    el.parentElement.classList.remove("hud-bump");
    void el.offsetWidth;
    el.parentElement.classList.add("hud-bump");
    const start = performance.now();
    const step = (now) => {
        const t = Math.min((now - start) / 700, 1);
        el.textContent = formatNumber(Math.round(from + (value - from) * (1 - (1 - t) ** 3)));
        if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

function paint(hud, dash, day) {
    const levelXp = Number(dash.current_level_xp ?? 0);
    const span = Math.max(Number(dash.next_level_xp ?? 0) - levelXp, 1);
    const into = Math.max(Number(dash.current_xp ?? 0) - levelXp, 0);
    const percent = Math.min(100, Math.round(dash.xp_percent ?? (into / span) * 100));

    hud.querySelector("[data-hud-level]").textContent = dash.current_level ?? 1;
    hud.querySelector("[data-hud-xp-fill]").style.width = `${percent}%`;
    hud.querySelector("[data-hud-xp-text]").textContent = dash.next_level_xp ? `${formatNumber(into)} / ${formatNumber(span)} XP` : `${formatNumber(dash.current_xp ?? 0)} XP`;
    hud.querySelector("[data-hud-xp]").setAttribute("aria-valuenow", String(percent));
    countTo(hud.querySelector("[data-hud-points] [data-n]"), Number(dash.total_points ?? 0));
    countTo(hud.querySelector("[data-hud-streak] [data-n]"), Number(day?.current_streak ?? dash.streak_count ?? 0));
    const gold = hud.querySelector("[data-hud-gold]");
    gold.classList.toggle("hidden", !day);
    if (day) countTo(gold.querySelector("[data-n]"), Number(day.gold ?? 0));

    if (last.level && dash.current_level > last.level) hud.querySelector("[data-hud-level]").parentElement.classList.add("hud-bump");
    last = { level: dash.current_level };
}

export async function refreshHud() {
    const hud = document.getElementById("game-hud");
    if (!hud) return;
    loading ??= Promise.all([rpc("dashboard"), rpc("today")])
        .then(([dash, day]) => {
            const d = first(dash);
            if (!d) return;
            hud.classList.remove("invisible");
            paint(hud, d, day.status === 404 ? null : first(day));
        })
        .catch(() => {})
        .finally(() => { loading = null; });
    return loading;
}

function soundIcon() {
    return soundOn() ? "🔊" : "🔇";
}

export function initializeHud() {
    const hud = document.getElementById("game-hud");
    if (!hud) return;

    const sound = hud.querySelector("[data-hud-sound]");
    sound.textContent = soundIcon();
    sound.setAttribute("aria-pressed", String(soundOn()));
    sound.addEventListener("click", () => {
        toggleSound();
        sound.textContent = soundIcon();
        sound.setAttribute("aria-pressed", String(soundOn()));
    });

    window.addEventListener(ROUTE_RENDERED_EVENT, () => refreshHud());
    window.addEventListener(PROGRESS_EVENT, () => refreshHud());
    refreshHud();
}
