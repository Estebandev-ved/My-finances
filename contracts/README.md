# Myfinance · Insignias en cadena (soulbound)

Insignias digitales **no transferibles** para quienes logran cosas en Myfinance durante el piloto. El equipo las emite a mano. Nadie paga nada, nadie custodia fondos.

- Contrato: `contracts/MyfinanceBadges.sol` (ERC-721 + ERC-5192 "bloqueado", OpenZeppelin 5.0.2, Solidity 0.8.24).
- Un token por (persona, tipo de insignia). El `tokenId` se calcula: `(tipo << 160) | dirección`. Por eso es imposible emitir dos veces la misma insignia a la misma dirección.
- En la cadena solo hay **dirección + tipo**. Cero datos personales (ni nombre, ni correo, ni cifras de plata).
- Catálogo: `badge-types.json` (el mismo que usa la app en `app/src/lib/badges.ts`). La metadata de cada tipo está en `metadata/<tipo>.json`.

## Preparar el proyecto

```bash
cd contracts
npm install
npx hardhat test        # 23 pruebas, todo en la red local de Hardhat
```

## Probar sin gastar nada (dry-run, es el comportamiento por defecto)

```bash
npx hardhat run scripts/deploy.ts          # despliega en la red local y registra los tipos
npx hardhat run scripts/mint-batch.ts      # usa data/ejemplo.csv en un contrato temporal local
CSV=data/mi-lote.csv npx hardhat run scripts/mint-batch.ts
```

Nada de esto toca ninguna red real.

## Desplegar en testnet, paso a paso

Por defecto **Base Sepolia**; también está configurada **Polygon Amoy** (cambias `--network`).

1. **Billetera nueva solo para el equipo.** Créala en MetaMask/Rabby; no uses tu billetera personal. Exporta su llave privada **solo** para ponerla en `.env`.
2. **Fondos de prueba (gratis).** Pide ETH de prueba en un faucet de Base Sepolia (o POL de prueba en uno de Polygon Amoy) a la dirección de esa billetera.
3. `cp .env.example .env` y llena `PRIVATE_KEY`. Si quieres, cambia los RPC. `.env` está en `.gitignore`: **nunca se sube al repo**.
4. **Publica la metadata** (los JSON de `metadata/` y las imágenes `<slug>.png`) en una URL fija, por ejemplo la carpeta `badges/` del hosting de la app, y pon esa URL (terminada en `/`) en `BASE_URI`. Si cambia después, el contrato tiene `setBaseURI`.
5. **Despliega:**
   ```bash
   npx hardhat run scripts/deploy.ts --network baseSepolia
   # o: --network polygonAmoy
   ```
   Imprime la dirección del contrato. Guárdala en `.env` como `CONTRACT_ADDRESS`.
6. Verifica en el explorador (Base Sepolia: sepolia.basescan.org; Amoy: amoy.polygonscan.com) que el contrato existe y los tipos se registraron.

## Emitir un lote

1. Recibe de cada persona su **dirección pública** (la app genera el mensaje; ver `BadgeChain`).
2. Arma un CSV en `data/` (los `.csv` reales están en `.gitignore`, salvo `ejemplo.csv`):
   ```
   direccion,insignia
   0xAbc...,founder
   0xDef...,primer-paso
   ```
   Insignias válidas: `founder, primer-paso, semana-completa, habito-de-hierro, meta-cumplida, ahorrador, colchon, estudioso, sabelotodo, contador`.
3. Prueba primero en seco: `CSV=data/mi-lote.csv npx hardhat run scripts/mint-batch.ts`. Valida direcciones, insignias y repetidos.
4. Emite de verdad (solo cuando tú lo decidas):
   ```bash
   DRY_RUN=false CSV=data/mi-lote.csv npx hardhat run scripts/mint-batch.ts --network baseSepolia
   ```
   Si alguien ya tenía la insignia, el script la omite y sigue.

**Me equivoqué de dirección:** el owner puede llamar `revoke(direccion, tipo)` (quema la insignia) y luego emitirla a la dirección correcta.

## Costos esperados

- **Testnet: $0 reales.** Solo gasas ETH/POL de prueba del faucet. Desplegar + registrar 10 tipos y cada emisión consumen gas de prueba (estimación orientativa: un ERC-721 simple gasta del orden de 100.000 de gas por emisión; no se midió en red real).
- **Mainnet (si algún día se decide, no es parte de este piloto):** en una L2 como Base, desplegar y emitir ~30 insignias suele costar centavos de dólar en total, pero depende del precio del gas del momento. Mide antes con una testnet.
- La app y las personas no pagan gas: solo la billetera del equipo, y solo al emitir.

## Qué NO hace esto

- **No es dinero.** No es una criptomoneda ni un token con precio. No tiene valor de cambio.
- **No se transfiere.** El contrato bloquea cualquier transferencia (incluida la del owner); solo se puede emitir o quemar. `approve` y `setApprovalForAll` también revierten.
- **No se vende ni se compra.** No hay mercado, ni precio, ni pago por obtenerla.
- **No custodia fondos.** El contrato no acepta ETH y no guarda nada de nadie.
- **No guarda datos personales.** Solo dirección pública + tipo de insignia. Ojo: las direcciones en cadena son públicas y permanentes; una persona que enlaza su dirección con su identidad lo hace por su cuenta. Por eso es **opcional**.
- **No es automática.** El equipo emite a mano; la app no firma ni envía transacciones y no tiene backend para esto.
- **No hay garantía de permanencia de la testnet.** Las testnets pueden reiniciarse o cerrarse; es un recuerdo de piloto, no un título.
- **No se desplegó nada todavía.** Este repo solo contiene código probado en la red local de Hardhat.

## Seguridad

- La llave del owner vive solo en `.env` (ignorado por git). Usa una billetera dedicada y con fondos de prueba.
- Quien controle esa llave puede emitir y revocar: guárdala como cualquier credencial del equipo.
- Nunca le pidas a nadie su frase de recuperación o llave privada; solo su dirección pública.
