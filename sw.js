
const CACHE_NAME = "geopwa-v4";

const ASSETS = [
    "./",
    "./index.html",
    "./styles.css",
    "./app.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

// =============================================
// 1. INSTALACIÓN DEL SERVICE WORKER
// =============================================

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())

    );

});

// =============================================
// 2. ACTIVACIÓN Y ELIMINACIÓN DE CACHÉ ANTERIOR
// =============================================

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()
            .then(keys => Promise.all(

                keys
                    .filter(key =>
                        key.startsWith("geopwa-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))

            ))
            .then(() => self.clients.claim())

    );

});

// =============================================
// 3. FUNCIONAMIENTO SIN CONEXIÓN
// =============================================

self.addEventListener("fetch", event => {

    if (event.request.method !== "GET") return;

    // No almacenar automáticamente teselas del mapa.

    if (
        event.request.url.includes(
            "tile.openstreetmap.org"
        )
    ) return;

    const url = new URL(event.request.url);

    const esLocal =
        url.origin === self.location.origin;

    const esLeaflet =
        url.origin === "https://unpkg.com" &&
        url.pathname.startsWith("/leaflet@1.9.4/");

    if (!esLocal && !esLeaflet) return;

    event.respondWith(

        caches.open(CACHE_NAME).then(async cache => {

            try {

                // Intentar obtener la versión actualizada
                // del archivo desde el servidor.

                const response = await fetch(event.request);

                if (response.ok ||
                    response.type === "opaque") {

                    await cache.put(
                        event.request,
                        response.clone()
                    ).catch(() => {});

                }

                return response;

            } catch (error) {

                // Si no hay internet, recuperar
                // el archivo almacenado en caché.

                const cachedResponse =
                    await cache.match(event.request);

                if (cachedResponse) {

                    return cachedResponse;

                }

                // Recuperar la página principal.

                if (event.request.mode === "navigate") {

                    const pagina =
                        await cache.match("./index.html");

                    return pagina || Response.error();

                }

                return Response.error();

            }

        })

    );

});
