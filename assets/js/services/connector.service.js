/**
 * ============================================================
 * Daily Level Up
 * Chaves do conector do Claude (migração 004)
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow, rowList } from "../shared/normalize.js";

export async function getConnectorKeys() {
    return rowList(await rpc("connector_keys"), "A API retornou um formato inesperado para as chaves.");
}

export async function createConnectorKey(label) {
    return firstRow(await rpc("create_connector_key", { p_label: label }), "A API não retornou a chave criada.");
}

export async function revokeConnectorKey(keyId) {
    return firstRow(await rpc("revoke_connector_key", { p_key_id: Number(keyId) }), "A API não confirmou a revogação.");
}
