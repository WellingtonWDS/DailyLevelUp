// Gera, no dashboard.html, a lista <link rel="modulepreload"> dos módulos da abertura: o núcleo
// (app.js e o que ele importa direto) e a tela Hoje, que é a inicial. Sem ela o navegador só
// descobre o próximo arquivo depois de baixar o anterior (10 níveis de importação).
// Rode `npm run preload` depois de mudar imports; o CI confere se a lista está em dia.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ENTRIES = ["assets/js/app.js", "assets/js/pages/today.js"];
const HTML = path.join(ROOT, "dashboard.html");

// Só imports estáticos: o que vem por import() é baixado depois, sob demanda.
const deps = (file) => [...fs.readFileSync(file, "utf8")
    .matchAll(/^\s*(?:import|export)\s[^;]*?from\s*["'](\.[^"']+)["']|^\s*import\s*["'](\.[^"']+)["']/gm)]
    .map((m) => path.resolve(path.dirname(file), m[1] ?? m[2]));

const seen = new Set();
const walk = (file) => { if (!seen.has(file)) { seen.add(file); deps(file).forEach(walk); } };
ENTRIES.forEach((e) => walk(path.join(ROOT, e)));

// Por tela: os módulos que a página aberta direto pelo endereço (#tasks, #profile...) usa além
// dos de cima. Um script curto no <head> pré-carrega só os da tela pedida.
const app = fs.readFileSync(path.join(ROOT, "assets/js/app.js"), "utf8");
const routes = {};
for (const [, name, file] of app.matchAll(/^\s+(\w+): \{[\s\S]*?load: \(\) => import\("\.\/([^"]+)"\)/gm)) {
    const page = new Set();
    const walkPage = (f) => { if (!page.has(f) && !seen.has(f)) { page.add(f); deps(f).forEach(walkPage); } };
    walkPage(path.join(ROOT, "assets/js", file));
    if (page.size) routes[name] = [...page].map((f) => "./" + path.relative(ROOT, f).split(path.sep).join("/")).sort();
}
const routeScript = `  <script>
    (function () {
      var pages = ${JSON.stringify(routes)};
      var route = location.hash.replace("#", "").trim() || "today";
      (pages[route] || []).forEach(function (href) {
        var link = document.createElement("link");
        link.rel = "modulepreload";
        link.href = href;
        document.head.appendChild(link);
      });
    })();
  </script>`;

const links = [...seen].map((f) => "./" + path.relative(ROOT, f).split(path.sep).join("/")).sort()
    .map((href) => `  <link rel="modulepreload" href="${href}">`).join("\n");

const START = "  <!-- preload:start (gerado por scripts/preload.mjs) -->", END = "  <!-- preload:end -->";
const html = fs.readFileSync(HTML, "utf8");
const block = `${START}\n${links}\n${routeScript}\n${END}`;
const next = html.includes(START)
    ? html.replace(new RegExp(`${START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${END}`), block)
    : html.replace('  <link rel="stylesheet" href="./assets/css/tailwind.css">', (m) => `${m}\n${block}`);
fs.writeFileSync(HTML, next);
console.log(`${seen.size} módulos pré-carregados; por tela: ${Object.entries(routes).map(([r, l]) => `${r} ${l.length}`).join(", ")}`);
