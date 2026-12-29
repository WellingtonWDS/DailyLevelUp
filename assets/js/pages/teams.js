/**
 * ============================================================
 * Daily Level Up
 * Tela Times (versão 2.0): seu time, chefão semanal e amigos
 * ============================================================
 */

import {
    getTeam, getFriends, createTeam, joinTeam, leaveTeam, kickMember, newTeamCode,
    requestFriend, respondFriend, removeFriend, cheer
} from "../services/social.service.js";
import { renderCharacter } from "../character/character.ui.js";
import { RANKS } from "../character/parts.js";
import { bossBlock } from "../ui/boss.ui.js";
import { confirmAction } from "../ui/confirm.ui.js";
import { showErrorToast, showSuccessToast } from "../ui/toast.ui.js";
import { escapeHtml, formatNumber } from "../shared/format.js";

const CARD = "rounded-2xl border border-game-edge bg-game-panel p-5";
const INPUT = "min-w-0 flex-1 rounded-lg border border-game-edge2 bg-game-raise px-3 py-2 text-sm text-white placeholder:text-gray-500";
const BUTTON = "rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";
const SMALL = "rounded-lg border border-game-edge2 px-2.5 py-1 text-xs text-gray-200 hover:border-purple-500/50 disabled:opacity-50";

let root = null;
let events = null;

/** Personagem e números de outra pessoa (o que a privacidade deixa ver). */
function personRow(p, { extra = "", actions = "" } = {}) {
    const rank = RANKS[p.rank] ?? RANKS.NOVATO;
    return `
        <li class="flex items-center gap-3" data-person="${p.user_id}">
            ${p.appearance ? `<canvas data-look='${escapeHtml(JSON.stringify(p.appearance))}' class="h-12 w-12 flex-shrink-0 rounded-lg bg-game-raise [image-rendering:pixelated]" aria-hidden="true"></canvas>`
                : `<span class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-game-raise text-lg">🙂</span>`}
            <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold">${escapeHtml(p.name)} <span class="font-normal text-gray-500">@${escapeHtml(p.username)}</span></p>
                <p class="text-xs text-gray-400">${rank.label} · nível ${p.level} · 🔥 ${p.current_streak} · 🏆 ${p.achievements}${extra}</p>
            </div>
            <div class="flex flex-shrink-0 gap-1">${actions}</div>
        </li>`;
}

const cheerButton = (p) => `<button type="button" class="${SMALL}" data-cheer="${p.user_id}" ${p.cheered_today ? "disabled" : ""}
    title="${p.cheered_today ? "Você já mandou parabéns hoje" : "Mandar parabéns"}">👏${p.cheered_today ? " Enviado" : ""}</button>`;

function noTeamCard() {
    return `
        <article class="${CARD}" id="team-card">
            <h2 class="font-semibold">Seu time</h2>
            <p class="mt-1 text-sm text-gray-400">Até 10 pessoas enfrentam um chefão por semana: cada tarefa concluída tira vida dele.</p>
            <form data-create-team class="mt-4 flex gap-2">
                <input name="name" required minlength="3" maxlength="40" placeholder="Nome do time" class="${INPUT}" aria-label="Nome do time">
                <button type="submit" class="${BUTTON}">Criar</button>
            </form>
            <form data-join-team class="mt-3 flex gap-2">
                <input name="code" required minlength="6" maxlength="6" placeholder="Código de convite" class="${INPUT} uppercase" aria-label="Código de convite">
                <button type="submit" class="${BUTTON}">Entrar</button>
            </form>
        </article>`;
}

function teamCard(t) {
    const ends = new Date(`${t.week.ends}T00:00:00`).toLocaleDateString("pt-BR", { weekday: "long" });
    return `
        <article class="${CARD}" id="team-card">
            <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h2 class="text-lg font-bold">${escapeHtml(t.team_name)}</h2>
                    <p class="text-xs text-gray-400">${t.members.length} de ${t.max_members} pessoas</p>
                </div>
                <div class="text-right">
                    <p class="text-xs text-gray-400">Código de convite</p>
                    <p class="font-mono text-lg font-bold tracking-widest text-yellow-300" data-invite-code>${escapeHtml(t.invite_code ?? "")}</p>
                    <div class="mt-1 flex justify-end gap-1">
                        <button type="button" class="${SMALL}" data-copy-code>Copiar convite</button>
                        ${t.is_leader ? `<button type="button" class="${SMALL}" data-new-code>Trocar</button>` : ""}
                    </div>
                </div>
            </div>
            <div class="mt-5 rounded-xl bg-game-raise p-4">
                <p class="mb-3 text-xs uppercase tracking-wide text-gray-400">Semana até ${ends}</p>
                ${bossBlock(t.week)}
                <p class="mt-3 text-xs text-gray-500">Derrotar o chefão dá 🪙 60 e a missão dá 🪙 30 para quem ajudou. Tarefa relâmpago não conta.</p>
            </div>
            <h3 class="mt-5 text-sm font-semibold">Membros</h3>
            <ul class="mt-3 space-y-3">
                ${t.members.map((m) => personRow(m, {
                    extra: ` · ⚔️ ${formatNumber(m.damage)} de dano${m.role === "LEADER" ? " · 👑 líder" : ""}`,
                    actions: m.is_me ? `<span class="text-xs text-purple-300">você</span>`
                        : cheerButton(m) + (t.is_leader ? `<button type="button" class="${SMALL}" data-kick="${m.user_id}" aria-label="Tirar ${escapeHtml(m.name)} do time">✕</button>` : "")
                })).join("")}
            </ul>
            <button type="button" data-leave-team class="mt-5 text-xs text-red-300 hover:underline">Sair do time</button>
        </article>`;
}

function friendsCard(f) {
    return `
        <article class="${CARD}" id="friends-card">
            <h2 class="font-semibold">Amigos</h2>
            <p class="mt-1 text-xs text-gray-400">Amigos veem seu personagem, patente, nível, sequência e conquistas. Tarefas e recompensas nunca aparecem.</p>
            <form data-add-friend class="mt-4 flex gap-2">
                <input name="username" required placeholder="Nome de usuário" class="${INPUT}" aria-label="Nome de usuário do amigo" autocomplete="off">
                <button type="submit" class="${BUTTON}">Adicionar</button>
            </form>
            ${f.incoming.length ? `
                <h3 class="mt-5 text-sm font-semibold">Pedidos para você</h3>
                <ul class="mt-2 space-y-2">${f.incoming.map((p) => `
                    <li class="flex items-center justify-between gap-2 text-sm" data-incoming="${p.user_id}">
                        <span>@${escapeHtml(p.username)}</span>
                        <span class="flex gap-1">
                            <button type="button" class="${SMALL}" data-accept="${p.user_id}">Aceitar</button>
                            <button type="button" class="${SMALL}" data-decline="${p.user_id}">Recusar</button>
                        </span>
                    </li>`).join("")}</ul>` : ""}
            ${f.outgoing.length ? `<p class="mt-4 text-xs text-gray-500">Aguardando: ${f.outgoing.map((p) => `@${escapeHtml(p.username)}`).join(", ")}</p>` : ""}
            ${f.cheers.length ? `
                <div class="mt-5 rounded-xl bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200" data-cheers>
                    👏 ${f.cheers.slice(0, 5).map((c) => escapeHtml(c.from)).join(", ")} ${f.cheers.length === 1 ? "mandou" : "mandaram"} parabéns esta semana.
                </div>` : ""}
            <ul class="mt-5 space-y-3">
                ${f.friends.length ? f.friends.map((p) => personRow(p, {
                    actions: cheerButton(p) + `<button type="button" class="${SMALL}" data-unfriend="${p.user_id}" aria-label="Desfazer amizade com ${escapeHtml(p.name)}">✕</button>`
                })).join("") : `<li class="text-sm text-gray-400">Adicione alguém pelo nome de usuário.</li>`}
            </ul>
        </article>`;
}

async function render() {
    if (!root?.isConnected) return;
    const [team, friends] = await Promise.all([getTeam(), getFriends()]);

    if (team.success && !team.available) {
        root.innerHTML = `<article class="${CARD}"><p class="text-sm text-gray-300">Times e amigos chegam com a próxima atualização do servidor.</p></article>`;
        return;
    }
    if (!team.success || !friends.success) {
        root.innerHTML = `<article class="${CARD}"><p class="text-sm text-red-300">Não foi possível carregar times e amigos.</p>
            <button type="button" data-retry class="mt-3 ${BUTTON}">Tentar de novo</button></article>`;
        return;
    }

    root.innerHTML = `
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>${team.data ? teamCard(team.data) : noTeamCard()}</div>
            <div>${friendsCard(friends.data)}</div>
        </div>`;

    root.querySelectorAll("canvas[data-look]").forEach((canvas) =>
        renderCharacter(canvas, { appearance: JSON.parse(canvas.dataset.look), framing: "bust", scale: 1, animate: false }));
}

async function act(button, action, success) {
    if (button) button.disabled = true;
    try {
        const r = await action();
        if (r && r.success === false) showErrorToast(r.data?.message || "Não foi possível concluir.");
        else if (success) showSuccessToast(typeof success === "function" ? success(r) : success);
    } catch (error) {
        console.error("Erro na tela Times:", error);
        showErrorToast("Ocorreu um erro inesperado. Tente de novo.");
    } finally {
        await render();
    }
}

export async function initTeamsPage(container) {
    root = container;
    events?.abort();
    events = new AbortController();
    const { signal } = events;

    root.addEventListener("submit", (event) => {
        const form = event.target;
        event.preventDefault();
        const button = form.querySelector("button");
        if (form.matches("[data-create-team]")) act(button, () => createTeam(form.name.value), "Time criado. Mande o código para a galera.");
        if (form.matches("[data-join-team]")) act(button, () => joinTeam(form.code.value), (r) => `Você entrou no ${r.data.team_name}.`);
        if (form.matches("[data-add-friend]")) act(button, () => requestFriend(form.username.value),
            (r) => (r.data.status === "ACCEPTED" ? "Agora vocês são amigos." : "Pedido enviado."));
    }, { signal });

    root.addEventListener("click", async (event) => {
        const el = event.target.closest("button");
        if (!el) return;
        const d = el.dataset;
        if ("retry" in d) return render();
        if (d.cheer) return act(el, () => cheer(Number(d.cheer)), "Parabéns enviado 👏");
        if (d.accept) return act(el, () => respondFriend(Number(d.accept), true), "Amizade aceita.");
        if (d.decline) return act(el, () => respondFriend(Number(d.decline), false));
        if (d.unfriend && await confirmAction({ title: "Desfazer amizade", message: "Vocês deixam de ver o perfil um do outro.", confirmText: "Desfazer", variant: "danger" })) {
            return act(el, () => removeFriend(Number(d.unfriend)));
        }
        if (d.kick && await confirmAction({ title: "Tirar do time", message: "A pessoa sai do time. Ela só volta com o código.", confirmText: "Tirar", variant: "danger" })) {
            return act(el, () => kickMember(Number(d.kick)));
        }
        if ("leaveTeam" in d && await confirmAction({ title: "Sair do time", message: "Você deixa de ajudar contra o chefão desta semana.", confirmText: "Sair", variant: "danger" })) {
            return act(el, () => leaveTeam(), "Você saiu do time.");
        }
        if ("newCode" in d) return act(el, () => newTeamCode(), "Código trocado. O antigo não vale mais.");
        if ("copyCode" in d) {
            const code = root.querySelector("[data-invite-code]")?.textContent.trim();
            const text = `Entra no meu time no Daily Level Up! Código: ${code}`;
            try {
                await navigator.clipboard.writeText(text);
                showSuccessToast("Convite copiado.");
            } catch {
                showErrorToast(`Não deu para copiar. O código é ${code}.`);
            }
        }
    }, { signal });

    await render();
}
