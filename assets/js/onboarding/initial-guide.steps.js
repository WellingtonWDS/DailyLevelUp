/**
 * ============================================================
 * Daily Level Up
 * Guia Inicial — Etapas
 * ============================================================
 */

/**
 * Etapas do Guia Inicial (versão 2: passa por todas as telas).
 *
 * target corresponde ao atributo:
 * data-onboarding-target="..."
 */
export const INITIAL_GUIDE_STEPS =
    Object.freeze([

        Object.freeze({
            step:
                1,

            route:
                "dashboard",

            target:
                "dashboard-welcome",

            title:
                "Bem-vindo ao Daily Level Up!",

            description:
                "Sua rotina agora funciona como uma jornada de evolução. " +
                "Ao concluir tarefas, você ganha experiência, pontos e " +
                "progresso para desenvolver seu personagem.",

            placement:
                "bottom"
        }),

        Object.freeze({
            step:
                2,

            route:
                "dashboard",

            target:
                "dashboard-progression",

            title:
                "Nível e experiência",

            description:
                "As tarefas concedem XP. A barra mostra sua evolução até " +
                "o próximo nível, enquanto os indicadores detalham seu " +
                "progresso atual.",

            placement:
                "bottom"
        }),

        Object.freeze({
            step:
                3,

            route:
                "dashboard",

            target:
                "dashboard-points",

            title:
                "Pontos disponíveis",

            description:
                "Além de XP, suas tarefas podem conceder pontos. Eles " +
                "podem ser trocados pelas recompensas que você cadastrar.",

            placement:
                "right"
        }),

        Object.freeze({
            step:
                4,

            route:
                "dashboard",

            target:
                "dashboard-streak",

            title:
                "Sequência de consistência",

            description:
                "Conclua pelo menos uma tarefa válida dentro do prazo para " +
                "manter sua sequência diária. Escudos podem proteger dias " +
                "perdidos quando houver saldo disponível.",

            placement:
                "left"
        }),

        Object.freeze({
            step:
                5,

            route:
                "dashboard",

            target:
                "dashboard-activity-summary",

            title:
                "Resumo da sua atividade",

            description:
                "Aqui você acompanha tarefas pendentes, concluídas hoje, " +
                "atrasadas e a quantidade de conquistas desbloqueadas.",

            placement:
                "top"
        }),

        Object.freeze({
            step: 6,
            route: "tasks",
            target: "tasks-tabs",
            title: "Suas tarefas",
            description:
                "Cadastre aqui o que você quer cumprir. O peso da tarefa " +
                "define quanto XP e quantos pontos ela rende. Use o botão " +
                "Nova tarefa (no celular, o botão + no canto da tela).",
            placement: "bottom"
        }),
        Object.freeze({
            step: 7,
            route: "tasks",
            target: "tasks-recurrent-tab",
            title: "Tarefas recorrentes",
            description:
                "Hábitos que se repetem, como treinar ou estudar, viram " +
                "tarefas recorrentes: diárias, semanais, mensais ou anuais. " +
                "Elas aparecem sozinhas no dia certo e podem ser pausadas.",
            placement: "bottom"
        }),
        Object.freeze({
            step: 8,
            route: "rewards",
            target: "rewards-summary",
            title: "Recompensas",
            description:
                "Troque seus pontos por recompensas da vida real que você " +
                "mesmo define, como um café especial ou um episódio da sua " +
                "série. Algumas exigem um nível mínimo.",
            placement: "bottom"
        }),
        Object.freeze({
            step: 9,
            route: "profile",
            target: "profile-tabs",
            title: "Perfil e conquistas",
            description:
                "No Perfil você acompanha sua evolução, a sequência e o " +
                "calendário de consistência. Conquistas desbloqueadas " +
                "precisam ser resgatadas na aba Conquistas.",
            placement: "bottom"
        }),
        Object.freeze({
            step: 10,
            route: "dashboard",
            target: "dashboard-quick-access",
            title: "Sua jornada começou",
            description:
                "Use os acessos rápidos para voltar às tarefas, recompensas " +
                "e perfil. Você pode rever este guia quando quiser no " +
                "Manual da Guilda, em Ajuda.",
            placement: "top",
            isFinal: true
        })
    ]);


/**
 * Obtém uma etapa pelo número persistido.
 */
export function getInitialGuideStep(
    stepNumber
) {

    const normalizedStep =
        Number(stepNumber);

    return (
        INITIAL_GUIDE_STEPS.find(
            (step) =>
                step.step ===
                normalizedStep
        ) ??
        INITIAL_GUIDE_STEPS[0]
    );

}