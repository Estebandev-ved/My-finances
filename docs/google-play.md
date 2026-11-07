# Publicar Myfinance en Google Play (prueba cerrada)

Objetivo: que la gente instale desde Play, sin avisos de "app desconocida" y con actualizaciones automáticas.
Estado: el instalador y la política pública ya están listos. Lo que falta lo hace el dueño de la cuenta.

## Ya listo
- Archivo para subir: `android/app-release-bundle.aab` (se regenera con `& .\build.ps1`; sube siempre el `.aab`, no el `.apk`).
- Política de privacidad pública: https://myfinance-info.web.app/privacidad.html
- Paquete: `app.myfinance.twa`. Mínimo Android 7 (API 24).
- La app abre en pantalla completa gracias a `https://myfinance-gr23.web.app/.well-known/assetlinks.json`.

## Pasos (los hace el dueño)
1. **Cuenta de desarrollador de Google Play**: https://play.google.com/console (pago único de unos 25 USD). Verifica identidad; tarda unos días.
2. **Crear la app** → idioma español (Colombia) → app (no juego) → gratuita.
3. **Subir el `.aab`** en Pruebas → Prueba cerrada → crear versión. Deja que **Play App Signing** firme la app (opción por defecto).
4. **Añadir la huella de Play al `assetlinks.json`** (si no, abre con la barra del navegador):
   - Consola → Configuración → Integridad de la app → Firma de la app → copia el **SHA-256 del certificado de firma**.
   - Se agrega como segunda huella en `app/public/.well-known/assetlinks.json` (dentro de `sha256_cert_fingerprints`, junto a la actual `24:02:F1…02:18`) y se publica la app. **No borrar la actual**: sigue sirviendo al APK de la web.
5. **Testers**: crear una lista de correos (Gmail) con los del piloto. Las cuentas personales nuevas deben tener **12 o más testers durante 14 días** en prueba cerrada antes de poder pedir producción; confírmalo en la consola porque Google cambia estas reglas.
6. **Ficha de la tienda** (textos abajo), capturas, ícono 512×512 (`app/public/pwa-512.png`) y gráfico de funciones 1024×500.
7. **Contenido de la app**: política de privacidad (URL arriba), anuncios (no), público objetivo (mayores de 18), acceso a la app (se necesita cuenta: dar un usuario de prueba a los revisores), categoría Finanzas.
8. **Seguridad de los datos** (formulario): respuestas abajo.

## Textos de la ficha
- **Nombre**: Myfinance
- **Descripción corta (80)**: Entiende tu plata, ahorra y arma hábitos jugando.
- **Descripción larga**: Myfinance te ayuda a ver de dónde viene y a dónde va tu plata, sea mesada, sueldo o rebusque. Anota gastos e ingresos en segundos, cuenta tu mes desde tu día de pago, ponte metas de ahorro, lleva fiados y préstamos con su historial, y aprende con logros, rachas y retos con amigos. Myfinance es educativa: no mueve tu dinero real ni da asesoría de inversión.

## Seguridad de los datos (cómo contestar)
| Dato | ¿Se recoge? | Para qué | ¿Opcional? |
|---|---|---|---|
| Nombre y correo | Sí | Cuenta y recordatorios | No (la cuenta los necesita) |
| Información financiera (movimientos, cuentas) | Sí, respaldo cifrado en tránsito que solo lee la persona | Respaldo y funcionamiento | Sí, se puede borrar |
| Ubicación | Solo si la persona la activa en un movimiento | Funciones de la app | Sí |
| Fotos (recibos) | Quedan en el celular, no se suben | Funciones de la app | Sí |
| Identificadores y diagnósticos | Datos técnicos de un reporte, si la persona lo envía | Soporte | Sí |

- Datos cifrados en tránsito: **sí**.
- Se puede pedir borrar los datos: **sí** (Ajustes → eliminar cuenta / borrar respaldo).
- No se venden datos. Hacia afuera solo salen cifras anónimas de 5 o más personas, y solo si la persona lo acepta.

## Después
- Cada versión nueva: subir un `.aab` con un `versionCode` mayor (`android/twa-manifest.json`).
- Las mejoras de la app web llegan solas, sin subir nada a Play.
- Cuando Play esté activo, el botón de descarga de la web puede mandar a la ficha de Play en vez del APK.
