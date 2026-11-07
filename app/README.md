# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Correos (bienvenida y recordatorios)

Código en `functions/index.js` (aún sin desplegar):

- `welcome`: correo de bienvenida al canjear invitación + aviso al admin.
- `remindMorning/Afternoon/Night`: 8:00, 14:00 y 20:00 (Bogotá). Tarde y noche solo si la persona no ha registrado nada hoy.

Pasos: plan Blaze; cuenta en Brevo con remitente verificado; luego

    npx firebase-tools functions:secrets:set BREVO_API_KEY --project myfinance-gr23
    cd functions && npm install && cd ..
    npx firebase-tools deploy --only functions --project myfinance-gr23

El deploy pregunta por SENDER_EMAIL (el correo verificado en Brevo).
