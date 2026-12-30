/**
 * ============================================================
 * Daily Level Up
 * Tela Times (versão 2.0): seu time, chefão semanal e amigos
 * ============================================================
 */

import {
    getTeam, getFriends, createTeam, joinTeam, leaveTeam, kickMember, newTeamCode,
    requestFriend, respondFriend, removeFriend, cheer,
    getChallenges, getLeague, getRankings, challengeFriend, respondChallenge, cancelChallenge, joinLeague, leaveLeague
} from "../services/social.service.js";
import { renderCharacter } from "../character/character.ui.js";
import { RANKS } from "../character/parts.js";
import { ATTRIBUTES } from "../character/attributes.js";
import { bossBlock, paintBosses } from "../ui/boss.ui.js";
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
                ${p.appearance?.title ? `<p class="truncate text-[11px] text-yellow-200">🏷️ ${escapeHtml(p.appearance.title)}</p>` : ""}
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

const TIERS = {
    BRONZE: { label: "Bronze", icon: "🥉", color: "text-orange-300" },
    PRATA: { label: "Prata", icon: "🥈", color: "text-gray-200" },
    OURO: { label: "Ouro", icon: "🥇", color: "text-yellow-300" },
    DIAMANTE: { label: "Diamante", icon: "💎", color: "text-sky-300" }
};
const RESULT = { UP: "subiu de divisão", DOWN: "desceu de divisão", STAY: "ficou na divisão" };
const dayName = (iso) => new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });

function challengesCard(list, friends) {
    const open = list.filter((c) => c.status !== "DONE");
    const done = list.filter((c) => c.status === "DONE").slice(0, 3);
    const row = (c) => {
        const name = escapeHtml(c.opponent_name);
        const pot = c.stake ? ` · 🪙 ${c.stake} cada` : " · sem aposta";
        if (c.status === "PENDING" && !c.mine) return `
            <li class="rounded-xl bg-game-raise p-3 text-sm" data-challenge="${c.challenge_id}">
                <p><b>${name}</b> te desafiou${pot}</p>
                <div class="mt-2 flex gap-1">
                    <button type="button" class="${SMALL}" data-accept-challenge="${c.challenge_id}">Aceitar${c.stake ? ` (🪙 ${c.stake})` : ""}</button>
                    <button type="button" class="${SMALL}" data-decline-challenge="${c.challenge_id}">Recusar</button>
                </div>
            </li>`;
        if (c.status === "PENDING") return `
            <li class="flex items-center justify-between gap-2 rounded-xl bg-game-raise p-3 text-sm" data-challenge="${c.challenge_id}">
                <span>Esperando <b>${name}</b> aceitar${pot}</span>
                <button type="button" class="${SMALL}" data-cancel-challenge="${c.challenge_id}">Cancelar</button>
            </li>`;
        if (c.status === "ACTIVE") {
            const lead = c.my_tasks > c.their_tasks ? "text-green-300" : c.my_tasks < c.their_tasks ? "text-red-300" : "text-gray-200";
            return `
            <li class="rounded-xl bg-game-raise p-3 text-sm" data-challenge="${c.challenge_id}">
                <div class="flex items-center justify-between gap-2">
                    <span>⚔️ Você × <b>${name}</b>${pot}</span>
                    <span class="font-mono text-lg font-bold ${lead}" data-score>${c.my_tasks} × ${c.their_tasks}</span>
                </div>
                <p class="mt-1 text-xs text-gray-400">Termina ${dayName(c.ends_at)}. Tarefa relâmpago não conta.</p>
            </li>`;
        }
        return "";
    };
    return `
        <article class="${CARD}" id="challenges-card">
            <h2 class="font-semibold">⚔️ Desafios</h2>
            <p class="mt-1 text-xs text-gray-400">Quem concluir mais tarefas em 7 dias leva a aposta dos dois. Empate devolve.</p>
            ${friends.length ? `
                <form data-challenge-form class="mt-4 flex flex-wrap gap-2">
                    <select name="friend" aria-label="Amigo para desafiar" class="${INPUT}">
                        ${friends.map((f) => `<option value="${f.user_id}">${escapeHtml(f.name)}</option>`).join("")}
                    </select>
                    <label class="flex items-center gap-1 text-sm text-gray-300">🪙
                        <input name="stake" type="number" min="0" max="100" step="5" value="20" aria-label="Aposta em ouro"
                               class="w-20 rounded-lg border border-game-edge2 bg-game-raise px-2 py-2 text-sm text-white">
                    </label>
                    <button type="submit" class="${BUTTON}">Desafiar</button>
                </form>` : `<p class="mt-3 text-sm text-gray-400">Adicione um amigo para desafiar.</p>`}
            ${open.length ? `<ul class="mt-4 space-y-2">${open.map(row).join("")}</ul>` : ""}
            ${done.length ? `<ul class="mt-4 space-y-1 text-xs text-gray-400">${done.map((c) => `
                <li>${c.won === true ? "🏆 Venceu" : c.won === false ? "Perdeu" : "Empatou"} contra ${escapeHtml(c.opponent_name)} (${c.my_tasks} × ${c.their_tasks})</li>`).join("")}</ul>` : ""}
        </article>`;
}

function leagueCard(l) {
    if (!l.joined) return `
        <article class="${CARD}" id="league-card">
            <h2 class="font-semibold">🏟️ Liga semanal</h2>
            <p class="mt-1 text-sm text-gray-400">Até 30 pessoas da mesma divisão disputam o XP da semana. Os melhores sobem
                (Bronze → Prata → Ouro → Diamante), os últimos descem, e o pódio ganha 🪙 30, 20 e 10.</p>
            <p class="mt-2 text-xs text-gray-500">Na liga, quem não é seu amigo vê só o nome do seu personagem, a patente e o XP da semana.</p>
            <button type="button" data-join-league class="mt-4 ${BUTTON}">Entrar na liga</button>
        </article>`;
    const tier = TIERS[l.tier] ?? TIERS.BRONZE;
    const size = l.standings.length;
    return `
        <article class="${CARD}" id="league-card">
            <div class="flex items-center justify-between gap-2">
                <h2 class="font-semibold">🏟️ Liga <span class="${tier.color}" data-tier>${tier.icon} ${tier.label}</span></h2>
                <span class="text-xs text-gray-400">até ${dayName(l.ends)}</span>
            </div>
            ${l.last_result ? `<p class="mt-1 text-xs text-gray-400" data-last-result>Semana passada: ${l.last_result.position}º lugar, ${RESULT[l.last_result.result]}.</p>` : ""}
            <ol class="mt-3 space-y-1 text-sm">
                ${l.standings.map((p) => {
                    const zone = p.position <= l.promote && l.tier !== "DIAMANTE" ? "border-l-green-400"
                        : p.position > size - l.demote && l.tier !== "BRONZE" ? "border-l-red-400" : "border-l-transparent";
                    return `
                    <li class="flex items-center gap-3 rounded-lg border-l-4 ${zone} px-3 py-1.5 ${p.is_me ? "bg-purple-500/15" : "bg-game-raise"}" ${p.is_me ? "data-me" : ""}>
                        <span class="w-6 text-right font-bold text-gray-400">${p.position}</span>
                        <span class="min-w-0 flex-1 truncate">${escapeHtml(p.name)} <span class="text-xs text-gray-500">${(RANKS[p.rank] ?? RANKS.NOVATO).label}</span></span>
                        <span class="font-mono text-xs text-purple-200">${formatNumber(p.xp)} XP</span>
                    </li>`;
                }).join("")}
            </ol>
            <p class="mt-2 text-xs text-gray-500">Verde sobe, vermelho desce.${size < 5 ? " Com menos de 5 pessoas ninguém desce." : ""}</p>
            <button type="button" data-leave-league class="mt-3 text-xs text-red-300 hover:underline">Sair da liga</button>
        </article>`;
}

const BOARDS = [
    { key: "XP_WEEK", label: "⚡ XP da semana", unit: "XP" },
    { key: "XP_MONTH", label: "📅 XP do mês", unit: "XP" },
    { key: "LEVEL", label: "⭐ Nível", unit: "nível" },
    { key: "STREAK", label: "🔥 Sequência atual", unit: "dias" },
    { key: "STREAK_BEST", label: "🏅 Maior sequência", unit: "dias" },
    ...ATTRIBUTES.map((a) => ({ key: `ATTR_${a.key}`, label: `${a.emoji} ${a.label}`, unit: "nível" }))
];
const MEDAL = ["🥇", "🥈", "🥉"];
const ranking = { board: "XP_WEEK", scope: "FRIENDS" };

function rankingRows(rows, board) {
    if (!rows.length) return `<p class="mt-4 text-sm text-gray-400">Ninguém por aqui ainda.</p>`;
    return `
        <ol class="mt-4 space-y-1 text-sm">
            ${rows.map((p, i) => `
                ${i && p.place - rows[i - 1].place > 1 ? `<li class="text-center text-xs text-gray-500" aria-hidden="true">⋯</li>` : ""}
                <li class="flex items-center gap-3 rounded-lg px-3 py-1.5 ${p.is_me ? "bg-purple-500/15" : "bg-game-raise"}" ${p.is_me ? "data-me" : ""}>
                    <span class="w-7 text-right font-bold text-gray-400">${MEDAL[p.place - 1] ?? p.place}</span>
                    <span class="min-w-0 flex-1 truncate">${escapeHtml(p.name)}${p.is_me ? " (você)" : ""}
                        <span class="text-xs text-gray-500">${(RANKS[p.rank] ?? RANKS.NOVATO).label}</span></span>
                    <span class="font-mono text-xs text-purple-200">${formatNumber(p.value)} ${board.unit}</span>
                </li>`).join("")}
        </ol>`;
}

async function renderRankings() {
    const box = root?.querySelector("#rankings-card [data-rankings]");
    if (!box) return;
    const board = BOARDS.find((b) => b.key === ranking.board);
    const r = await getRankings(ranking.board, ranking.scope);
    if (!box.isConnected) return;
    if (r.success && !r.available) return root.querySelector("#rankings-card").remove();
    const me = r.data?.find((p) => p.is_me);
    box.innerHTML = !r.success ? `<p class="mt-4 text-sm text-red-300">Não foi possível carregar o ranking.</p>`
        : `${me ? `<p class="mt-3 text-xs text-gray-400" data-my-place>Você está em ${me.place}º de ${me.total}.</p>`
                : ranking.scope === "GLOBAL" ? `<p class="mt-3 text-xs text-gray-400">Entre na liga para aparecer no ranking geral.</p>` : ""}
           ${rankingRows(r.data, board)}`;
}

function rankingsCard() {
    const tab = (scope, label) => `<button type="button" data-scope="${scope}" aria-pressed="${ranking.scope === scope}"
        class="rounded-lg px-3 py-1.5 text-xs ${ranking.scope === scope ? "bg-purple-600 text-white" : "border border-game-edge2 text-gray-300"}">${label}</button>`;
    return `
        <article class="${CARD}" id="rankings-card">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="font-semibold">🏆 Rankings</h2>
                <div class="flex gap-1">${tab("FRIENDS", "Amigos e time")}${tab("GLOBAL", "Geral")}</div>
            </div>
            <select data-board aria-label="Qual ranking" class="mt-3 w-full rounded-lg border border-game-edge2 bg-game-raise px-3 py-2 text-sm text-white">
                ${BOARDS.map((b) => `<option value="${b.key}" ${b.key === ranking.board ? "selected" : ""}>${b.label}</option>`).join("")}
            </select>
            <div data-rankings><p class="mt-4 text-sm text-gray-400">Carregando…</p></div>
            <p class="mt-3 text-xs text-gray-500">No geral aparece só quem entrou na liga, com nome do personagem, patente e o número.</p>
        </article>`;
}

async function render() {
    if (!root?.isConnected) return;
    const [team, friends, challenges, league] = await Promise.all([getTeam(), getFriends(), getChallenges(), getLeague()]);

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
            <div class="space-y-5">
                ${team.data ? teamCard(team.data) : noTeamCard()}
                ${league.success && league.available && league.data ? leagueCard(league.data) : ""}
            </div>
            <div class="space-y-5">
                ${friendsCard(friends.data)}
                ${challenges.success && challenges.available ? challengesCard(challenges.data, friends.data.friends) : ""}
            </div>
            <div class="lg:col-span-2">${rankingsCard()}</div>
        </div>`;

    renderRankings();

    paintBosses(root);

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
        if (form.matches("[data-challenge-form]")) act(button, () => challengeFriend(Number(form.friend.value), Number(form.stake.value)),
            "Desafio enviado. Ele começa quando seu amigo aceitar.");
        if (form.matches("[data-add-friend]")) act(button, () => requestFriend(form.username.value),
            (r) => (r.data.status === "ACCEPTED" ? "Agora vocês são amigos." : "Pedido enviado."));
    }, { signal });

    root.addEventListener("change", (event) => {
        if (!event.target.matches("[data-board]")) return;
        ranking.board = event.target.value;
        renderRankings();
    }, { signal });

    root.addEventListener("click", async (event) => {
        const el = event.target.closest("button");
        if (!el) return;
        const d = el.dataset;
        if ("retry" in d) return render();
        if (d.scope) {
            ranking.scope = d.scope;
            root.querySelectorAll("[data-scope]").forEach((b) => {
                const on = b.dataset.scope === d.scope;
                b.setAttribute("aria-pressed", on);
                b.className = `rounded-lg px-3 py-1.5 text-xs ${on ? "bg-purple-600 text-white" : "border border-game-edge2 text-gray-300"}`;
            });
            return renderRankings();
        }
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
        if (d.acceptChallenge) return act(el, () => respondChallenge(Number(d.acceptChallenge), true), "Desafio aceito: 7 dias, valendo!");
        if (d.declineChallenge) return act(el, () => respondChallenge(Number(d.declineChallenge), false));
        if (d.cancelChallenge) return act(el, () => cancelChallenge(Number(d.cancelChallenge)), "Desafio cancelado. A aposta voltou.");
        if ("joinLeague" in d) return act(el, () => joinLeague(), "Você entrou na liga. Boa semana!");
        if ("leaveLeague" in d && await confirmAction({ title: "Sair da liga", message: "Você sai da tabela desta semana e perde a divisão.", confirmText: "Sair", variant: "danger" })) {
            return act(el, () => leaveLeague(), "Você saiu da liga.");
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
