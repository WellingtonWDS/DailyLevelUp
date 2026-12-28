/**
 * ============================================================
 * Daily Level Up
 * Efeitos de recompensa: partículas, números subindo, sons, combo e a tela de nível
 * ============================================================
 *
 * Tudo nasce no último ponto onde a pessoa tocou ou clicou, sem precisar passar o botão.
 * Respeita "reduzir movimento" do sistema e o botão de som do HUD.
 */

const SOUND_KEY = "dlu:sound";
const COMBO_WINDOW_MS = 3 * 60 * 1000;

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

let lastPoint = null;
let combo = { count: 0, at: 0 };

window.addEventListener("pointerdown", (event) => {
    lastPoint = [event.clientX, event.clientY];
}, { capture: true, passive: true });

const origin = () => lastPoint ?? [window.innerWidth / 2, window.innerHeight / 2];

/* ------------------------------------------------------------
 * Som (sintetizado na hora, sem arquivos)
 * ------------------------------------------------------------ */

let audio = null;

export const soundOn = () => localStorage.getItem(SOUND_KEY) !== "off";

export function toggleSound() {
    localStorage.setItem(SOUND_KEY, soundOn() ? "off" : "on");
    return soundOn();
}

const NOTES = {
    coin: [[988, 0, 0.07], [1319, 0.07, 0.16]],
    complete: [[523, 0, 0.09], [659, 0.08, 0.09], [784, 0.16, 0.09], [1047, 0.24, 0.22]],
    combo: [[784, 0, 0.06], [988, 0.05, 0.06], [1175, 0.1, 0.06], [1568, 0.15, 0.18]],
    level: [[523, 0, 0.12], [523, 0.13, 0.08], [784, 0.22, 0.12], [1047, 0.36, 0.12], [988, 0.5, 0.08], [1047, 0.6, 0.45]],
    chest: [[392, 0, 0.08], [523, 0.08, 0.08], [659, 0.16, 0.08], [784, 0.24, 0.08], [1047, 0.32, 0.3], [1319, 0.42, 0.35]]
};

export function sfx(name) {
    if (!soundOn() || !NOTES[name]) return;
    try {
        audio ??= new (window.AudioContext || window.webkitAudioContext)();
        const now = audio.currentTime;
        NOTES[name].forEach(([freq, start, length]) => {
            const osc = audio.createOscillator();
            const gain = audio.createGain();
            osc.type = "square";
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, now + start);
            gain.gain.exponentialRampToValueAtTime(0.06, now + start + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
            osc.connect(gain).connect(audio.destination);
            osc.start(now + start);
            osc.stop(now + start + length + 0.02);
        });
    } catch {
        // Sem áudio no navegador: segue só com o visual.
    }
}

/* ------------------------------------------------------------
 * Visual
 * ------------------------------------------------------------ */

export function floatText(text, color = "#c084fc", [x, y] = origin(), size = 22) {
    const el = document.createElement("div");
    el.className = "juice-float";
    el.setAttribute("aria-hidden", "true");
    el.textContent = text;
    Object.assign(el.style, { left: `${x}px`, top: `${y - 20}px`, color, fontSize: `${size}px` });
    document.body.append(el);
    window.setTimeout(() => el.remove(), 1400);
}

/** Quadradinhos de pixel que explodem e caem. */
export function burst(colors = ["#c084fc", "#facc15", "#f0abfc"], count = 28, [x, y] = origin()) {
    if (reducedMotion()) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "pointer-events-none fixed inset-0 z-[65]";
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    const parts = Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 6;
        return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 4, life: 1, size: 3 + Math.round(Math.random() * 4),
            color: colors[Math.floor(Math.random() * colors.length)] };
    });
    const step = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        parts.forEach((p) => {
            p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.98; p.life -= 0.018;
            ctx.globalAlpha = Math.max(p.life, 0);
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        });
        if (parts.some((p) => p.life > 0)) requestAnimationFrame(step);
        else canvas.remove();
    };
    requestAnimationFrame(step);
}

/** Moedas voando do ponto do clique até o ouro do HUD. */
export function coinsToHud(count = 6, [x, y] = origin()) {
    const target = document.querySelector("[data-hud-gold]");
    if (!target || reducedMotion()) return;
    const box = target.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
        const coin = document.createElement("div");
        coin.textContent = "🪙";
        coin.setAttribute("aria-hidden", "true");
        coin.className = "pointer-events-none fixed z-[66] text-lg";
        Object.assign(coin.style, { left: `${x}px`, top: `${y}px` });
        document.body.append(coin);
        const spread = [(Math.random() - 0.5) * 120, -40 - Math.random() * 80];
        coin.animate([
            { transform: "translate(-50%, -50%) scale(.6)" },
            { transform: `translate(calc(-50% + ${spread[0]}px), calc(-50% + ${spread[1]}px)) scale(1.2)`, offset: 0.35 },
            { transform: `translate(calc(-50% + ${box.left + box.width / 2 - x}px), calc(-50% + ${box.top + box.height / 2 - y}px)) scale(.5)` }
        ], { duration: 750 + i * 60, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" }).finished.then(() => coin.remove());
    }
    window.setTimeout(() => sfx("coin"), 700);
}

export function shake(el = document.getElementById("page-content")) {
    if (!el || reducedMotion()) return;
    el.classList.remove("juice-shake");
    void el.offsetWidth; // reinicia a animação
    el.classList.add("juice-shake");
}

/** Tela cheia de "subiu de nível". Fecha sozinha ou com um clique. */
export function levelUpScreen(level, subtitle = "Você subiu de nível!") {
    document.getElementById("juice-level")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "juice-level";
    overlay.setAttribute("role", "status");
    overlay.className = "fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-black/70 backdrop-blur-sm";
    overlay.innerHTML = `
        <div class="juice-rays pointer-events-none absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2"></div>
        <div class="juice-pop relative text-center">
            <p class="font-pixel text-lg uppercase tracking-[0.3em] text-yellow-300">Level up</p>
            <p class="font-pixel text-[120px] font-bold leading-none text-white [text-shadow:0_6px_0_#7c3aed,0_0_40px_#a855f7]">${Number(level)}</p>
            <p class="mt-3 font-pixel text-xl text-purple-100">${subtitle}</p>
            <p class="mt-6 text-xs text-gray-400">Toque para continuar</p>
        </div>
    `;
    const close = () => overlay.remove();
    overlay.addEventListener("click", close);
    document.body.append(overlay);
    sfx("level");
    burst(["#facc15", "#fde047", "#c084fc", "#ffffff"], 80, [window.innerWidth / 2, window.innerHeight / 2]);
    window.setTimeout(close, 3200);
}

/* ------------------------------------------------------------
 * Celebrações prontas
 * ------------------------------------------------------------ */

/** Combo: tarefas concluídas a menos de 3 min uma da outra. */
export function bumpCombo(now = Date.now()) {
    combo = { count: now - combo.at < COMBO_WINDOW_MS ? combo.count + 1 : 1, at: now };
    return combo.count;
}

export function celebrateCompletion(completion, attributeColor = "#c084fc") {
    const [x, y] = origin();
    const streak = bumpCombo();
    floatText(`+${completion.xp_awarded} XP`, "#d8b4fe", [x, y], 26);
    if (completion.points_awarded) window.setTimeout(() => floatText(`+${completion.points_awarded} ⭐`, "#7dd3fc", [x + 50, y + 10], 20), 180);
    if (completion.attribute_xp_awarded) window.setTimeout(() => floatText(`+${completion.attribute_xp_awarded}`, attributeColor, [x - 50, y + 10], 20), 320);
    burst([attributeColor, "#facc15", "#f0abfc", "#ffffff"], 26 + Math.min(streak, 6) * 8, [x, y]);
    if (streak >= 2) {
        window.setTimeout(() => floatText(`COMBO x${streak}!`, "#fde047", [window.innerWidth / 2, window.innerHeight * 0.35], 34 + Math.min(streak, 5) * 4), 250);
        sfx("combo");
        shake();
    } else {
        sfx("complete");
    }
    if (completion.leveled_up) window.setTimeout(() => levelUpScreen(completion.current_level), 600);
    return streak;
}

export function celebrateGold(amount, big = false) {
    floatText(`+${amount} 🪙`, "#fde047", origin(), big ? 30 : 24);
    coinsToHud(big ? 12 : 6);
    if (big) {
        sfx("chest");
        burst(["#facc15", "#fde047", "#f59e0b", "#ffffff"], 60);
        shake();
    }
}
