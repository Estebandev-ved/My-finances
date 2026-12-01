// Genera las imágenes de Tití (web/email/titi-*.png) desde el componente real, para web y correos.
// Uso (desde app/): node scripts/make-titi-png.mjs <carpeta de salida>
// Deja titi-<ánimo>.html en esa carpeta; luego se pasan a PNG de 360×360 con Chrome sin cabeza (ver DAILY.md).
import ts from 'typescript'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = process.argv[2]
if (!out) throw new Error('Falta la carpeta de salida')
mkdirSync(out, { recursive: true })

// Compila Titi.tsx a JS dentro del proyecto (para que Node encuentre react) y lo borra al terminar.
const tmp = join(process.cwd(), 'scripts', '.titi-tmp')
mkdirSync(tmp, { recursive: true })
const src = readFileSync(join(process.cwd(), 'src/components/Titi.tsx'), 'utf8')
const js = ts.transpileModule(src, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const file = join(tmp, 'Titi.mjs')
writeFileSync(file, js)
const { Titi } = await import(pathToFileURL(file).href)
const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')
for (const mood of ['neutral', 'happy', 'celebrate', 'sleeping', 'surprised', 'thinking']) {
  const svg = renderToStaticMarkup(createElement(Titi, { mood, size: 360, animate: false }))
  writeFileSync(join(out, `titi-${mood}.html`), `<html><body style="margin:0;background:transparent">${svg}</body></html>`)
}
rmSync(tmp, { recursive: true, force: true })
console.log('ok', out)
