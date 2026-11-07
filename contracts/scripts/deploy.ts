// Deploy de MyfinanceBadges + registro de los tipos de insignia.
//
//   Dry-run (red local de Hardhat, no gasta nada, es el valor por defecto):
//     npx hardhat run scripts/deploy.ts
//   Testnet (solo si TÚ lo decides; necesita .env con PRIVATE_KEY y fondos de faucet):
//     npx hardhat run scripts/deploy.ts --network baseSepolia     (o polygonAmoy)
import { ethers, network } from 'hardhat'
import { BADGE_TYPES } from './common'

async function main() {
  const baseUri = process.env.BASE_URI || 'https://myfinance-gr23.web.app/badges/'
  const isLocal = network.name === 'hardhat' || network.name === 'localhost'
  const [deployer] = await ethers.getSigners()
  if (!deployer) throw new Error('No hay cuenta. Define PRIVATE_KEY en .env (o corre en la red local).')

  console.log(`Red: ${network.name}${isLocal ? ' (DRY-RUN local, nada se publica)' : ''}`)
  console.log(`Owner/deployer: ${deployer.address}`)
  console.log(`BASE_URI: ${baseUri}`)

  const badges = await ethers.deployContract('MyfinanceBadges', [baseUri])
  await badges.waitForDeployment()
  console.log(`MyfinanceBadges desplegado en: ${await badges.getAddress()}`)

  for (const t of BADGE_TYPES) {
    const tx = await badges.registerBadgeType(t.type, t.slug)
    await tx.wait()
    console.log(`  tipo ${t.type} registrado: ${t.slug}`)
  }
  if (!isLocal) console.log('Guarda la dirección en .env como CONTRACT_ADDRESS.')
}

main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
