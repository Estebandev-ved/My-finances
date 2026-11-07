/** La moneda de regalo vive en Solana (pump.fun). Aquí solo se valida la dirección PÚBLICA donde recibirla. */
export const COIN_MINT = '3QfZ8jdK62Yvk96invSfUazL3uMrg2Z2HdysKhX3pump'
export const COIN_URL = `https://pump.fun/coin/${COIN_MINT}`
export const WALLET_URL = 'https://phantom.com/download'

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

/** Cuántos bytes tiene el texto en base58 (null si trae letras que no existen en base58). */
function base58Length(text: string): number | null {
  let n = 0n
  for (const ch of text) {
    const i = ALPHABET.indexOf(ch)
    if (i === -1) return null
    n = n * 58n + BigInt(i)
  }
  let bytes = 0
  for (; n > 0n; n >>= 8n) bytes++
  for (const ch of text) {
    if (ch !== '1') break
    bytes++
  }
  return bytes
}

export type SolCheck = { ok: true; address: string } | { ok: false; reason: string }

export function checkSolanaAddress(raw: string): SolCheck {
  const text = raw.trim()
  if (!text) return { ok: false, reason: 'Pega la dirección pública de tu billetera.' }
  if (text.split(/\s+/).length >= 12) return { ok: false, reason: 'Eso parece una frase semilla. NUNCA la pegues aquí ni en ningún sitio: aquí solo va la dirección pública.' }
  if (/^0x/i.test(text)) return { ok: false, reason: 'Esa es una dirección de Ethereum (0x…). La moneda está en Solana: usa la dirección de tu billetera de Solana, por ejemplo la de Phantom.' }
  if (text.length > 60 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(text)) return { ok: false, reason: 'Esa dirección no es válida. Copia la de tu billetera de Solana sin espacios.' }
  const bytes = base58Length(text)
  if (bytes === 64) return { ok: false, reason: 'Eso parece una llave privada. NUNCA la pegues aquí: aquí solo va la dirección pública (la corta).' }
  if (bytes !== 32) return { ok: false, reason: 'Esa dirección no es válida: revisa que no falte ni sobre nada.' }
  return { ok: true, address: text }
}
