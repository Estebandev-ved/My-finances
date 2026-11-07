// Emisión por lote desde un CSV (direccion,insignia).
//
//   Dry-run local (por defecto): despliega un contrato temporal en la red de Hardhat y emite ahí.
//     npx hardhat run scripts/mint-batch.ts
//     CSV=data/mi-lote.csv npx hardhat run scripts/mint-batch.ts
//   Real en testnet (solo si TÚ lo decides): necesita .env con PRIVATE_KEY y CONTRACT_ADDRESS.
//     DRY_RUN=false CSV=data/mi-lote.csv npx hardhat run scripts/mint-batch.ts --network baseSepolia
//
// Nunca se guarda ni se imprime la llave: viene de .env (PRIVATE_KEY).
import { readFileSync } from 'fs'
import { isAddress } from 'ethers'
import { ethers, network } from 'hardhat'
import { BADGE_TYPES, parseCsv } from './common'

async function main() {
  const dry = (process.env.DRY_RUN ?? 'true') !== 'false'
  const csvPath = process.env.CSV || 'data/ejemplo.csv'
  const rows = parseCsv(readFileSync(csvPath, 'utf8'))
  const [signer] = await ethers.getSigners()
  if (!signer) throw new Error('No hay cuenta. Define PRIVATE_KEY en .env')

  let badges
  if (dry) {
    console.log(`DRY-RUN en red local "${network.name}": contrato temporal, nada se publica.`)
    badges = await ethers.deployContract('MyfinanceBadges', ['https://example.invalid/badges/'])
    await badges.waitForDeployment()
    for (const t of BADGE_TYPES) await (await badges.registerBadgeType(t.type, t.slug)).wait()
  } else {
    if (network.name === 'hardhat') throw new Error('DRY_RUN=false requiere --network baseSepolia (o polygonAmoy)')
    const address = process.env.CONTRACT_ADDRESS
    if (!address || !isAddress(address)) throw new Error('Falta CONTRACT_ADDRESS válido en .env')
    badges = await ethers.getContractAt('MyfinanceBadges', address)
    console.log(`REAL en ${network.name}, contrato ${address}, emite ${signer.address}`)
  }

  let ok = 0
  let skipped = 0
  for (const r of rows) {
    if (await badges.hasBadge(r.to, r.badgeType)) {
      console.log(`  omitida (ya la tiene): ${r.to} ${r.slug}`)
      skipped++
      continue
    }
    const tx = await badges.mint(r.to, r.badgeType)
    await tx.wait()
    console.log(`  emitida: ${r.to} ${r.slug}`)
    ok++
  }
  console.log(`Listo. Emitidas: ${ok}, omitidas: ${skipped}, total filas: ${rows.length}${dry ? ' (dry-run)' : ''}`)
}

main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
