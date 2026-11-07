import { HardhatUserConfig } from 'hardhat/config'
import '@nomicfoundation/hardhat-toolbox'
import * as dotenv from 'dotenv'

dotenv.config()

// La llave solo se lee del entorno (.env). Si no hay, las redes remotas quedan sin cuentas.
const accounts = process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []

const config: HardhatUserConfig = {
  solidity: { version: '0.8.24', settings: { optimizer: { enabled: true, runs: 200 } } },
  networks: {
    baseSepolia: { url: process.env.BASE_SEPOLIA_RPC || 'https://sepolia.base.org', chainId: 84532, accounts },
    polygonAmoy: { url: process.env.POLYGON_AMOY_RPC || 'https://rpc-amoy.polygon.technology', chainId: 80002, accounts },
  },
}

export default config
