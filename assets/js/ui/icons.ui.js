/**
 * ============================================================
 * Daily Level Up
 * SVG Icons
 * ============================================================
 *
 * Ícones baseados em traços, utilizando currentColor.
 * A cor e o tamanho são controlados por classes CSS/Tailwind.
 */

const ICON_PATHS = {

    skillTree: `
        <circle cx="12" cy="5" r="2"></circle><circle cx="5" cy="19" r="2"></circle><circle cx="19" cy="19" r="2"></circle><circle cx="12" cy="13" r="2"></circle><path d="M12 7v4"></path><path d="m10.6 14.4-4.2 3.2"></path><path d="m13.4 14.4 4.2 3.2"></path>
    `,

    sword: `
        <path d="M14.5 17.5 3 6V3h3l11.5 11.5"></path><path d="m13 19 6-6"></path><path d="m16 16 4 4"></path><path d="m19 21 2-2"></path>
    `,

    map: `
        <path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2z"></path><path d="M9 4v14"></path><path d="M15 6v14"></path>
    `,

    plus: `
        <path d="M12 5v14"></path>
        <path d="M5 12h14"></path>
    `,

    check: `
        <path d="M20 6 9 17l-5-5"></path>
    `,

    checkCircle: `
        <circle cx="12" cy="12" r="9"></circle>
        <path d="m8 12 2.5 2.5L16 9"></path>
    `,

    circle: `
        <circle cx="12" cy="12" r="9"></circle>
    `,

    clock: `
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 7v5l3 2"></path>
    `,

    calendar: `
        <rect
            x="3"
            y="5"
            width="18"
            height="16"
            rx="2"
        ></rect>
        <path d="M16 3v4"></path>
        <path d="M8 3v4"></path>
        <path d="M3 10h18"></path>
    `,

    calendarDays: `
        <rect
            x="3"
            y="5"
            width="18"
            height="16"
            rx="2"
        ></rect>
        <path d="M16 3v4"></path>
        <path d="M8 3v4"></path>
        <path d="M3 10h18"></path>
        <path d="M8 14h.01"></path>
        <path d="M12 14h.01"></path>
        <path d="M16 14h.01"></path>
        <path d="M8 18h.01"></path>
        <path d="M12 18h.01"></path>
    `,

    repeat: `
        <path d="m17 2 4 4-4 4"></path>
        <path d="M3 11V9a3 3 0 0 1 3-3h15"></path>
        <path d="m7 22-4-4 4-4"></path>
        <path d="M21 13v2a3 3 0 0 1-3 3H3"></path>
    `,

    refresh: `
        <path d="M20 6v5h-5"></path>
        <path d="M4 18v-5h5"></path>
        <path d="M18.5 9a7 7 0 0 0-12-2L4 11"></path>
        <path d="M5.5 15a7 7 0 0 0 12 2l2.5-4"></path>
    `,

    edit: `
        <path d="M12 20h9"></path>
        <path
            d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"
        ></path>
    `,

    trash: `
        <path d="M3 6h18"></path>
        <path d="M8 6V4h8v2"></path>
        <path d="M19 6 18 21H6L5 6"></path>
        <path d="M10 11v5"></path>
        <path d="M14 11v5"></path>
    `,

    pause: `
        <rect
            x="6"
            y="4"
            width="4"
            height="16"
            rx="1"
        ></rect>
        <rect
            x="14"
            y="4"
            width="4"
            height="16"
            rx="1"
        ></rect>
    `,

    play: `
        <path d="m8 5 11 7-11 7Z"></path>
    `,

    close: `
        <path d="M18 6 6 18"></path>
        <path d="m6 6 12 12"></path>
    `,

    eye: `
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path>
        <circle cx="12" cy="12" r="2.5"></circle>
    `,

    eyeOff: `
        <path d="m3 3 18 18"></path>
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
        <path d="M9.9 4.2A10.4 10.4 0 0 1 12 4c6.5 0 10 8 10 8a16.6 16.6 0 0 1-2.2 3.2"></path>
        <path d="M6.6 6.6C3.7 8.5 2 12 2 12s3.5 8 10 8a9.8 9.8 0 0 0 4.1-.9"></path>
    `,

    gift: `
        <rect
            x="3"
            y="8"
            width="18"
            height="13"
            rx="2"
        ></rect>
        <path d="M12 8v13"></path>
        <path d="M3 12h18"></path>
        <path d="M7.5 8C5 8 4 6.7 4 5.3S5.1 3 6.5 3C9 3 12 8 12 8"></path>
        <path d="M16.5 8C19 8 20 6.7 20 5.3S18.9 3 17.5 3C15 3 12 8 12 8"></path>
    `,

    trophy: `
        <path d="M8 21h8"></path>
        <path d="M12 17v4"></path>
        <path d="M7 4h10v4a5 5 0 0 1-10 0Z"></path>
        <path d="M7 6H4v2a4 4 0 0 0 4 4"></path>
        <path d="M17 6h3v2a4 4 0 0 1-4 4"></path>
    `,

    star: `
        <path d="m12 2 3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1L6.1 20l1.1-6.4L2.5 9 9 8Z"></path>
    `,

    user: `
        <circle cx="12" cy="8" r="4"></circle>
        <path d="M4 21a8 8 0 0 1 16 0"></path>
    `,

    users: `
        <circle cx="9" cy="8" r="3"></circle>
        <path d="M3 20a6 6 0 0 1 12 0"></path>
        <path d="M16 4.5a3 3 0 0 1 0 5.5"></path>
        <path d="M17 14a5 5 0 0 1 4 5"></path>
    `,

    logout: `
        <path d="M10 17l5-5-5-5"></path>
        <path d="M15 12H3"></path>
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
    `,

    alertTriangle: `
        <path d="M12 3 2 21h20Z"></path>
        <path d="M12 9v5"></path>
        <path d="M12 18h.01"></path>
    `,

    info: `
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 11v5"></path>
        <path d="M12 8h.01"></path>
    `,

    filter: `
        <path d="M4 5h16"></path>
        <path d="M7 12h10"></path>
        <path d="M10 19h4"></path>
    `,

    list: `
        <path d="M8 6h13"></path>
        <path d="M8 12h13"></path>
        <path d="M8 18h13"></path>
        <path d="M3 6h.01"></path>
        <path d="M3 12h.01"></path>
        <path d="M3 18h.01"></path>
    `,

    tasks: `
        <rect
            x="4"
            y="3"
            width="16"
            height="18"
            rx="2"
        ></rect>
        <path d="M9 8h7"></path>
        <path d="M9 12h7"></path>
        <path d="M9 16h5"></path>
        <path d="m6.5 8 .5.5 1-1"></path>
        <path d="m6.5 12 .5.5 1-1"></path>
    `,

    home: `
        <path d="m3 11 9-8 9 8"></path>
        <path d="M5 10v11h14V10"></path>
        <path d="M9 21v-7h6v7"></path>
    `,

    chevronRight: `
        <path d="m9 18 6-6-6-6"></path>
    `,

    chevronDown: `
        <path d="m6 9 6 6 6-6"></path>
    `,

    menu: `
        <path d="M4 6h16"></path>
        <path d="M4 12h16"></path>
        <path d="M4 18h16"></path>
    `,

    settings: `
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21h-4v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1L7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V3h4v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1H21v4h-.1a1.7 1.7 0 0 0-1.5 1Z"></path>
    `,

    fire: `
        <path d="M12 2s3 3 3 6a3 3 0 1 1-6 0c0-2 1-3 3-6Z"></path>
        <path d="M12 8c3 2 5 5 5 8a5 5 0 1 1-10 0c0-2 1-4 5-8Z"></path>
    `,

    points: `
        <ellipse cx="12" cy="6" rx="6" ry="2.5"></ellipse>
        <path d="M6 6v8c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6"></path>
        <path d="M6 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5"></path>
    `,

    analytics: `
        <path d="M4 20V4"></path>
        <path d="M4 20h16"></path>
        <rect x="7" y="11" width="2.5" height="7"></rect>
        <rect x="11" y="8" width="2.5" height="10"></rect>
        <rect x="15" y="5" width="2.5" height="13"></rect>
    `,

    underConstruction: `
        <path d="M4 20h16"></path>
        <path d="M7 20v-5l5-3 5 3v5"></path>
        <path d="M9 15h6"></path>
        <path d="M10 8l2-4 2 4"></path>
    `,

    hammer: `
        <path d="M14 4l6 6"></path>
        <path d="M13 5l-9 9"></path>
        <path d="M3 15l6 6"></path>
        <path d="M12 6l2-2"></path>
    `,

    award: `
        <circle cx="12" cy="14" r="4"></circle>
        <path d="M9 3h2l1 4h-2Z"></path>
        <path d="M13 3h2l-1 4h-2Z"></path>
        <path d="M10.5 14h3"></path>
        <path d="M12 12.5v3"></path>
    `,
    helpCircle: `
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M9.8 9a2.4 2.4 0 0 1 4.6 1c0 1.8-2.4 2-2.4 3.6"></path>
        <path d="M12 17h.01"></path>
    `,

    bookOpen: `
        <path d="M3 5.5A3.5 3.5 0 0 1 6.5 2H11v17H6.5A3.5 3.5 0 0 0 3 22Z"></path>
        <path d="M21 5.5A3.5 3.5 0 0 0 17.5 2H13v17h4.5A3.5 3.5 0 0 1 21 22Z"></path>
    `,

    rotateCcw: `
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>
        <path d="M3 3v5h5"></path>
    `,

};


/**
 * Retorna um SVG inline.
 *
 * @param {string} name Nome registrado em ICON_PATHS.
 * @param {string} className Classes aplicadas ao SVG.
 * @param {object} options Configurações de acessibilidade.
 * @returns {string}
 */
export function icon(
    name,
    className = "h-5 w-5",
    options = {}
) {

    const paths =
        ICON_PATHS[name];

    if (!paths) {

        console.warn(
            `Ícone SVG não encontrado: ${name}`
        );

        return "";

    }

    const label =
        String(
            options.label || ""
        ).trim();

    const decorative =
        options.decorative !== false &&
        !label;

    const accessibilityAttributes =
        decorative
            ? `
                aria-hidden="true"
                focusable="false"
            `
            : `
                role="img"
                aria-label="${escapeAttribute(label)}"
            `;

    return `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="${escapeAttribute(className)}"
            ${accessibilityAttributes}
        >
            ${paths}
        </svg>
    `;

}


/**
 * Evita quebra de atributos HTML em valores dinâmicos.
 */
function escapeAttribute(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

}


/**
 * Permite verificar previamente se um ícone existe.
 */
export function hasIcon(name) {

    return Object.prototype.hasOwnProperty.call(
        ICON_PATHS,
        name
    );

}