# Myfinance — reglas de trabajo

Responde siempre en español.

## Flujo para gastar pocos tokens
1. **Al empezar**: lee `DAILY.md` (estado, pendientes, últimos días). No re-explores lo que ya está ahí.
2. Busca con Grep/Glob en `app/src/` y lee solo los trozos que necesitas (offset/limit). No leas `dist/`, `node_modules/` ni `contracts/node_modules/`.
3. Tareas amplias (auditar, buscar bugs): delega a agentes con áreas de archivos que no se pisen, que devuelvan un resumen corto.
4. **Al terminar cada tarea**: actualiza `DAILY.md` — marca pendientes, añade 2–6 líneas bajo la fecha de hoy (qué se arregló, archivos clave, qué falta). Sin pegar código.

## Reglas del proyecto
- Antes de dar por hecho un cambio: `cd app && npx tsc -b && npm run lint && npm test`.
- Cada publicación añade una entrada ARRIBA en `app/src/lib/changelog.ts`.
- **Pide autorización explícita antes de publicar** (`npm run build` + `npx firebase-tools deploy --only hosting,firestore:rules --project myfinance-gr23`).
- No tocar otros proyectos Firebase de la cuenta. No guardar llaves ni frases semilla. No mainnet sin revisión legal.
- La app nunca opera ni toca plata real del usuario.
