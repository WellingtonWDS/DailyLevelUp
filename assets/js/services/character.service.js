/**
 * ============================================================
 * Daily Level Up
 * Serviço do personagem e das áreas das tarefas
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow, toPositiveId } from "../shared/normalize.js";

const characterPayload = ({ name, appearance, focus }) => ({ p_name: name, p_appearance: appearance, p_focus: focus });

/**
 * Personagem da pessoa. `data` é null quando ainda não foi criado.
 * `available` é false quando o banco ainda não tem as funções do personagem (migração 003).
 */
export async function getCharacter() {

    const response = await rpc("character");

    if (response.status === 404) {
        return { success: true, status: 404, available: false, data: null };
    }

    if (!response.success) {
        return response;
    }

    const rows = Array.isArray(response.data) ? response.data : [];
    return { success: true, status: response.status, available: true, data: rows[0] ?? null };

}

export async function createCharacter(character) {
    return firstRow(await rpc("create_character", characterPayload(character)), "A API não retornou o personagem criado.");
}

export async function updateCharacter(character) {
    return firstRow(await rpc("update_character", characterPayload(character)), "A API não retornou o personagem atualizado.");
}

/** Mapa id → área. Vazio se o banco ainda não tiver a função (a área só não aparece). */
async function attributeMap(name, idField) {
    const response = await rpc(name);
    if (!response.success || !Array.isArray(response.data)) return new Map();
    return new Map(response.data.map((row) => [Number(row[idField]), row.attribute]));
}

export const getTaskAttributes = () => attributeMap("task_attributes", "task_id");
export const getRecurrentTaskAttributes = () => attributeMap("recurrent_task_attributes", "recurrent_task_id");

/** Junta a área em cada linha de uma resposta de lista ou de item. */
export function withAttributes(response, map, idField) {
    if (!response.success || !map.size) return response;
    const add = (row) => ({ ...row, attribute: map.get(Number(row[idField])) ?? row.attribute });
    return { ...response, data: Array.isArray(response.data) ? response.data.map(add) : add(response.data) };
}

/**
 * Grava a área depois de criar ou editar. Se falhar (banco sem a migração 003), a tarefa
 * continua salva e conta como Disciplina.
 */
export async function saveAttribute(response, attribute, rpcName, idField) {

    if (!response.success || !attribute) return response;

    const id = toPositiveId(response.data?.[idField]);
    if (!id) return response;

    const saved = await rpc(rpcName, { [`p_${idField}`]: id, p_attribute: attribute });
    return saved.success ? { ...response, data: { ...response.data, attribute } } : response;

}


