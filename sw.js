
const CACHE_NAME = "geopwa-v1";

const ASSETS = [
    "./",
    "./index.html",
    "./styles.css",
    "./app.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

// INSTALACIÓN

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())

    );

});

// ACTIVACIÓN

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

// FUNCIONAMIENTO SIN CONEXIÓN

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

        caches.match(event.request)
            .then(cachedResponse => {

                if (cachedResponse) {
                    return cachedResponse;
                }

                return fetch(event.request)
                    .then(response => {

                        if (
                            response.ok ||
                            response.type === "opaque"
                        ) {

                            const copia = response.clone();

                            return caches.open(CACHE_NAME)
                                .then(cache =>
                                    cache.put(
                                        event.request,
                                        copia
                                    )
                                )
                                .catch(() => {})
                                .then(() => response);

                        }

                        return response;

                    })
                    .catch(() => {

                        if (
                            event.request.mode === "navigate"
                        ) {

                            return caches.match("./index.html");

                        }

                        return Response.error();

                    });

            })

    );

});
