/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./*.html",
        "./assets/js/**/*.js"
    ],
    theme: {
        extend: {
            colors: {
                // Paleta do tema de jogo: noite roxa, painéis com borda.
                game: {
                    bg: "#0c0a18",
                    deep: "#110e21",
                    panel: "#17132b",
                    raise: "#211b3b",
                    high: "#2c2550",
                    edge: "#2b2449",
                    edge2: "#3d3468",
                    gold: "#facc15"
                }
            },
            fontFamily: {
                pixel: ["\"Pixelify Sans\"", "system-ui", "sans-serif"]
            }
        }
    },
    plugins: []
};
