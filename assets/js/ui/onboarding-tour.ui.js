/**
 * ============================================================
 * Daily Level Up
 * Onboarding Tour UI
 * ============================================================
 */

import {
    icon
} from "./icons.ui.js";


let tourElements = null;

let activeTarget = null;

let activeCallbacks = {
    onPrevious:
        null,

    onNext:
        null,

    onSkip:
        null
};

let positionController = null;


/**
 * Classes aplicadas ao elemento destacado.
 *
 * Todas estão declaradas integralmente para que o
 * Tailwind CLI consiga detectá-las.
 */
const TARGET_HIGHLIGHT_CLASSES = [
    "relative",
    "z-[101]",
    "ring-4",
    "ring-purple-500",
    "ring-offset-4",
    "ring-offset-[#121212]",
    "shadow-[0_0_0_9999px_rgba(0,0,0,0.72)]"
];


/**
 * Cria os elementos globais do tutorial.
 */
function ensureTourElements() {

    if (
        tourElements?.root?.isConnected
    ) {
        return tourElements;
    }

    const wrapper =
        document.createElement(
            "div"
        );

    wrapper.innerHTML = `
        <div
            id="onboarding-tour"
            class="
                hidden
                fixed
                inset-0
                z-[110]
                pointer-events-none
            "
            aria-live="polite"
        >
            <section
                id="onboarding-tour-panel"
                class="
                    pointer-events-auto
                    fixed
                    w-[calc(100%-2rem)]
                    max-w-sm
                    rounded-2xl
                    border
                    border-purple-500/30
                    bg-game-panel
                    p-5
                    shadow-2xl
                "
                role="dialog"
                aria-modal="true"
                aria-labelledby="onboarding-tour-title"
                aria-describedby="onboarding-tour-description"
            >
                <div
                    class="
                        flex
                        items-start
                        justify-between
                        gap-4
                    "
                >
                    <div
                        class="
                            flex
                            min-w-0
                            items-center
                            gap-3
                        "
                    >
                        <span
                            class="
                                flex
                                h-10
                                w-10
                                flex-shrink-0
                                items-center
                                justify-center
                                rounded-xl
                                bg-purple-500/10
                                text-purple-400
                            "
                            aria-hidden="true"
                        >
                            ${icon(
                                "star",
                                "h-5 w-5"
                            )}
                        </span>

                        <div class="min-w-0">
                            <p
                                id="onboarding-tour-progress"
                                class="
                                    text-xs
                                    font-medium
                                    uppercase
                                    tracking-wide
                                    text-purple-400
                                "
                            >
                                Etapa 1 de 1
                            </p>

                            <h2
                                id="onboarding-tour-title"
                                class="
                                    mt-1
                                    text-lg
                                    font-semibold
                                    text-white
                                "
                            >
                                Guia Inicial
                            </h2>
                        </div>
                    </div>

                    <button
                        type="button"
                        id="onboarding-tour-close"
                        class="
                            flex
                            h-9
                            w-9
                            flex-shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            text-gray-500
                            transition
                            hover:bg-game-raise
                            hover:text-white
                        "
                        aria-label="Pular tutorial"
                        title="Pular tutorial"
                    >
                        ${icon(
                            "close",
                            "h-5 w-5"
                        )}
                    </button>
                </div>

                <p
                    id="onboarding-tour-description"
                    class="
                        mt-4
                        text-sm
                        leading-relaxed
                        text-gray-300
                    "
                ></p>

                <div
                    class="
                        mt-5
                        h-1.5
                        overflow-hidden
                        rounded-full
                        bg-game-high
                    "
                    aria-hidden="true"
                >
                    <div
                        id="onboarding-tour-progress-bar"
                        class="
                            h-full
                            rounded-full
                            bg-purple-600
                            transition-all
                            duration-300
                        "
                        style="width: 0%"
                    ></div>
                </div>

                <div
                    class="
                        mt-5
                        flex
                        flex-col-reverse
                        gap-3
                        sm:flex-row
                        sm:items-center
                        sm:justify-between
                    "
                >
                    <button
                        type="button"
                        id="onboarding-tour-skip"
                        class="
                            px-2
                            py-2
                            text-sm
                            font-medium
                            text-gray-500
                            transition
                            hover:text-red-400
                        "
                    >
                        Pular tutorial
                    </button>

                    <div
                        class="
                            flex
                            gap-2
                            sm:justify-end
                        "
                    >
                        <button
                            type="button"
                            id="onboarding-tour-previous"
                            class="
                                inline-flex
                                flex-1
                                items-center
                                justify-center
                                gap-2
                                rounded-lg
                                bg-game-raise
                                px-4
                                py-2.5
                                text-sm
                                font-medium
                                text-gray-300
                                transition
                                hover:bg-game-high
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                                sm:flex-none
                            "
                        >
                            <span
                                class="rotate-180"
                                aria-hidden="true"
                            >
                                ${icon(
                                    "chevronRight",
                                    "h-4 w-4"
                                )}
                            </span>

                            Anterior
                        </button>

                        <button
                            type="button"
                            id="onboarding-tour-next"
                            class="
                                inline-flex
                                flex-1
                                items-center
                                justify-center
                                gap-2
                                rounded-lg
                                bg-purple-600
                                px-4
                                py-2.5
                                text-sm
                                font-semibold
                                text-white
                                transition
                                hover:bg-purple-700
                                sm:flex-none
                            "
                        >
                            <span
                                id="onboarding-tour-next-label"
                            >
                                Próximo
                            </span>

                            <span
                                id="onboarding-tour-next-icon"
                                aria-hidden="true"
                            >
                                ${icon(
                                    "chevronRight",
                                    "h-4 w-4"
                                )}
                            </span>
                        </button>
                    </div>
                </div>
            </section>
        </div>
    `;

    const root =
        wrapper.firstElementChild;

    document.body.appendChild(
        root
    );

    tourElements = {
        root,

        panel:
            root.querySelector(
                "#onboarding-tour-panel"
            ),

        progress:
            root.querySelector(
                "#onboarding-tour-progress"
            ),

        title:
            root.querySelector(
                "#onboarding-tour-title"
            ),

        description:
            root.querySelector(
                "#onboarding-tour-description"
            ),

        progressBar:
            root.querySelector(
                "#onboarding-tour-progress-bar"
            ),

        closeButton:
            root.querySelector(
                "#onboarding-tour-close"
            ),

        skipButton:
            root.querySelector(
                "#onboarding-tour-skip"
            ),

        previousButton:
            root.querySelector(
                "#onboarding-tour-previous"
            ),

        nextButton:
            root.querySelector(
                "#onboarding-tour-next"
            ),

        nextLabel:
            root.querySelector(
                "#onboarding-tour-next-label"
            ),

        nextIcon:
            root.querySelector(
                "#onboarding-tour-next-icon"
            )
    };

    bindTourEvents();

    return tourElements;

}


/**
 * Configura os eventos fixos do componente.
 */
function bindTourEvents() {

    tourElements.previousButton
        .addEventListener(
            "click",
            () => {

                activeCallbacks
                    .onPrevious
                    ?.();

            }
        );

    tourElements.nextButton
        .addEventListener(
            "click",
            () => {

                activeCallbacks
                    .onNext
                    ?.();

            }
        );

    tourElements.skipButton
        .addEventListener(
            "click",
            () => {

                activeCallbacks
                    .onSkip
                    ?.();

            }
        );

    tourElements.closeButton
        .addEventListener(
            "click",
            () => {

                activeCallbacks
                    .onSkip
                    ?.();

            }
        );

}


/**
 * Remove o destaque do alvo anterior.
 */
function clearActiveTarget() {

    if (!activeTarget) {
        return;
    }

    activeTarget.classList.remove(
        ...TARGET_HIGHLIGHT_CLASSES
    );

    activeTarget =
        null;

}


/**
 * Retorna somente elementos atualmente visíveis.
 */
function isElementVisible(
    element
) {

    if (!element) {
        return false;
    }

    const styles =
        window.getComputedStyle(
            element
        );

    const rect =
        element.getBoundingClientRect();

    return (
        styles.display !== "none" &&
        styles.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0
    );

}


/**
 * Localiza um alvo visível.
 */
function findVisibleTarget(
    targetName
) {

    return Array
        .from(
            document.querySelectorAll(
                `[data-onboarding-target="${targetName}"]`
            )
        )
        .find(
            isElementVisible
        ) ?? null;

}


/**
 * Espera um alvo ficar visível (dados da tela carregando), até `timeout` ms.
 */
async function waitForVisibleTarget(
    targetName,
    timeout = 5000
) {

    const deadline = Date.now() + timeout;

    let target = findVisibleTarget(targetName);

    while (!target && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        target = findVisibleTarget(targetName);
    }

    return target;

}


/**
 * Posiciona o painel no mobile.
 */
function positionPanelOnMobile() {

    const panel =
        tourElements.panel;

    panel.style.left =
        "1rem";

    panel.style.right =
        "1rem";

    panel.style.bottom =
        "5.5rem";

    panel.style.top =
        "auto";

    panel.style.width =
        "auto";

}


/**
 * Posiciona o painel próximo ao alvo no desktop.
 */
function positionPanelOnDesktop(
    target,
    placement
) {

    const panel =
        tourElements.panel;

    const targetRect =
        target.getBoundingClientRect();

    const panelRect =
        panel.getBoundingClientRect();

    const spacing =
        16;

    const viewportPadding =
        16;

    let left =
        targetRect.left;

    let top =
        targetRect.bottom +
        spacing;

    if (placement === "top") {

        top =
            targetRect.top -
            panelRect.height -
            spacing;

    } else if (
        placement === "left"
    ) {

        left =
            targetRect.left -
            panelRect.width -
            spacing;

        top =
            targetRect.top;

    } else if (
        placement === "right"
    ) {

        left =
            targetRect.right +
            spacing;

        top =
            targetRect.top;

    }

    left =
        Math.min(
            Math.max(
                left,
                viewportPadding
            ),
            window.innerWidth -
                panelRect.width -
                viewportPadding
        );

    top =
        Math.min(
            Math.max(
                top,
                viewportPadding
            ),
            window.innerHeight -
                panelRect.height -
                viewportPadding
        );

    panel.style.left =
        `${left}px`;

    panel.style.top =
        `${top}px`;

    panel.style.right =
        "auto";

    panel.style.bottom =
        "auto";

    panel.style.width =
        "";
}


/**
 * Posiciona novamente o painel.
 */
function updateTourPosition(
    placement = "bottom"
) {

    if (
        !tourElements ||
        !activeTarget
    ) {
        return;
    }

    if (
        window.innerWidth < 768
    ) {

        positionPanelOnMobile();
        return;

    }

    positionPanelOnDesktop(
        activeTarget,
        placement
    );

}


/**
 * Configura eventos temporários de posição.
 */
function setupPositionListeners(
    placement
) {

    positionController?.abort();

    positionController =
        new AbortController();

    const signal =
        positionController.signal;

    const update =
        () => {

            window.requestAnimationFrame(
                () => {
                    updateTourPosition(
                        placement
                    );
                }
            );

        };

    window.addEventListener(
        "resize",
        update,
        { signal }
    );

    window.addEventListener(
        "scroll",
        update,
        {
            signal,
            capture:
                true
        }
    );

}


/**
 * Exibe uma etapa do tutorial.
 */
export async function showOnboardingStep({
    step,
    totalSteps,
    target,
    title,
    description,
    placement = "bottom",
    isFinal = false,
    onPrevious,
    onNext,
    onSkip
}) {

    const elements =
        ensureTourElements();

    clearActiveTarget();

    activeCallbacks = {
        onPrevious,
        onNext,
        onSkip
    };

    // A tela pode ainda estar carregando dados: espera o alvo aparecer.
    const targetElement =
        await waitForVisibleTarget(
            target
        );

    if (!targetElement) {

        throw new Error(
            `Alvo do onboarding não encontrado: ${target}`
        );

    }

    activeTarget =
        targetElement;

    activeTarget.scrollIntoView({
        behavior:
            "smooth",

        block:
            "center",

        inline:
            "nearest"
    });

    /*
     * Aguarda o scroll suave se estabilizar antes
     * de aplicar destaque e calcular a posição.
     */
    await new Promise(
        (resolve) => {
            window.setTimeout(
                resolve,
                350
            );
        }
    );

    activeTarget.classList.add(
        ...TARGET_HIGHLIGHT_CLASSES
    );

    elements.progress.textContent =
        `Etapa ${step} de ${totalSteps}`;

    elements.title.textContent =
        title;

    elements.description.textContent =
        description;

    elements.progressBar.style.width =
        `${(
            step /
            totalSteps
        ) * 100}%`;

    elements.previousButton.disabled =
        step <= 1;

    elements.nextLabel.textContent =
        isFinal
            ? "Concluir"
            : "Próximo";

    elements.nextIcon.classList.toggle(
        "hidden",
        isFinal
    );

    elements.root.classList.remove(
        "hidden"
    );

    document.body.classList.add(
        "overflow-hidden"
    );

    setupPositionListeners(
        placement
    );

    updateTourPosition(
        placement
    );

    window.setTimeout(
        () => {

            elements.nextButton.focus();

        },
        0
    );

}


/**
 * Oculta o componente visual.
 */
export function hideOnboardingTour() {

    positionController?.abort();

    positionController =
        null;

    clearActiveTarget();

    activeCallbacks = {
        onPrevious:
            null,

        onNext:
            null,

        onSkip:
            null
    };

    if (tourElements) {

        tourElements.root.classList.add(
            "hidden"
        );

    }

    document.body.classList.remove(
        "overflow-hidden"
    );

}