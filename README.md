<div align="center">

<img src="docs/img/titi-celebrate.png" alt="Tití, la mascota de Myfinance" width="140" />

# Myfinance

**La app que enseña a los jóvenes a manejar su plata, jugando.**

[Probar la web](https://myfinance-info.web.app) · [Abrir la app](https://myfinance-gr23.web.app)

</div>

---

## El problema

En Colombia y en toda Latinoamérica, la mayoría de los jóvenes de 18 a 30 años llega a su primer sueldo, mesada o rebusque **sin que nadie les haya enseñado a manejar la plata**. No saben en qué se les va el mes, no ahorran, se endeudan con la tarjeta y llegan a los bancos con un historial débil o inexistente.

Las apps de finanzas que existen son aburridas, complicadas o pensadas para gente que ya sabe. Nadie las abre dos veces.

## Qué es Myfinance

Una app de finanzas personales **gamificada**, hecha para jóvenes. Se usa en segundos, se siente como un juego y deja un hábito:

- **Anota lo que entra y lo que gasta** en pocos toques, sin palabras raras.
- **Metas con barra de progreso**, presupuesto con bolsillos y ahorro automático por quincena.
- **Rachas, niveles, retos con amigos y una ruta diaria** de 3 desafíos (como Duolingo, pero con tu plata).
- **Tití, la mascota**, que acompaña, celebra y avisa sin juzgar.
- **Tu mundo**: un pueblito que crece cuando cuidas tus finanzas.
- **Coach financiero amable**: te dice cómo vas y qué hacer, sin regaños.
- **Negocio aparte**: para quien vende o tiene un rebusque, con inventario, fiados y ganancias.
- **Lecciones cortas** de educación financiera dentro del uso diario.
- **Privacidad primero**: los datos viven en el teléfono de cada persona; la nube es un respaldo privado que solo ella puede leer.

> **Importante:** Myfinance **nunca opera ni mueve plata real** del usuario. Es una herramienta para entender y mejorar los hábitos, no un banco ni una billetera.

## Cómo se ve

<table>
  <tr>
    <td align="center"><img src="docs/img/web-escritorio.png" alt="Página de Myfinance con demo jugable" width="520" /><br/><sub>Web con demo jugable</sub></td>
    <td align="center"><img src="docs/img/login.jpg" alt="Pantalla de entrada de la app" width="200" /><br/><sub>Entrada de la app</sub></td>
    <td align="center"><img src="docs/img/diseno-inicio.png" alt="Diseño de la pantalla de Inicio" width="200" /><br/><sub>Inicio (diseño)</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/img/mundo-dia.jpg" alt="Tu mundo de día con cofre diario" width="200" /><br/><sub>Tu mundo: baúl diario</sub></td>
    <td align="center"><img src="docs/img/mundo-noche.jpg" alt="Tu mundo de noche en Navidad" width="200" /><br/><sub>Tu mundo de noche</sub></td>
    <td align="center"><img src="docs/img/titi-happy.png" alt="Tití contento" width="140" /><br/><sub>Tití, la mascota</sub></td>
  </tr>
</table>

## Hacia dónde vamos: llevar buenos clientes a los bancos

La idea de negocio es simple: **ayudamos a los jóvenes a mejorar su salud financiera y, cuando ya la tienen, los conectamos con los bancos que quieren recibirlos.**

```
 Joven sin hábitos        Myfinance                 Joven con buen historial        Banco aliado
 ───────────────►  anota, ahorra, aprende,  ───────►  gasta menos de lo que entra,  ───►  recibe un cliente
 (riesgo alto)     cumple metas y retos               ahorra y paga a tiempo               más sano y fiel
```

1. **Formamos el hábito.** La persona usa la app todos los días: anota, ahorra, cumple metas y mejora su puntaje de salud financiera.
2. **Medimos el progreso real.** Racha, % de ahorro, cumplimiento de presupuesto y pago de deudas a tiempo.
3. **La persona decide.** Solo si **ella lo autoriza**, puede compartir su historial resumido de hábitos con un banco aliado.
4. **El banco gana un mejor cliente.** Recibe jóvenes con hábitos comprobados, menor riesgo y más probabilidad de quedarse; la persona obtiene mejores condiciones y acceso a su primer producto financiero.

**Reglas que no se negocian**

- Nada sale de la app sin el **consentimiento explícito** de la persona, y lo puede retirar cuando quiera (Ley 1581 de 2012, protección de datos).
- Los bancos **no ven movimientos individuales**, notas, fotos ni contactos: solo un resumen de hábitos que la persona aprueba.
- Cualquier vínculo con entidades financieras pasa por **revisión legal y regulatoria** antes de activarse. Hoy es una dirección del producto, no una función activa.
- No se vende información de los usuarios.

## Misión

Que **todo joven pueda entender su plata, construir buenos hábitos y acceder a mejores oportunidades financieras**, aprendiendo de forma simple, amable y divertida.

## Visión

Ser la **empresa líder en educación y salud financiera para jóvenes de Latinoamérica**: la primera app que un joven abre cuando cobra su primer sueldo, y el puente de confianza entre una generación mejor preparada y las entidades financieras que quieren servirla.

## Estado del proyecto

| Área | Estado |
|---|---|
| App web instalable (PWA, Android e iPhone) | Publicada, en piloto con 30 fundadores |
| App de Android (APK / TWA) con widget y atajos | Publicada para descarga |
| Gamificación: rachas, escudos, ruta diaria, retos, ligas, Tu mundo | Hecha |
| Coach, lecciones, bolsillos, negocio, deudas y préstamos | Hecho |
| Correos y avisos (bienvenida, semana, mes, inactividad) | Hecho |
| Historial verificable y cripto en **testnet** (opcional) | Hecho, sin mainnet |
| Conexión con bancos aliados | Por diseñar, con revisión legal |
| Google Play / App Store | Pendiente |

## Tecnología

- **App:** React + TypeScript + Vite, PWA, datos locales con IndexedDB (Dexie).
- **Nube:** Firebase (Auth, Firestore con reglas probadas en emulador, Hosting).
- **Android:** Trusted Web Activity con widget nativo.
- **Correos:** GitHub Actions + Brevo (`correos/`).
- **Blockchain opcional:** contratos de insignias en `contracts/` (solo testnet).
- **Web informativa y panel de administración:** `web/`.

## Estructura del repositorio

```
app/        PWA principal (React + TS) y reglas de Firestore
web/        Web de presentación y panel de admin
android/    Proyecto de la app de Android (TWA + widget)
correos/    Envío de correos y notificaciones push
contracts/  Contratos de insignias (testnet)
docs/       Guías, estilo de la mascota e imágenes
```

Cómo correr la app en local:

```bash
cd app
npm install
npm run dev
```

Verificar antes de cambiar nada: `npx tsc -b && npm run lint && npm test`.

La guía técnica de administración está en [docs/guia-admin.md](docs/guia-admin.md).

## Seguridad y privacidad

- No se guardan llaves ni frases semilla en el repositorio.
- Los datos de cada persona están protegidos por reglas de Firestore; ni el administrador puede leer un respaldo ajeno.
- Las cifras de uso solo se miden de quienes aceptan compartirlas.

---

<div align="center">
Hecho en Colombia para una generación que merece manejar mejor su plata.
</div>
