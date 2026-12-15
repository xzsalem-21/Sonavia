<p align="center"><img src="icons/icon-192.png" width="96" alt="SONAVIA"></p>
<h1 align="center">SONAVIA</h1>
<p align="center"><b>Sonido, imagen y libertad.</b><br>Tu música y tus vídeos, desde tus propias carpetas. Sin nube, sin cuentas, sin subir nada.</p>

---

## 🤖 Android: app instalable (APK)

Descarga directa, siempre la última versión:

### 👉 https://github.com/TU-USUARIO/sonavia/releases/latest/download/SONAVIA.apk

1. Abre ese enlace **en el móvil** y descarga `SONAVIA.apk`.
2. Ábrelo. Si Android lo pide, permite *instalar apps de esta fuente* (Chrome o Archivos).
3. Abre SONAVIA → **Añadir carpeta** → elige tu carpeta de música o vídeos → **Usar esta carpeta** → **Permitir**.

Un permiso por carpeta, **una sola vez y para siempre**. Sin copias: los archivos se reproducen desde donde están.
Para actualizar, instala el APK nuevo encima: no se pierde nada.

## 📲 Instalar la versión web (iPhone, iPad, Mac, PC)

Abre este enlace en el dispositivo:

### 👉 https://TU-USUARIO.github.io/sonavia/

| Dispositivo | Qué hacer |
|---|---|
| **Android** | Abre el enlace en **Chrome** → pulsa **Instalar** (o menú ⋮ → *Instalar aplicación*) |
| **iPhone / iPad** | Abre el enlace en **Safari** → **Compartir** ⬆️ → *Añadir a pantalla de inicio* |
| **Windows / Linux / Chromebook** | Abre el enlace en **Chrome o Edge** → icono de instalar en la barra de direcciones |
| **Mac** | **Chrome o Edge** → icono de instalar · o en Safari: *Archivo → Añadir al Dock* |

Después, ábrela desde su icono y elige tus carpetas de música y vídeo. Una vez instalada **funciona sin conexión**.

## 🔒 Privacidad
- Desde este enlace solo se descarga la aplicación, que ocupa unos 200 KB.
- **Tus canciones y vídeos nunca salen del dispositivo**: se reproducen directamente desde tus carpetas, sin copiarlos.
- La biblioteca, los favoritos, las listas y el historial se guardan solo en ese dispositivo.

## ✨ Funciones
Inicio con recomendaciones y novedades · Música por artistas, álbumes, canciones y listas · Vídeos por películas, grabaciones personales, documentales y colecciones · Favoritos · Historial · Varios usuarios · Recuerda dónde dejaste cada película · Carátulas y miniaturas automáticas · Reproductor fijo abajo · Controles en la pantalla de bloqueo.

## ℹ️ Según el dispositivo
- **PC con Chrome o Edge:** recuerda las carpetas. Al reabrir, un clic en *Reactivar acceso* (o *Permitir en cada visita*).
- **Android:** elige una carpeta o varios archivos, según lo que permita el selector del teléfono.
- **iPhone / iPad:** se eligen archivos desde la app *Archivos*.
- **Sin permisos nunca más (móvil y tablet):** al elegir tus archivos, pulsa **«Guardar en SONAVIA»**. Se guardan en el espacio privado de la app (siguen sin salir del dispositivo) y no volverá a pedir permisos. Ocupa espacio; se gestiona en *Configuración → Permisos*.

---

## 🛠️ Cómo se genera el APK
Cada vez que subes cambios a la rama `main`, GitHub compila el APK solo (pestaña **Actions**, unos 5 minutos) y lo publica en **Releases**.
Si falla por permisos: *Settings → Actions → General → Workflow permissions → Read and write permissions → Save*, y en **Actions** pulsa *Re-run*.

## 🛠️ Publicarla (solo la primera vez, para el autor)
1. Crea en GitHub un repositorio **público** llamado `sonavia`.
2. Sube **todo el contenido de esta carpeta**: *Add file → Upload files*, arrastra todos los archivos y las carpetas (`icons`, `android`, `.github`, `servidor-local`) y pulsa *Commit changes*.
3. Ve a **Settings → Pages** → *Source: Deploy from a branch* → rama `main`, carpeta `/ (root)` → **Save**.
4. En 1–2 minutos estará en `https://TU-USUARIO.github.io/sonavia/`. Sustituye `TU-USUARIO` en este README por tu usuario de GitHub.

**Para actualizarla**, sube los archivos nuevos y cambia `VERSION` en `sw.js` (por ejemplo `sonavia-v1.3.0`). Las apps instaladas se actualizan solas la siguiente vez que se abran con conexión.

La carpeta `servidor-local` es opcional: sirve para usarla en tu red sin GitHub (`node servidor-local/server.js`).

---
<p align="center">SONAVIA · 2026 (C) Xavier Z.P. · Todos los derechos reservados.</p>
