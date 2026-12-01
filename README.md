# GeoPWA — Acceso al dispositivo en PWA

> Práctica guiada · Semana 13 | Geolocalización, mapas interactivos y acceso al hardware

## 1. Objetivo

Desarrollar una aplicación web progresiva (PWA) que obtenga las coordenadas del dispositivo mediante la Geolocation API, represente la ubicación en un mapa interactivo con Leaflet.js y permita instalar la aplicación y cargar su interfaz sin conexión. Como reto adicional, implementar el seguimiento continuo y la vibración al llegar a un destino.

## 2. ¿Qué solicita la práctica?

Según la guía de la semana 13 (páginas 8–19):

- Crear una mini PWA utilizando HTML, CSS y JavaScript.
- Obtener latitud y longitud mediante `navigator.geolocation`.
- Mostrar la posición con Leaflet.js y actualizar el marcador.
- Gestionar permisos, precisión y errores de ubicación.
- Configurar el manifiesto y el Service Worker para instalación y caché básica.
- Simular coordenadas mediante Chrome DevTools.
- Reto de ampliación: usar `watchPosition()` y añadir vibración al llegar al destino.
- Entregar el miniproyecto en tiempo y forma, con funcionamiento real y buenas prácticas de programación.

La interfaz lila, la visualización de precisión, la selección de destino, el botón para detener el seguimiento y el icono adicional de 512 píxeles son mejoras de nuestra implementación.

## 3. Tecnologías utilizadas

| Tecnología | Función |
|---|---|
| HTML5 | Estructura de la interfaz. |
| CSS3 | Diseño adaptable en tonos lila. |
| JavaScript | Eventos, geolocalización y lógica de seguimiento. |
| Geolocation API | Obtención de coordenadas y precisión. |
| Leaflet.js 1.9.4 | Mapa interactivo, marcadores y cálculo de distancia. |
| OpenStreetMap | Proveedor de teselas del mapa. |
| Web App Manifest | Identidad e instalación de la PWA. |
| Service Worker y Cache API | Almacenamiento de recursos y carga offline. |
| Vibration API | Aviso háptico en dispositivos compatibles. |
| Live Server | Servidor estático local para desarrollo. |

## 4. Estructura del proyecto

```text
pwa-geolocalizacion/
├── index.html
├── styles.css
├── app.js
├── sw.js
├── manifest.json
├── icon-192.png
├── icon-512.png
└── README.md
```

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Contiene el mapa, coordenadas, botones, mensajes y referencias a Leaflet y al manifiesto. |
| `styles.css` | Define colores, tarjetas, botones, diseño responsive y altura del mapa. |
| `app.js` | Gestiona ubicación, permisos, marcadores, seguimiento, destino y vibración. |
| `sw.js` | Registra eventos de instalación, activación y recuperación de recursos en caché. |
| `manifest.json` | Define nombre, iconos, colores, URL inicial y modo de instalación. |
| `icon-192.png` | Icono PNG de 192 × 192 píxeles. |
| `icon-512.png` | Icono PNG de 512 × 512 píxeles. |
| `README.md` | Documentación del proyecto y pruebas. |

## 5. Arquitectura y funcionamiento

```mermaid
flowchart TD
 A[Usuario presiona Obtener ubicación] --> B[JavaScript valida soporte y contexto seguro]
 B --> C[Geolocation API solicita permiso]
 C --> D{Permiso y posición disponibles}
 D -->|Sí| E[Latitud longitud y precisión]
 D -->|No| F[Mensaje de error]
 E --> G[Leaflet actualiza mapa y marcador]
 E --> H[Mostrar coordenadas en HTML]
 G --> I[Calcular distancia si existe destino]
 I --> J{Distancia menor o igual a 30 m y vibración activa}
 J -->|Sí| K[Aviso de llegada y vibración compatible]
 J -->|No| L[Continuar seguimiento si está activo]
```

### ¿Utiliza una base de datos o backend?

No. GeoPWA es una aplicación frontend que se ejecuta en el navegador. No requiere SQLite, Firebase, MySQL ni un servidor backend propio. Live Server entrega archivos estáticos durante el desarrollo; un alojamiento HTTPS cumple esa función en producción. La Cache API almacena recursos de la aplicación en el navegador, no registros de ubicación. Las coordenadas y el destino se conservan temporalmente en variables JavaScript y no se guardan como historial permanente. OpenStreetMap es un servicio externo de mapas, no una base de datos propia del proyecto.

## 6. Partes importantes del código y cómo explicarlas

Los siguientes fragmentos corresponden a la implementación propuesta en la guía de desarrollo. Son extractos explicativos, no reemplazan los archivos completos.

### 6.1. HTML: contenedor del mapa y botones

```html
<div id="mapa"></div>
<button id="btn-ubicar">Obtener ubicación</button>
<button id="btn-seguimiento">Iniciar seguimiento</button>
<button id="btn-detener" disabled>Detener seguimiento</button>
<link rel="manifest" href="manifest.json">
```

**Explicación:** los identificadores permiten que JavaScript encuentre los elementos del DOM. Leaflet utiliza el contenedor `mapa` y el manifiesto proporciona metadatos de instalación. La etiqueta `link` debe ir en el `head` del HTML completo.

### 6.2. CSS: diseño y visualización del mapa

```css
:root {
    --fondo: #f5efff;
    --primario: #7c3aed;
    --secundario: #c4b5fd;
}
#mapa {
    width: 100%;
    height: 350px;
    border-radius: 12px;
}
```

**Explicación:** las variables CSS permiten mantener una identidad lila uniforme. El mapa necesita una altura explícita para visualizarse. Los colores mostrados son una propuesta compatible con los iconos; utiliza los valores de tu CSS definitivo si son distintos.

### 6.3. Validación de la Geolocation API

```javascript
if (!window.isSecureContext) {
    estado.textContent = "Debes utilizar localhost o HTTPS.";
    return false;
}
if (!("geolocation" in navigator)) {
    estado.textContent = "Tu navegador no admite geolocalización.";
    return false;
}
```

**Explicación:** comprueba que el navegador admita la API y que la página se ejecute en un contexto seguro. La API solicita permiso antes de compartir la ubicación.

### 6.4. Obtener la ubicación una sola vez

```javascript
const opcionesGPS = {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 0
};

navigator.geolocation.getCurrentPosition(
    actualizarUbicacion,
    manejarError,
    opcionesGPS
);
```

**Explicación:** `getCurrentPosition()` solicita una posición. Recibe una función de éxito, una de error y opciones. `enableHighAccuracy` solicita mayor precisión cuando esté disponible, `timeout` limita la espera a 20 segundos y `maximumAge: 0` solicita una posición nueva. El navegador puede combinar GPS, Wi-Fi y otras fuentes; no garantiza precisión GPS exacta.

### 6.5. Extraer coordenadas y actualizar el DOM

```javascript
const { latitude, longitude, accuracy } = posicion.coords;
document.getElementById("latitud").textContent = latitude.toFixed(6);
document.getElementById("longitud").textContent = longitude.toFixed(6);
document.getElementById("precision").textContent = `${accuracy.toFixed(1)} m`;
```

**Explicación:** `latitude` y `longitude` representan coordenadas geográficas; `accuracy` expresa la precisión horizontal estimada en metros. `textContent` actualiza la interfaz y `toFixed()` controla los decimales mostrados.

### 6.6. Inicializar Leaflet y mostrar el marcador

```javascript
mapa = L.map("mapa").setView([23.6, -102.5], 5);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19
}).addTo(mapa);
```

```javascript
const coordenadas = [latitude, longitude];
mapa.setView(coordenadas, 16);
if (marcador) {
    marcador.setLatLng(coordenadas);
} else {
    marcador = L.marker(coordenadas).addTo(mapa)
        .bindPopup("Ubicación actual");
}
```

**Explicación:** `L.map()` crea el mapa, `L.tileLayer()` incorpora imágenes cartográficas y `L.marker()` crea un marcador. `setLatLng()` actualiza el marcador existente para evitar duplicados. `setView()` centra el mapa y establece el zoom.

### 6.7. Manejo de errores

| Código | Nombre | Significado |
|---|---|---|
| 1 | `PERMISSION_DENIED` | Permiso rechazado o acceso bloqueado. |
| 2 | `POSITION_UNAVAILABLE` | No se pudo determinar la posición. |
| 3 | `TIMEOUT` | Se agotó el tiempo de espera. |

La función `manejarError(error)` identifica `error.code` y muestra un mensaje adecuado. Si se rechaza el permiso, la implementación también detiene el seguimiento activo.

### 6.8. Seguimiento continuo: reto de ampliación

```javascript
seguimientoId = navigator.geolocation.watchPosition(
    actualizarUbicacion,
    manejarError,
    opcionesGPS
);
```

```javascript
if (seguimientoId !== null) {
    navigator.geolocation.clearWatch(seguimientoId);
    seguimientoId = null;
}
```

**Explicación:** `watchPosition()` recibe actualizaciones cuando el navegador detecta cambios de posición. `clearWatch()` cancela el seguimiento utilizando su identificador. Esto evita mantenerlo activo innecesariamente y ayuda a reducir el consumo de batería. No garantiza rastreo cuando la aplicación está cerrada o suspendida.

### 6.9. Selección de destino y cálculo de distancia

```javascript
mapa.on("click", function (evento) {
    destino = evento.latlng;
    llegadaNotificada = false;
    // Actualizar marcador de destino y distancia.
});
```

```javascript
const distancia = mapa.distance(ubicacionActual, destino);
```

**Explicación:** el evento `click` permite seleccionar un destino. `mapa.distance()` calcula la distancia geográfica aproximada en metros entre dos puntos. No representa una ruta por calles ni el tiempo de viaje.

### 6.10. Vibración al llegar al destino

```javascript
if (distancia <= 30 && vibracionActivada && !llegadaNotificada) {
    llegadaNotificada = true;
    estado.textContent = "¡Llegaste a tu destino!";
    navigator.vibrate([300, 150, 300]);
}
```

**Explicación:** se ha elegido un umbral de 30 metros (decisión del desarrollo, no exigencia del PDF). El patrón vibra durante 300 ms, descansa 150 ms y vuelve a vibrar 300 ms. `llegadaNotificada` evita repetir el aviso. Antes de activar la función debe comprobarse `"vibrate" in navigator`. La disponibilidad depende del navegador y dispositivo; probar preferentemente en Android.

### 6.11. Manifiesto de instalación

```json
{
  "name": "GeoPWA UTXJ",
  "short_name": "GeoPWA",
  "start_url": "./index.html",
  "scope": "./",
  "display": "standalone",
  "theme_color": "#7c3aed",
  "background_color": "#f5efff",
  "icons": [
    { "src": "./icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "./icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

**Explicación:** define cómo se presenta la PWA al instalarla. `standalone` permite abrirla en una ventana independiente. Los iconos deben existir con el nombre y las dimensiones declaradas. Se muestran colores lila de ejemplo.

### 6.12. Registro del Service Worker

```javascript
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .catch(error => console.error(error));
    });
}
```

**Explicación:** registra el archivo `sw.js` para que el navegador gestione recursos de la aplicación de forma independiente de la página.

### 6.13. Caché y funcionamiento offline

```javascript
const CACHE_NAME = "geopwa-v1";
const ASSETS = [
    "./", "./index.html", "./styles.css", "./app.js",
    "./manifest.json", "./icon-192.png", "./icon-512.png"
];
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});
```

**Explicación:** `install` almacena recursos; `activate` elimina versiones antiguas de la caché del proyecto y toma control de las páginas; `fetch` intercepta las solicitudes admitidas y busca una respuesta en caché antes de consultar la red. La implementación propuesta no precarga las teselas de OpenStreetMap. Leaflet se almacena cuando el Service Worker controla la página y se solicitan sus recursos; por ello conviene recargar en línea antes de la prueba offline. La interfaz puede funcionar sin internet, pero no se garantiza la disponibilidad de mapas ni una posición nueva.

## 7. Paso 8: preparar los iconos

Colocar `icon-192.png` (192 × 192) e `icon-512.png` (512 × 512) en la raíz del proyecto. Ambos deben ser PNG, con el diseño lila seleccionado. Comprueba sus dimensiones reales en las propiedades de los archivos. Si falta cualquiera de los recursos de `ASSETS`, `cache.addAll()` puede fallar y evitar la instalación del Service Worker.

## 8. Paso 9: ejecutar con Live Server

1. Abrir la carpeta del proyecto en Visual Studio Code.
2. Instalar la extensión Live Server si todavía no está instalada.
3. Abrir `index.html` y hacer clic derecho → **Open with Live Server**.
4. Abrir la dirección indicada, normalmente `http://127.0.0.1:5500/index.html` o `http://localhost:5500/index.html`.

Utilizar siempre el mismo origen durante las pruebas, porque los permisos y cachés dependen del origen.

## 9. Paso 10: probar permisos de ubicación

1. Presionar **Obtener ubicación**.
2. Seleccionar **Permitir** en el navegador.
3. Comprobar latitud, longitud, precisión y marcador.
4. Probar también el permiso bloqueado y comprobar el mensaje correspondiente.

En Windows: Configuración → Privacidad y seguridad → Ubicación → Servicios de ubicación. Si el permiso fue bloqueado, revisar los permisos del sitio desde el icono junto a la dirección en el navegador.

## 10. Paso 11: simular coordenadas en Chrome

1. Abrir GeoPWA en Chrome y presionar `F12`.
2. Presionar `Ctrl + Shift + P`, buscar `Show Sensors` y abrirlo.
3. En **Location**, seleccionar una ubicación o introducir coordenadas personalizadas.
4. Presionar **Obtener ubicación** y verificar que el marcador se actualice.

| Ciudad (coordenadas aproximadas de prueba) | Latitud | Longitud |
|---|---:|---:|
| Ciudad de México | 19.432608 | -99.133209 |
| Puebla | 19.041440 | -98.206272 |
| Xicotepec | 20.276500 | -97.961700 |
| Tulancingo | 20.083600 | -98.368300 |

Para regresar a la ubicación real, desactivar la simulación en Sensors.

## 11. Paso 12: comprobar el Service Worker y el modo offline

1. Abrir `F12` → **Application** → **Service Workers**.
2. Confirmar que `sw.js` esté activado.
3. Abrir **Cache Storage** → `geopwa-v1` (o la versión vigente).
4. Revisar que existan los recursos locales definidos en `ASSETS`.
5. Recargar normalmente mientras aún hay conexión para que el Service Worker controle la página y pueda almacenar recursos adicionales.
6. En **Network**, seleccionar **Offline** y recargar normalmente.
7. Confirmar que la interfaz cargue y registrar qué funciones siguen disponibles.
8. Volver a **Online** al terminar.

Si aparecen cambios antiguos, actualizar `CACHE_NAME` a una nueva versión, o usar **Unregister** y limpiar los datos del sitio durante el desarrollo. No activar **Bypass for network** durante la prueba offline.

## 12. Paso 13: instalar la PWA en computadora

Abrir GeoPWA en Chrome o Edge. Buscar el icono de instalación de la barra de direcciones o la opción de instalar la página como aplicación en el menú del navegador. Confirmar la instalación y abrir GeoPWA desde su acceso directo. La opción exacta depende de la versión del navegador y de los requisitos de instalación.

## 13. Paso 14: probar el seguimiento y la vibración

1. Obtener la ubicación inicial.
2. Seleccionar un destino en el mapa.
3. Activar **Vibrar al llegar**.
4. Presionar **Iniciar seguimiento**.
5. Cambiar las coordenadas mediante Sensors o desplazarse de forma segura con un dispositivo físico.
6. Comprobar que cambien las coordenadas, el marcador y la distancia.
7. Al llegar a 30 metros o menos, comprobar el mensaje de llegada y la vibración si el dispositivo la admite.
8. Presionar **Detener seguimiento** y confirmar que ya no se reciben actualizaciones del seguimiento.

La aplicación actual mueve el marcador; no dibuja una ruta histórica. La vibración real se debe comprobar en un teléfono compatible, no solo mediante DevTools.

## 14. Publicar e instalar GeoPWA en un teléfono Android

### Opción recomendada: GitHub Pages (HTTPS)

No es necesario compilar un APK. Se instala desde el navegador. La publicación estática no requiere backend y GitHub Pages permite alojar un repositorio público gratuitamente. No publicar datos privados, claves ni coordenadas personales.

1. Crear un repositorio en GitHub, por ejemplo `pwa-geolocalizacion`, vacío y público.
2. Abrir la terminal de VS Code en la carpeta del proyecto. Si todavía no es un repositorio Git, ejecutar:

```powershell
git init
git add .
git commit -m "Implementar GeoPWA semana 13"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/pwa-geolocalizacion.git
git push -u origin main
```

Sustituir `TU-USUARIO` por el usuario real. Si ya existe un repositorio o remoto, comprobar `git status`, `git branch --show-current` y `git remote -v`; no reinicializar ni sustituir el remoto innecesariamente.

3. En GitHub, entrar al repositorio → **Settings** → **Pages**.
4. En **Build and deployment**, seleccionar **Deploy from a branch**.
5. Seleccionar la rama `main` (o la rama que contiene el proyecto) y la carpeta `/ (root)`; guardar.
6. Cuando el despliegue termine correctamente, copiar el enlace HTTPS que aparece en Pages. Por ejemplo: `https://TU-USUARIO.github.io/pwa-geolocalizacion/` (ejemplo, no es una URL publicada todavía).
7. Abrir el enlace en Google Chrome del teléfono Android.
8. En el menú de tres puntos, elegir **Instalar aplicación** o **Añadir a pantalla de inicio** y confirmar.
9. Abrir GeoPWA desde el icono instalado; activar la ubicación del teléfono y conceder permiso al solicitarlo.
10. Probar ubicación, seguimiento, selección de destino y vibración. Para offline, abrir primero en línea, recargar y después desactivar Wi-Fi y datos móviles.

**Importante:** `localhost` desde el teléfono apunta al propio teléfono, no a la computadora. Acceder mediante `http://192.168.x.x:5500` normalmente no habilita la Geolocation API ni el Service Worker porque no es un contexto seguro. Una URL HTTPS resuelve este requisito.

### Alternativa sin repositorio: alojamiento estático HTTPS

También se puede publicar la carpeta que contiene `index.html` en un servicio de alojamiento estático como Netlify. Utilizar la URL HTTPS que genere el servicio y seguir los mismos pasos de instalación. Las condiciones de cuenta y alojamiento dependen del proveedor.

### En iPhone (opcional)

Abrir la URL HTTPS en Safari → Compartir → Añadir a pantalla de inicio. La compatibilidad con vibración y seguimiento en segundo plano es diferente a Android; no se debe dar por garantizada.

## 15. Evidencias sugeridas para la entrega

La guía solicita un miniproyecto funcional, pero no establece una cantidad obligatoria de capturas. Añadir evidencias propias después de ejecutar las pruebas.

| Prueba | Resultado esperado | Evidencia |
|---|---|---|
| Estructura de archivos | Archivos e iconos presentes | Captura de VS Code |
| Ubicación actual | Coordenadas y marcador visibles | Captura de la aplicación |
| Permiso denegado | Mensaje de error comprensible | Captura del navegador |
| Sensors | Marcador cambia con coordenadas simuladas | Captura de DevTools |
| Service Worker | Estado activado | Captura de Application |
| Cache Storage | Recursos locales almacenados | Captura de caché |
| Offline | Interfaz carga sin red | Captura de Network y aplicación |
| Seguimiento | Posición y distancia se actualizan | Capturas antes y después |
| Vibración | Mensaje y vibración compatible | Video corto o descripción de prueba física |
| Instalación | Icono y ventana independiente | Captura del teléfono |

Estado inicial de las pruebas: pendiente de verificar en el dispositivo real. No se afirman resultados que todavía no se han comprobado.

## 16. Preguntas para la exposición o revisión docente

| Pregunta | Respuesta sugerida |
|---|---|
| ¿Qué hace GeoPWA? | Obtiene y muestra ubicación, permite seguimiento y avisa al llegar a un destino. |
| ¿Qué diferencia hay entre `getCurrentPosition()` y `watchPosition()`? | La primera solicita una posición; la segunda recibe actualizaciones continuas hasta que se detiene. |
| ¿Para qué sirve `clearWatch()`? | Cancela el seguimiento mediante su identificador. |
| ¿Qué es Leaflet? | Una biblioteca JavaScript para mapas interactivos; no es el proveedor del GPS. |
| ¿Qué es OpenStreetMap? | La fuente cartográfica de las teselas utilizadas en el mapa. |
| ¿Por qué se necesita HTTPS? | Porque APIs sensibles como geolocalización y Service Workers requieren un contexto seguro; localhost es una excepción habitual de desarrollo. |
| ¿Qué hace el manifest? | Define identidad, iconos y configuración de instalación. |
| ¿Qué hace el Service Worker? | Gestiona solicitudes y recursos almacenados en caché para permitir carga offline. |
| ¿Cache API es la base de datos de coordenadas? | No. Almacena pares de solicitudes y respuestas de recursos web. |
| ¿Funciona completamente sin internet? | No necesariamente. La interfaz puede cargar desde caché, pero los mapas externos y la obtención de posición pueden estar limitados. |
| ¿Cómo se detecta la llegada? | Se calcula la distancia entre la posición actual y el destino; se compara con el umbral de 30 metros. |
| ¿Por qué no vibra en todos los dispositivos? | La Vibration API depende del soporte del navegador, hardware y condiciones de uso. |
| ¿Qué diferencia hay entre PWA y app nativa? | La PWA usa APIs del navegador y puede instalarse desde la web; una app nativa suele tener mayor integración con el sistema operativo. |

## 17. Conclusión

GeoPWA integra capacidades del dispositivo mediante APIs web sin requerir un backend propio. La geolocalización permite obtener y representar posiciones, mientras que el manifiesto y el Service Worker proporcionan capacidades progresivas de instalación y carga offline. El seguimiento continuo y la vibración amplían la experiencia, sujetos a los permisos y compatibilidad del dispositivo. La validación final debe realizarse con pruebas de navegador y teléfono físico.

## 18. Referencias

- Material de clase: *Práctica Guiada Semana 13 — Acceso al Dispositivo en PWA*, páginas 8–19.
- [MDN: Geolocation API](https://developer.mozilla.org/es/docs/Web/API/Geolocation_API)
- [MDN: Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [MDN: Vibration API](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API)
- [Leaflet: documentación](https://leafletjs.com/reference.html)
- [GitHub Pages: documentación](https://docs.github.com/es/pages)
