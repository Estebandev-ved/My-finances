// Genera contracts/metadata/<tipo>.json desde badge-types.json.
// Uso: npx ts-node scripts/gen-metadata.ts
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const types = JSON.parse(readFileSync(join(__dirname, '..', 'badge-types.json'), 'utf8')) as { type: number; slug: string; name: string; description: string }[]
const out = join(__dirname, '..', 'metadata')
mkdirSync(out, { recursive: true })
for (const t of types) {
  const json = {
    name: `Myfinance · ${t.name}`,
    description: `${t.description} Insignia no transferible del piloto de Myfinance. No es dinero ni se vende.`,
    // Pon aquí la imagen real cuando exista (misma carpeta que estos JSON)
    image: `https://myfinance-gr23.web.app/badges/${t.slug}.png`,
    external_url: 'https://myfinance-gr23.web.app',
    attributes: [
      { trait_type: 'Insignia', value: t.name },
      { trait_type: 'Programa', value: 'Piloto Myfinance' },
      { trait_type: 'Transferible', value: 'No' },
    ],
  }
  writeFileSync(join(out, `${t.type}.json`), JSON.stringify(json, null, 2) + '\n')
}
console.log(`Metadata generada: ${types.length} archivos en metadata/`)
