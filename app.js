
// =============================================
// GEOPWA - GEOLOCALIZACIÓN
// PRÁCTICA SEMANA 13
// =============================================


// =============================================
// 1. VARIABLES PRINCIPALES
// =============================================

let mapa = null;
let marcador = null;
let circuloPrecision = null;
let marcadorDestino = null;

let ubicacionActual = null;
let destino = null;

let seguimientoId = null;

let vibracionActivada = false;
let llegadaNotificada = false;


// =============================================
// 2. ELEMENTOS DEL HTML
// =============================================

const estado = document.getElementById("estado");

const btnUbicar = document.getElementById("btn-ubicar");

const btnSeguimiento =
    document.getElementById("btn-seguimiento");

const btnDetener =
    document.getElementById("btn-detener");

const btnVibrar =
    document.getElementById("btn-vibrar");


// =============================================
// 3. CONFIGURACIÓN DE GEOLOCALIZACIÓN
// =============================================

const opcionesGPS = {

    enableHighAccuracy: true,

    timeout: 20000,

    maximumAge: 0

};


// Distancia para considerar que se llegó al destino
const DISTANCIA_LLEGADA = 30;


// =============================================
// 4. MARCADORES PERSONALIZADOS EN LILA
// =============================================

function crearIconoLila(esDestino = false) {

    const color = esDestino
        ? "#C4B5FD"
        : "#7C3AED";

    const borde = esDestino
        ? "#7C3AED"
        : "#FFFFFF";

    const centro = esDestino

        ? `
            <path
                d="M14 25 V10 M14 10 H25
                   L22 15 L25 20 H14"
                fill="#7C3AED"
                stroke="#7C3AED"
                stroke-width="2"
            />
          `

        : `
            <circle
                cx="18"
                cy="17"
                r="6"
                fill="#FFFFFF"
            />
          `;

    return L.divIcon({

        className: "marcador-lila",

        html: `
            <svg
                width="36"
                height="48"
                viewBox="0 0 36 48"
                xmlns="http://www.w3.org/2000/svg"
            >

                <path
                    d="M18 46
                       C12 37 2 26 2 17
                       A16 16 0 0 1 34 17
                       C34 26 24 37 18 46Z"
                    fill="${color}"
                    stroke="${borde}"
                    stroke-width="2"
                />

                ${centro}

            </svg>
        `,

        iconSize: [36, 48],

        iconAnchor: [18, 48],

        popupAnchor: [0, -45]

    });

}


// =============================================
// 5. INICIALIZAR EL MAPA
// =============================================

function inicializarMapa() {

    // Verificar que Leaflet esté disponible

    if (typeof L === "undefined") {

        document.getElementById("mapa").textContent =
            "Mapa no disponible. Verifica tu conexión.";

        return;

    }


    // Crear el mapa centrado inicialmente en México

    mapa = L.map("mapa").setView(

        [23.6345, -102.5528],

        5

    );


    // Agregar mapa de OpenStreetMap

    const capaMapa = L.tileLayer(

        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

        {

            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',

            maxZoom: 19

        }

    ).addTo(mapa);


    // Manejar errores al cargar el mapa

    capaMapa.on("tileerror", function () {

        console.warn(
            "No se pudo cargar una parte del mapa."
        );

    });


    // Seleccionar destino haciendo clic en el mapa

    mapa.on("click", function (evento) {

        destino = evento.latlng;

        llegadaNotificada = false;


        // Actualizar marcador si ya existe

        if (marcadorDestino) {

            marcadorDestino.setLatLng(destino);

        } else {

            marcadorDestino = L.marker(destino, {

                icon: crearIconoLila(true)

            })

            .addTo(mapa)

            .bindPopup("🏁 Destino seleccionado");

        }


        marcadorDestino.openPopup();


        // Mostrar coordenadas del destino

        document.getElementById("destino").textContent =

            `Destino: ${destino.lat.toFixed(6)}, ` +

            `${destino.lng.toFixed(6)}`;


        // Habilitar botón de vibración

        btnVibrar.disabled = false;


        estado.textContent =
            "Destino seleccionado correctamente.";


        verificarDestino();

    });

}


// =============================================
// 6. VALIDAR SOPORTE DE GEOLOCALIZACIÓN
// =============================================

function validarGPS() {

    // Verificar contexto seguro

    if (!window.isSecureContext) {

        estado.textContent =
            "Debes utilizar localhost o HTTPS.";

        return false;

    }


    // Verificar compatibilidad del navegador

    if (!("geolocation" in navigator)) {

        estado.textContent =
            "Tu navegador no admite geolocalización.";

        return false;

    }

    return true;

}


// =============================================
// 7. OBTENER UBICACIÓN ACTUAL
// =============================================

function obtenerUbicacion() {

    if (!validarGPS()) return;


    estado.textContent =
        "Obteniendo tu ubicación...";


    navigator.geolocation.getCurrentPosition(

        actualizarUbicacion,

        manejarError,

        opcionesGPS

    );

}


// =============================================
// 8. ACTUALIZAR UBICACIÓN Y MARCADOR
// =============================================

function actualizarUbicacion(posicion) {

    // Extraer información de la posición

    const {

        latitude,

        longitude,

        accuracy

    } = posicion.coords;


    // Guardar ubicación actual

    ubicacionActual = {

        lat: latitude,

        lng: longitude

    };


    // Mostrar coordenadas en la interfaz

    document.getElementById("latitud").textContent =

        latitude.toFixed(6);


    document.getElementById("longitud").textContent =

        longitude.toFixed(6);


    document.getElementById("precision").textContent =

        `${accuracy.toFixed(1)} m`;


    // Actualizar mapa

    if (mapa) {

        const coordenadas = [

            latitude,

            longitude

        ];


        // Centrar mapa en la ubicación actual

        mapa.setView(coordenadas, 16);


        // Actualizar o crear marcador

        if (marcador) {

            marcador.setLatLng(coordenadas);

        } else {

            marcador = L.marker(coordenadas, {

                icon: crearIconoLila()

            })

            .addTo(mapa)

            .bindPopup("📍 Mi ubicación actual");


            marcador.openPopup();

        }


        // Actualizar círculo de precisión

        if (circuloPrecision) {

            circuloPrecision

                .setLatLng(coordenadas)

                .setRadius(accuracy);

        } else {

            circuloPrecision = L.circle(

                coordenadas,

                {

                    radius: accuracy,

                    color: "#7C3AED",

                    fillColor: "#C4B5FD",

                    fillOpacity: 0.25,

                    weight: 2

                }

            ).addTo(mapa);

        }

    }


    // Mostrar estado del seguimiento

    estado.textContent = seguimientoId !== null

        ? "🧭 Seguimiento de ubicación activo"

        : "Ubicación obtenida correctamente.";


    // Calcular distancia al destino

    verificarDestino();

}


// =============================================
// 9. MANEJO DE ERRORES Y PERMISOS
// =============================================

function manejarError(error) {

    switch (error.code) {

        case 1:

            detenerSeguimiento();

            estado.textContent =

                "Permiso de ubicación denegado. " +

                "Actívalo desde la configuración " +

                "del navegador.";

            break;


        case 2:

            estado.textContent =

                "La ubicación no está disponible. " +

                "Verifica que el GPS esté activado.";

            break;


        case 3:

            estado.textContent =

                "Tiempo de espera agotado. " +

                "Intenta nuevamente.";

            break;


        default:

            estado.textContent =

                "Ocurrió un error desconocido " +

                "al obtener la ubicación.";

    }


    console.error(

        "Error de geolocalización:",

        error.message

    );

}


// =============================================
// 10. INICIAR SEGUIMIENTO CONTINUO
// =============================================

function iniciarSeguimiento() {

    if (!validarGPS()) return;


    // Evitar seguimiento duplicado

    if (seguimientoId !== null) return;


    estado.textContent =
        "Iniciando seguimiento de ubicación...";


    // Escuchar cambios de ubicación

    seguimientoId = navigator.geolocation.watchPosition(

        actualizarUbicacion,

        manejarError,

        opcionesGPS

    );


    // Actualizar botones

    btnSeguimiento.disabled = true;

    btnDetener.disabled = false;

}


// =============================================
// 11. DETENER SEGUIMIENTO
// =============================================

function detenerSeguimiento() {

    if (seguimientoId !== null) {

        navigator.geolocation.clearWatch(

            seguimientoId

        );

        seguimientoId = null;

    }


    btnSeguimiento.disabled = false;

    btnDetener.disabled = true;


    estado.textContent =
        "Seguimiento de ubicación detenido.";

}


// =============================================
// 12. CALCULAR DISTANCIA AL DESTINO
// =============================================

function verificarDestino() {

    // Validar que existan los datos necesarios

    if (!ubicacionActual || !destino || !mapa) {

        return;

    }


    // Calcular distancia en metros

    const distancia = mapa.distance(

        ubicacionActual,

        destino

    );


    // Mostrar distancia en kilómetros o metros

    if (distancia >= 1000) {

        document.getElementById("distancia").textContent =

            `Distancia: ${(distancia / 1000).toFixed(2)} km`;

    } else {

        document.getElementById("distancia").textContent =

            `Distancia: ${distancia.toFixed(1)} metros`;

    }


    // Verificar llegada al destino

    if (distancia <= DISTANCIA_LLEGADA) {

        estado.textContent =
            "🎉 ¡Llegaste a tu destino!";


        // Vibrar solamente una vez por llegada

        if (vibracionActivada && !llegadaNotificada) {

            llegadaNotificada = true;


            if ("vibrate" in navigator) {

                navigator.vibrate([

                    300,

                    150,

                    300

                ]);

            }

        }

    } else {

        // Permitir otra notificación si vuelve a acercarse

        llegadaNotificada = false;

    }

}


// =============================================
// 13. ACTIVAR O DESACTIVAR VIBRACIÓN
// =============================================

function activarVibracion() {

    // Verificar compatibilidad

    if (!("vibrate" in navigator)) {

        estado.textContent =

            "Este dispositivo no admite la API de vibración.";

        return;

    }


    vibracionActivada = !vibracionActivada;


    if (vibracionActivada) {

        btnVibrar.textContent =
            "📳 Desactivar vibración";


        llegadaNotificada = false;


        estado.textContent =

            "Vibración activada al llegar al destino.";


        verificarDestino();

    } else {

        navigator.vibrate(0);


        btnVibrar.textContent =
            "📳 Vibrar al llegar";


        estado.textContent =
            "Vibración desactivada.";

    }

}


// =============================================
// 14. EVENTOS DE LOS BOTONES
// =============================================

btnUbicar.addEventListener(

    "click",

    obtenerUbicacion

);


btnSeguimiento.addEventListener(

    "click",

    iniciarSeguimiento

);


btnDetener.addEventListener(

    "click",

    detenerSeguimiento

);


btnVibrar.addEventListener(

    "click",

    activarVibracion

);


// =============================================
// 15. DETECTAR CONEXIÓN A INTERNET
// =============================================

window.addEventListener("online", function () {

    estado.textContent =
        "Conexión a internet disponible.";

    console.log("Conexión restablecida.");

});


window.addEventListener("offline", function () {

    estado.textContent =

        "Modo sin conexión. El mapa podría " +

        "no estar disponible.";

    console.log("Sin conexión a internet.");

});


// =============================================
// 16. REGISTRAR SERVICE WORKER
// =============================================

if ("serviceWorker" in navigator) {

    window.addEventListener("load", function () {

        navigator.serviceWorker

            .register("./sw.js")

            .then(function (registro) {

                console.log(

                    "Service Worker registrado correctamente:",

                    registro.scope

                );

            })

            .catch(function (error) {

                console.error(

                    "Error al registrar el Service Worker:",

                    error

                );

            });

    });

}


// =============================================
// 17. INICIAR APLICACIÓN AUTOMÁTICAMENTE
// =============================================

document.addEventListener("DOMContentLoaded", () => {

    inicializarMapa();

    iniciarSeguimiento();

});