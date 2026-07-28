/**
 * ============================================================
 * Daily Level Up
 * Achievement Badges UI
 * ============================================================
 */

/**
 * Atualiza todos os indicadores de recompensas de conquistas.
 */
export function updateAchievementBadges(
    claimableCount
) {

    const count =
        Math.max(
            Number(claimableCount || 0),
            0
        );

    document
        .querySelectorAll(
            "[data-achievement-badge]"
        )
        .forEach((badge) => {

            const showBadge =
                count > 0;

            badge.classList.toggle(
                "hidden",
                !showBadge
            );

            /*
             * Caso futuramente queira mostrar o número,
             * o valor já ficará disponível no atributo.
             */
            badge.dataset.count =
                String(count);

            badge.setAttribute(
                "aria-label",
                showBadge
                    ? `${count} recompensa${count === 1 ? "" : "s"} de conquista disponível${count === 1 ? "" : "is"}`
                    : "Nenhuma recompensa de conquista disponível"
            );

        });

}