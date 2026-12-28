/**
 * ============================================================
 * Daily Level Up · conector MCP
 * Envio das notificações (lembrete da meta e aviso noturno), migração 009
 * ============================================================
 *
 * A cada 5 minutos pergunta ao banco o que mandar (api.push_due, que só responde a um JWT de
 * "purpose": "push") e entrega pelo Web Push. Aparelhos que não existem mais (404/410) são
 * apagados. Só liga se VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY estiverem definidas.
 */

import webpush from "web-push";

const INTERVAL_MS = 5 * 60 * 1000;

/** Uma rodada: devolve quantas foram entregues e quantos aparelhos sumiram. */
export async function sendDuePushes(service, sender) {
    const rows = await service.rpc("push_due");
    const ok = [];
    const gone = [];

    for (const row of Array.isArray(rows) ? rows : []) {
        try {
            await sender({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
                JSON.stringify({ title: row.title, body: row.body, url: row.url, tag: row.tag }),
                { TTL: 60 * 60, urgency: "normal" });
            ok.push(row.endpoint);
        } catch (error) {
            if (error.statusCode === 404 || error.statusCode === 410) gone.push(row.endpoint);
            else console.error("Falha ao enviar notificação:", error.statusCode ?? "", error.message);
        }
    }

    if (ok.length || gone.length) await service.rpc("push_result", { p_ok: ok, p_gone: gone });
    return { sent: ok.length, gone: gone.length };
}

export function startPushWorker(dlu, env = process.env) {
    const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = env;
    if (!publicKey || !privateKey) {
        console.log("Notificações desligadas: defina VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY para ligar.");
        return null;
    }
    webpush.setVapidDetails(env.VAPID_SUBJECT || "https://daily-level-up.vercel.app", publicKey, privateKey);
    const service = dlu.asService("push");
    const run = () => sendDuePushes(service, (sub, payload, options) => webpush.sendNotification(sub, payload, options))
        .then((r) => { if (r.sent || r.gone) console.log(`Notificações: ${r.sent} enviadas, ${r.gone} aparelhos removidos.`); })
        .catch((error) => console.error("Falha na rodada de notificações:", error.message));
    run();
    console.log("Notificações ligadas: verificando a cada 5 minutos.");
    return setInterval(run, INTERVAL_MS);
}
