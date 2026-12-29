/**
 * ============================================================
 * Daily Level Up
 * Avisos depois de concluir uma tarefa (tela Tarefas e tela Hoje)
 * ============================================================
 */

import { getAttribute } from "../character/attributes.js";
import { refreshCharacter } from "../character/character.controller.js";
import { getToday } from "../services/today.service.js";
import { celebrateCompletion } from "./juice.ui.js";
import { PROGRESS_EVENT } from "./hud.ui.js";
import {
    showSuccessToast, showWarningToast, showInfoToast, showLevelUpToast,
    showAchievementUnlockedToast, showStreakToast
} from "./toast.ui.js";

/** "+55 XP em 💪 Vigor (foco +10%)". Vazio se o banco ainda não devolve o atributo. */
export function attributeGainText(completion) {
    if (!completion.attribute) return "";
    const attribute = getAttribute(completion.attribute);
    const focus = completion.focus_bonus ? " (foco +10%)" : "";
    return ` +${completion.attribute_xp_awarded} XP em ${attribute.emoji} ${attribute.label}${focus}.`;
}

export async function showCompletionFeedback(completion) {

    celebrateCompletion(completion, completion.attribute ? getAttribute(completion.attribute).color : undefined);

    showSuccessToast(
        `Você recebeu ${completion.xp_awarded} XP e ${completion.points_awarded} pontos.` + attributeGainText(completion),
        "Tarefa concluída"
    );

    if (completion.attribute_leveled_up) {
        const attribute = getAttribute(completion.attribute);
        showInfoToast(`${attribute.emoji} ${attribute.label} chegou ao nível ${completion.attribute_level}.`, "Atributo subiu de nível");
    }

    showStreakToast(completion.streak);

    if (completion.leveled_up) {
        refreshCharacter(); // a patente pode ter mudado
        showLevelUpToast(completion.current_level);
    }

    (Array.isArray(completion.achievements_unlocked) ? completion.achievements_unlocked : []).forEach((achievement, index) => {
        // Intervalo para várias conquistas não aparecerem juntas.
        window.setTimeout(() => showAchievementUnlockedToast(achievement), index * 700);
    });

    if (completion.quick_task) {
        showWarningToast("Tarefa criada e concluída em menos de 5 minutos vale metade do XP e não conta para o time.", "Tarefa relâmpago");
    }

    if (completion.attribute_capped) {
        const attribute = getAttribute(completion.attribute);
        showWarningToast(`${attribute.emoji} ${attribute.label} já ganhou os 150 XP de hoje. O resto não conta.`, "Teto do atributo");
    }

    if (completion.xp_awarded < completion.base_xp_reward) {
        showWarningToast("Parte do XP não foi concedida porque você atingiu o limite diário.", "Limite diário de XP");
    }

    // Ler o dia também paga as missões que fecharam agora.
    const today = await getToday().catch(() => null);
    window.dispatchEvent(new Event(PROGRESS_EVENT));
    if (today?.data?.chest?.available) {
        showInfoToast("As 3 missões de hoje estão cumpridas. Abra o baú na tela Hoje.", "Baú liberado");
    }

    return today?.data ?? null;

}
