/**
 * ============================================================
 * Daily Level Up
 * Times e amigos (migração 011)
 * ============================================================
 */

import { rpc } from "../api.js";
import { firstRow } from "../shared/normalize.js";

/** `available` é false sem a migração 011; `data` é null quando a pessoa não tem time. */
async function optional(name) {
    const response = await rpc(name);
    if (response.status === 404) return { success: true, status: 404, available: false, data: null };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data[0] ?? null : null };
}

export const getTeam = () => optional("team");
export const getFriends = () => optional("friends");

export const createTeam = async (name) => firstRow(await rpc("create_team", { p_name: name }), "A API não criou o time.");
export const joinTeam = async (code) => firstRow(await rpc("join_team", { p_code: code }), "A API não confirmou a entrada.");
export const leaveTeam = async () => firstRow(await rpc("leave_team"), "A API não confirmou a saída.");
export const kickMember = async (userId) => firstRow(await rpc("kick_member", { p_user_id: userId }), "A API não confirmou.");
export const newTeamCode = async () => firstRow(await rpc("new_team_code"), "A API não trocou o código.");

export const requestFriend = async (username) => firstRow(await rpc("request_friend", { p_username: username }), "A API não confirmou o pedido.");
export const respondFriend = async (userId, accept) => firstRow(await rpc("respond_friend", { p_user_id: userId, p_accept: accept }), "A API não confirmou.");
export const removeFriend = async (userId) => firstRow(await rpc("remove_friend", { p_user_id: userId }), "A API não confirmou.");
export const cheer = async (userId) => firstRow(await rpc("cheer", { p_user_id: userId }), "A API não confirmou o parabéns.");

/** Lista de desafios (`available` false sem a migração 012). */
export async function getChallenges() {
    const response = await rpc("challenges");
    if (response.status === 404) return { success: true, status: 404, available: false, data: [] };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data : [] };
}
export const getLeague = () => optional("league");

export const challengeFriend = async (userId, stake) => firstRow(await rpc("challenge_friend", { p_user_id: userId, p_stake: stake }), "A API não criou o desafio.");
export const respondChallenge = async (id, accept) => firstRow(await rpc("respond_challenge", { p_challenge_id: id, p_accept: accept }), "A API não confirmou.");
export const cancelChallenge = async (id) => firstRow(await rpc("cancel_challenge", { p_challenge_id: id }), "A API não confirmou.");
export const joinLeague = async () => firstRow(await rpc("join_league"), "A API não confirmou.");
export const leaveLeague = async () => firstRow(await rpc("leave_league"), "A API não confirmou.");

/** Ranking `board` na aba `scope` (FRIENDS ou GLOBAL); `available` false sem a migração 013. */
export async function getRankings(board, scope) {
    const response = await rpc("rankings", { p_board: board, p_scope: scope });
    if (response.status === 404) return { success: true, status: 404, available: false, data: [] };
    if (!response.success) return response;
    return { success: true, status: response.status, available: true, data: Array.isArray(response.data) ? response.data : [] };
}
