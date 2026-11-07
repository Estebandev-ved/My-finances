# Myfinance

App de finanzas personales (PWA) con tema oscuro rojo y personajes Rubber Hose, para compartir con un grupo de amigos.
Cada persona entra con su cuenta (correo o Google) usando una **invitación de un solo uso**; sus datos viven en su teléfono
y tienen un **respaldo privado en la nube** que solo ella puede leer. El admin ve unas **cifras resumen** únicamente de quienes aceptan compartirlas.

- **App en línea:** https://myfinance-gr23.web.app
- **Consola de Firebase:** https://console.firebase.google.com/project/myfinance-gr23/overview

## Pasos que solo se pueden hacer en la consola (una sola vez)

Firebase no deja activarlos por código:

1. Abre https://console.firebase.google.com/project/myfinance-gr23/authentication/providers (toca **Comenzar** si aparece).
2. Activa **Correo electrónico/contraseña** → Guardar.
3. Activa **Google** → elige tu correo como "correo de asistencia" → Guardar.
4. *Solo si al entrar con Google sale `redirect_uri_mismatch`:* en https://console.cloud.google.com/apis/credentials?project=myfinance-gr23 abre el cliente web "Web client (auto created by Google Service)" y en **URIs de redireccionamiento autorizados** añade `https://myfinance-gr23.web.app/__/auth/handler`.

## Ser el admin

1. Abre la app y **crea tu cuenta con `grubiano23@gmail.com`** (correo o Google; ese correo es el admin, fijado en `firestore.rules` y `app/src/lib/firebase.ts`).
2. **Verifica el correo** (con Google ya viene verificado). Sin verificar no hay panel, a propósito: así nadie puede hacerse pasar por admin.
3. **Más → Panel de admin** (o Más → Ajustes).

## Cupos del piloto: entrada automática

Myfinance está limitada a **30 cupos** (los fundadores, gratis de por vida). Quien se registre con el enlace https://myfinance-gr23.web.app **entra solo, sin código**, mientras queden cupos y su correo esté verificado (con Google ya viene verificado). Cuando se llenan, los nuevos ven "cupos llenos" y pueden apuntarse en la lista de espera.

En el **Panel de admin → Cupos del piloto** ves cuántos quedan, cierras o abres la entrada automática y cambias el tope. La primera vez que abras el panel se activan solos los 30 cupos. Si quitas a alguien, su cupo se libera. Los códigos de invitación siguen sirviendo como llave del admin (entran aunque esté lleno o cerrado).

## Invitar amigos (códigos de un solo uso)

En el panel de admin: **Invitaciones → Nueva invitación**. Se crea un código `ABCD-1234` y se abre el menú de compartir con el enlace y el código.
Tu amigo: abre el enlace en **Safari → Compartir → Añadir a pantalla de inicio**, crea su cuenta (o entra con Google), escribe el código y elige si comparte cifras.
Quien no tenga código **no puede usar la app** (las reglas bloquean sus datos). En la ficha de cada amigo puedes **Quitar acceso**.

## Qué ve el admin (y qué no)

| Lo ve (solo de quien aceptó compartir) | Nunca lo ve |
|---|---|
| Nombre y correo | Cada movimiento, nota, foto o lugar |
| Patrimonio, disponible, invertido, prestado | A quién le prestas / quién te debe |
| Ingresos, gastos y % de ahorro del mes | Nombres de metas, fiados e insumos |
| Ventas y ganancia de negocios del mes | El respaldo completo (las reglas lo bloquean, también al admin) |
| Avance de metas (%), n.º de movimientos | La lista de pendientes de los correos |
| Última actividad y evolución diaria del patrimonio | Contraseñas, PIN |

Cada amigo ve los números exactos en **Ajustes → "Ver exactamente qué comparto"**, puede apagarlo cuando quiera y borrar su nube.

## Funciones

- **Inicio, Movimientos (con búsqueda y etiquetas), Registrar (+), Negocios, Ahorro** y el menú **Más**.
- **Hecha a tu medida:** al empezar, cada persona elige cómo usa la app (trabajo, mesada, negocio, préstamos, cripto), qué **bancos y billeteras virtuales** tiene (Nu, Bancolombia, Nequi, Binance… o los que escriba), sus propios **negocios** con el nombre que quiera, y sus **categorías**. Todo se cambia luego en Ajustes, Ahorro (Agregar cuenta), Negocios y Más → Categorías; lo que no usa se oculta, no se borra.
- **Recurrentes:** la mesada (o lo que sea) se anota sola cada semana, 2 semanas o mes; si abres la app días después, se anotan los que faltaban.
- **Presupuesto con bolsillos:** bolsillos *para gastar* (un tope mensual que agrupa las categorías que elijas) y *para ahorrar* (plata apartada con meta opcional), resumen de lo que recibes contra lo que has repartido y reparto de lo que te llega.
- **Pendientes (campana de Inicio):** cobros, fiados viejos, topes de presupuesto, insumos que se acaban y recurrentes próximos.
- **Inventario:** insumos con stock y costo, productos con receta y margen real; al vender un producto se descuenta el stock solo.
- **Reportes:** resumen del mes contra el anterior, en qué gastas, gasto por día, negocios; exportar a **Excel (CSV)** y **PDF**.
- **Fotos de recibos** y **lugar de la compra** (ambos opcionales y solo en tu teléfono).
- **Precio del dólar (USDT/COP) en vivo** (CoinGecko, con el dólar del día como respaldo).
- **Bloqueo a elegir:** ninguno, PIN de 4 dígitos, o Face ID/huella (con PIN de respaldo). Es por dispositivo; el PIN se guarda solo como hash con sal.
- **Metas en grupo:** crea una meta con un código de 6 caracteres; los amigos se unen y cada uno anota su aporte.
- **Recordatorios por correo** (ver abajo, requiere un paso tuyo).

## Correos de recordatorio (no están activos todavía)

El código está listo en `app/functions/` (un resumen diario a las 8:00 hora de Bogotá), pero **Firebase exige el plan Blaze** para Cloud Functions
(pide tarjeta; el uso de Myfinance cabe de sobra en la capa gratuita) y hace falta una cuenta en [Brevo](https://www.brevo.com) para enviar (gratis hasta 300 correos al día).

1. Sube el proyecto a Blaze: https://console.firebase.google.com/project/myfinance-gr23/usage/details
2. En Brevo: crea la cuenta, **verifica tu correo como remitente** y crea una **API key**.
3. En una terminal:
   ```bash
   cd app
   npx firebase-tools functions:secrets:set BREVO_API_KEY --project myfinance-gr23   # pega la API key
   cd functions && npm install && cd ..
   npx firebase-tools deploy --only functions --project myfinance-gr23              # pedirá SENDER_EMAIL: tu correo verificado en Brevo
   ```
Mientras tanto, cada amigo puede activar el interruptor en Ajustes y verá sus pendientes en la campana de Inicio.

## Límites que conviene conocer

- **Fotos:** viven solo en el teléfono donde se tomaron (no van al respaldo en la nube). Si cambias de teléfono, el movimiento queda y la foto no.
- **Face ID/huella** depende del dispositivo y del navegador; si no está disponible, la opción aparece desactivada y queda el PIN.
- **Binance y Nu** no se conectan solos: saldos a mano. Solo el precio del USDT es automático.
- **Notificaciones push** en el iPhone no están (solo correo, cuando se active, y la campana dentro de la app).
- Cualquiera con el enlace puede *crear una cuenta*, pero sin invitación no entra a nada.
- Si un amigo olvida el PIN: "Olvidé mi PIN" quita el bloqueo y cierra su sesión; al volver a entrar se recupera su respaldo.

## Desarrollo

```bash
cd app
npm install
npm run dev      # http://localhost:5173 (usa la nube real)
npm run build    # genera dist/
```

Para probar sin tocar la nube real, con emuladores (hace falta Java):

```bash
cd app
echo VITE_USE_EMULATORS=1 > .env.development.local
npx firebase-tools emulators:start --only auth,firestore --project myfinance-gr23
npm run dev        # en otra terminal
```

(Borra `.env.development.local` antes de compilar para publicar.)

## Publicar cambios

```bash
cd app
npm run build
npx firebase-tools deploy --only hosting,firestore:rules --project myfinance-gr23
```

Quien ya la tiene instalada recibe la versión nueva al cerrar y volver a abrir la app.

## Estructura

- `app/src/pages` — Inicio, Movimientos, Registrar, Negocios, Ahorro, Más (+ Metas, Presupuesto, Recurrentes, Inventario, Reportes, Ajustes), Login, Invitación, Consentimiento y Admin.
- `app/src/lib` — datos locales (Dexie), movimientos, negocios, ahorro, inventario, recurrentes, recordatorios, precio USDT, bloqueo, `auth`, `members`, `groups`, `cloud`.
- `app/firestore.rules` — reglas de seguridad (probadas con emuladores: 33 pruebas, nadie lee datos ajenos).
- `app/functions` — resumen diario por correo (sin desplegar).
- `app/public/characters` — Rufo, Granizo, Brownie, Don Prestón y Cerdito Meta (SVG animados).
