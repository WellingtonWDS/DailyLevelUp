/**
 * ============================================================
 * Daily Level Up · conector MCP
 * Servidor HTTP (Streamable HTTP, sem sessão)
 * ============================================================
 *
 * POST /mcp com "Authorization: Bearer dlu_..." (a chave gerada no Perfil › Conta).
 * GET /health para o monitor do servidor. Variáveis em mcp/README.md.
 */

import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createDlu } from "./dlu.mjs";
import { TOOLS, runTool } from "./tools.mjs";
import { startPushWorker } from "./push.mjs";

const MAX_BODY = 256 * 1024;

const INSTRUCTIONS =
    "Daily Level Up é o app de hábitos e tarefas da pessoa, com XP, nível, sequência de dias e um personagem. " +
    "Use resumo_do_dia para saber o que vence hoje. Prazos são no horário de Brasília. " +
    "Confirme com a pessoa antes de concluir_tarefa: não dá para desfazer.";

function mcpFor(api) {
    const server = new McpServer({ name: "daily-level-up", version: "1.0.0" }, { instructions: INSTRUCTIONS });
    for (const tool of TOOLS) server.registerTool(tool.name, tool.config, (args) => runTool(tool, api, args));
    return server;
}

const sendJson = (res, status, body, headers = {}) => {
    res.writeHead(status, { "Content-Type": "application/json", ...headers });
    res.end(JSON.stringify(body));
};

async function readBody(req) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY) throw Object.assign(new Error("Corpo grande demais."), { status: 413 });
        chunks.push(chunk);
    }
    return chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined;
}

export function createApp(dlu) {

    return createServer(async (req, res) => {

        const path = new URL(req.url, "http://localhost").pathname;

        if (path === "/health") return sendJson(res, 200, { ok: true });
        if (path !== "/mcp") return sendJson(res, 404, { error: "Não encontrado." });

        // Sem sessão: GET (fluxo de eventos) e DELETE não se aplicam.
        if (req.method !== "POST") return sendJson(res, 405, { error: "Use POST." }, { Allow: "POST" });

        const key = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "").trim();

        let userId;
        try {
            userId = await dlu.resolveKey(key);
        } catch (error) {
            console.error("Falha ao validar a chave:", error.message);
            return sendJson(res, 502, { error: "Não foi possível falar com o Daily Level Up agora." });
        }
        if (!userId) {
            return sendJson(res, 401, { error: "Chave inválida ou revogada. Gere uma no Perfil › Conta do Daily Level Up." },
                { "WWW-Authenticate": 'Bearer realm="daily-level-up"' });
        }

        let body;
        try {
            body = await readBody(req);
        } catch (error) {
            return sendJson(res, error.status ?? 400, { error: error.status ? error.message : "JSON inválido." });
        }

        const server = mcpFor(dlu.forUser(userId));
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
        res.on("close", () => {
            transport.close();
            server.close();
        });

        try {
            await server.connect(transport);
            await transport.handleRequest(req, res, body);
        } catch (error) {
            console.error("Erro no MCP:", error);
            if (!res.headersSent) sendJson(res, 500, { error: "Erro interno." });
        }

    });

}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const port = Number(process.env.PORT ?? 3333);
    const dlu = createDlu({ apiUrl: process.env.DLU_API_URL, jwtSecret: process.env.DLU_JWT_SECRET });
    createApp(dlu).listen(port, () => console.log(`Conector MCP do Daily Level Up na porta ${port}, caminho /mcp`));
    startPushWorker(dlu);
}
