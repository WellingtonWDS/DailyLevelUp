/**
 * ============================================================
 * Daily Level Up
 * Personagem: criação no primeiro acesso e busto no cabeçalho
 * ============================================================
 *
 * Roda antes do guia inicial. Quem ainda não tem personagem cria um (nome, aparência e
 * 1 ou 2 áreas de foco). Se o banco ainda não tiver a migração 003, nada aparece e o resto
 * do app segue igual.
 */

import { getCharacter, createCharacter, updateCharacter } from "../services/character.service.js";
import { escapeHtml } from "../shared/format.js";
import { ATTRIBUTES } from "./attributes.js";
import { APPEARANCE_OPTIONS, DEFAULT_APPEARANCE, RANKS } from "./parts.js";
import { renderCharacter } from "./character.ui.js";
import { GOALS, setDailyGoal } from "../services/today.service.js";

const MODAL_ID = "character-creation-modal";

let currentCharacter = null;

export const getCurrentCharacter = () => currentCharacter;

// ------------------------------------------------------------ busto no cabeçalho

function renderHeaderBust(character) {

    const slot = document.getElementById("page-header-action")?.parentElement;
    if (!slot) return;

    let link = document.getElementById("character-bust");

    if (!character) {
        link?.remove();
        return;
    }

    if (!link) {
        link = document.createElement("a");
        link.id = "character-bust";
        link.href = "#profile";
        link.className = "flex items-center gap-2 rounded-xl border border-game-edge bg-game-panel py-1 pl-1 pr-3 transition hover:border-purple-500/50";
        slot.append(link);
    }

    const rank = RANKS[character.rank] ?? RANKS.NOVATO;
    link.title = `${character.name} · ${rank.label}`;
    link.innerHTML = `
        <canvas class="h-10 w-10 rounded-lg bg-[#1b2132] [image-rendering:pixelated]" aria-hidden="true"></canvas>
        <span class="hidden text-left leading-tight sm:block">
            <span class="block text-sm font-semibold">${escapeHtml(character.name)}</span>
            <span class="block text-[11px] text-gray-400">${rank.label}</span>
        </span>
    `;

    renderCharacter(link.querySelector("canvas"), { appearance: character.appearance, framing: "bust", scale: 1, animate: false });

}

/** Recarrega o personagem e o busto (depois de concluir tarefa, editar etc.). */
export async function refreshCharacter() {

    const response = await getCharacter();
    if (!response.success || !response.available) return currentCharacter;

    currentCharacter = response.data;
    renderHeaderBust(currentCharacter);
    return currentCharacter;

}

// ------------------------------------------------------------ criação

function choiceGroup(group, label, selected) {

    const options = APPEARANCE_OPTIONS[group].map((o) => {
        const swatch = o.ramp ? `<span class="h-4 w-4 rounded-full border border-black/40" style="background:${o.ramp[1]}"></span>` : "";
        return `
            <label class="relative flex cursor-pointer items-center gap-2 rounded-lg border border-game-edge2 bg-game-raise px-3 py-2 text-xs transition
                          has-[:checked]:border-purple-500 has-[:checked]:bg-purple-500/10">
                <input type="radio" name="character-${group}" value="${o.key}" class="sr-only" ${o.key === selected ? "checked" : ""}>
                ${swatch}<span>${o.label}</span>
            </label>
        `;
    }).join("");

    return `
        <fieldset>
            <legend class="mb-2 text-xs text-gray-400">${label}</legend>
            <div class="flex flex-wrap gap-2">${options}</div>
        </fieldset>
    `;

}

function creationTemplate(character) {

    const look = character?.appearance ?? DEFAULT_APPEARANCE;
    const editing = Boolean(character);

    const focus = ATTRIBUTES.map((a) => `
        <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-game-edge2 bg-game-raise p-3 transition
                      has-[:checked]:border-purple-500 has-[:checked]:bg-purple-500/10">
            <input type="checkbox" name="character-focus" value="${a.key}" class="mt-1 accent-purple-500" ${character?.focus?.includes(a.key) ? "checked" : ""}>
            <span>
                <span class="block text-sm font-medium">${a.emoji} ${a.label}</span>
                <span class="block text-[11px] text-gray-500">${a.area}</span>
            </span>
        </label>
    `).join("");

    return `
        <div id="${MODAL_ID}" class="fixed inset-0 z-[140] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
             role="dialog" aria-modal="true" aria-labelledby="character-creation-title">
            <form class="max-h-[100dvh] w-full max-w-2xl overflow-y-auto scroll-pb-24 rounded-t-2xl border border-game-edge bg-game-panel p-5 sm:max-h-[92vh] sm:rounded-2xl sm:p-6"
                  novalidate>

                <h2 id="character-creation-title" class="text-lg font-bold">${editing ? "Editar personagem" : "Crie o seu personagem"}</h2>
                <p class="mt-1 text-sm text-gray-400">
                    ${editing
                        ? "Atributos, nível e o retrato do dia 1 continuam como estão."
                        : "Ele começa como Novato e cresce com as tarefas que você conclui. Dá para mudar tudo depois no Perfil."}
                </p>

                <div class="mt-5 grid gap-5 sm:grid-cols-[auto,1fr]">

                    <div class="flex justify-center">
                        <canvas id="character-creation-preview" class="h-[240px] w-[240px] [image-rendering:pixelated]"
                                aria-label="Prévia do personagem"></canvas>
                    </div>

                    <div class="space-y-4">
                        <div>
                            <label for="character-name" class="mb-1 block text-xs text-gray-400">Nome do personagem</label>
                            <input id="character-name" maxlength="20" autocomplete="off" required value="${escapeHtml(character?.name ?? "")}"
                                   class="w-full rounded-lg border border-game-edge2 bg-game-raise px-3 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none">
                        </div>
                        ${choiceGroup("skin", "Pele", look.skin)}
                        ${choiceGroup("hair", "Cabelo", look.hair)}
                        ${choiceGroup("hairColor", "Cor do cabelo", look.hairColor)}
                        ${choiceGroup("tunic", "Túnica", look.tunic)}
                    </div>

                </div>

                <fieldset class="mt-5">
                    <legend class="text-sm font-semibold">Em que você quer evoluir primeiro?</legend>
                    <p class="mb-3 text-xs text-gray-500">
                        Escolha 1 ou 2 áreas. Nas 4 primeiras semanas, elas ganham +10% de XP.
                    </p>
                    <div class="grid gap-2 sm:grid-cols-2">${focus}</div>
                </fieldset>

                ${editing ? "" : `
                <fieldset class="mt-5">
                    <legend class="text-sm font-semibold">Meta diária</legend>
                    <p class="mb-3 text-xs text-gray-500">Quanto XP por dia faz o dia contar na sequência. Dá para mudar na tela Hoje.</p>
                    <div class="grid gap-2 sm:grid-cols-3">
                        ${GOALS.map((g) => `
                        <label class="relative cursor-pointer rounded-xl border border-game-edge2 bg-game-raise p-3 transition
                                      has-[:checked]:border-purple-500 has-[:checked]:bg-purple-500/10">
                            <input type="radio" name="character-goal" value="${g.key}" class="sr-only" ${g.key === "LEVE" ? "checked" : ""}>
                            <span class="block text-sm font-medium">${g.label} · ${g.xp} XP</span>
                            <span class="block text-[11px] text-gray-500">${g.hint}</span>
                        </label>`).join("")}
                    </div>
                </fieldset>`}

                <p id="character-creation-error" class="mt-4 hidden rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert"></p>

                <!-- Rodapé preso no fim da janela: o botão de salvar fica sempre à vista -->
                <div class="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-game-edge bg-game-panel px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
                    ${editing ? `<button type="button" data-character-cancel
                        class="rounded-xl border border-game-edge2 px-4 py-3 text-sm text-gray-300 transition hover:bg-game-raise">Cancelar</button>` : ""}
                    <button type="submit" id="character-creation-submit"
                            class="flex-1 rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold transition hover:bg-purple-500 disabled:opacity-60">
                        ${editing ? "Salvar" : "Começar a jornada"}
                    </button>
                </div>

            </form>
        </div>
    `;

}

function readForm(form) {

    const pick = (group) => form.querySelector(`input[name="character-${group}"]:checked`)?.value ?? DEFAULT_APPEARANCE[group];

    return {
        name: form.querySelector("#character-name").value.trim(),
        appearance: { skin: pick("skin"), hair: pick("hair"), hairColor: pick("hairColor"), tunic: pick("tunic") },
        focus: [...form.querySelectorAll('input[name="character-focus"]:checked')].map((i) => i.value),
        goal: form.querySelector('input[name="character-goal"]:checked')?.value ?? null
    };

}

export function validateCharacterForm({ name, focus }) {
    if (name.length < 2 || name.length > 20) return "O nome precisa ter de 2 a 20 caracteres.";
    if (focus.length < 1 || focus.length > 2) return "Escolha 1 ou 2 áreas de foco.";
    return null;
}

/**
 * Abre o formulário. Sem `character`, cria e só resolve quando o personagem existir.
 * Com `character`, edita e resolve com o personagem salvo, ou null se cancelar.
 */
function openCharacterForm(character = null) {

    return new Promise((resolve) => {

        document.getElementById(MODAL_ID)?.remove();
        document.body.insertAdjacentHTML("beforeend", creationTemplate(character));

        const modal = document.getElementById(MODAL_ID);
        const form = modal.querySelector("form");
        const preview = modal.querySelector("#character-creation-preview");
        const error = modal.querySelector("#character-creation-error");
        const submit = modal.querySelector("#character-creation-submit");

        let stopAnimation = () => {};
        const redraw = () => {
            stopAnimation();
            stopAnimation = renderCharacter(preview, { appearance: readForm(form).appearance, rank: "NOVATO", scale: 3 });
        };

        form.addEventListener("change", (event) => {
            // Máximo de 2 áreas: a terceira não fica marcada.
            if (event.target.name === "character-focus") {
                const checked = form.querySelectorAll('input[name="character-focus"]:checked');
                if (checked.length > 2) event.target.checked = false;
            }
            redraw();
        });

        const close = (result) => {
            stopAnimation();
            modal.remove();
            resolve(result);
        };

        modal.querySelector("[data-character-cancel]")?.addEventListener("click", () => close(null));
        if (character) modal.addEventListener("keydown", (event) => event.key === "Escape" && close(null));

        form.addEventListener("submit", async (event) => {

            event.preventDefault();

            const data = readForm(form);
            const message = validateCharacterForm(data);

            const showError = (text) => {
                error.textContent = text;
                error.classList.toggle("hidden", !text);
            };

            if (message) {
                showError(message);
                return;
            }

            showError("");
            submit.disabled = true;
            const label = submit.textContent;
            submit.textContent = "Salvando...";

            try {
                const response = character ? await updateCharacter(data) : await createCharacter(data);

                // A meta é à parte: se falhar (banco sem a migração 005), fica na Leve.
                if (response.success && data.goal) await setDailyGoal(data.goal).catch(() => null);

                if (!response.success) {
                    showError(response.data?.message || "Não foi possível salvar o personagem.");
                    return;
                }

                close(response.data);
            } catch (err) {
                console.error("Erro ao salvar o personagem:", err);
                showError("Não foi possível salvar o personagem. Tente de novo.");
            } finally {
                submit.disabled = false;
                submit.textContent = label;
            }

        });

        redraw();
        form.querySelector("#character-name").focus();

    });

}

/** Edita o personagem; devolve o salvo (ou null se cancelar) e atualiza o busto. */
export async function editCharacter(character) {

    const saved = await openCharacterForm(character);
    if (!saved) return null;

    currentCharacter = saved;
    renderHeaderBust(saved);
    return saved;

}

/**
 * Carrega o personagem; se ainda não existe, pede a criação antes de seguir.
 * Falha de rede ou banco sem a migração 003: segue sem personagem.
 */
export async function initializeCharacter() {

    try {
        const response = await getCharacter();
        if (!response.success || !response.available) return null;

        currentCharacter = response.data ?? (await openCharacterForm());
        renderHeaderBust(currentCharacter);

        if (!response.data) {
            // O perfil pode estar aberto por trás: avisa para redesenhar.
            window.dispatchEvent(new CustomEvent("character:changed", { detail: currentCharacter }));
        }

        return currentCharacter;
    } catch (error) {
        console.error("Erro ao carregar o personagem:", error);
        return null;
    }

}
