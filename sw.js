/**
 * Daily Level Up · service worker
 *
 * Rede primeiro para os arquivos do próprio site (uma versão nova entra na hora) e o cache
 * como reserva sem internet. A API fica de fora: é outro domínio e nunca é guardada.
 * Também mostra as notificações de lembrete enviadas pelo servidor.
 */

const CACHE = "dlu-v1";
const SHELL = ["./dashboard.html", "./index.html", "./assets/css/tailwind.css", "./manifest.webmanifest", "./assets/icons/icon-192.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    event.waitUntil(caches.keys()
        .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
    event.respondWith(fetch(request)
        .then((response) => {
            if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
        })
        .catch(async () => (await caches.match(request, { ignoreSearch: true }))
            ?? (request.mode === "navigate" ? caches.match("./dashboard.html") : Response.error())));
});

self.addEventListener("push", (event) => {
    let data = {};
    try { data = event.data?.json() ?? {}; } catch { data = { body: event.data?.text() }; }
    event.waitUntil(self.registration.showNotification(data.title || "Daily Level Up", {
        body: data.body || "",
        icon: "assets/icons/icon-192.png",
        badge: "assets/icons/icon-192.png",
        tag: data.tag || "dlu",
        data: { url: data.url || "./dashboard.html#today" }
    }));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = new URL(event.notification.data?.url || "./dashboard.html#today", self.location.href).href;
    event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
        const open = wins.find((w) => w.url.startsWith(self.location.origin));
        return open ? open.navigate(url).then((w) => w?.focus()) : self.clients.openWindow(url);
    }));
});
