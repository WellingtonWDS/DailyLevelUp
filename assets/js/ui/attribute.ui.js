/**
 * ============================================================
 * Daily Level Up
 * Área (atributo) nos formulários e nos cartões de tarefa
 * ============================================================
 */

import { ATTRIBUTES, DEFAULT_ATTRIBUTE, getAttribute } from "../character/attributes.js";

/** Campo "Área" com os 5 atributos. Disciplina vem marcada (é o que vale sem escolha). */
export function attributeFieldset(inputName) {

    const options = ATTRIBUTES.map((a) => `
        <label
            class="relative cursor-pointer rounded-xl border border-game-edge2 bg-game-raise
                   px-2 py-2 text-center transition
                   has-[:checked]:border-purple-500 has-[:checked]:bg-purple-500/10"
            title="${a.label}: ${a.area}"
        >
            <input type="radio" name="${inputName}" value="${a.key}" class="sr-only" ${a.key === DEFAULT_ATTRIBUTE ? "checked" : ""}>
            <span class="block text-lg leading-none" aria-hidden="true">${a.emoji}</span>
            <span class="mt-1 block text-[11px] font-medium text-gray-300">${a.label}</span>
        </label>
    `).join("");

    return `
        <fieldset>
            <legend class="mb-2 block text-xs text-gray-400">
                Área <span class="text-gray-500">· qual atributo do personagem a tarefa treina</span>
            </legend>
            <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">${options}</div>
        </fieldset>
    `;

}

export function getSelectedAttribute(form, inputName) {
    return form.querySelector(`input[name="${inputName}"]:checked`)?.value || DEFAULT_ATTRIBUTE;
}

export function setSelectedAttribute(form, inputName, key) {
    const input = form.querySelector(`input[name="${inputName}"][value="${getAttribute(key).key}"]`);
    if (input) input.checked = true;
}

/** Selo com a área no cartão. Sem área conhecida (banco sem a migração 003), não mostra nada. */
export function attributeBadge(key) {

    if (!key) return "";

    const a = getAttribute(key);
    return `
        <span class="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-medium ${a.badge}"
              data-attribute="${a.key}">
            <span aria-hidden="true">${a.emoji}</span>${a.label}
        </span>
    `;

}
