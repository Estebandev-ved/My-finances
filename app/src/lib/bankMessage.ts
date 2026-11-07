/** Lee el SMS o correo que manda el banco por una compra o un pago y lo convierte en un movimiento. */

export interface ParsedMessage {
  type: 'income' | 'expense'
  /** Monto en COP */
  amount: number
  /** Comercio o persona, si se pudo leer */
  merchant?: string
  /** Texto en minúscula del banco o billetera que se nombra (para elegir la cuenta) */
  bank?: string
}

const BANKS = ['bancolombia', 'nequi', 'daviplata', 'davivienda', 'nubank', 'bbva', 'banco de bogot', 'bogot', 'itaú', 'itau', 'falabella', 'lulo', 'rappipay', 'movii', 'scotiabank', 'colpatria', 'av villas', 'popular', 'occidente']

/** "45.000", "45,000", "1.234.567", "45.000,50" → 45000 */
function parseAmount(raw: string): number | null {
  let s = raw.replace(/[^\d.,]/g, '').replace(/[.,]+$/, '')
  if (!s) return null
  // Decimales: un separador seguido de 1 o 2 dígitos al final
  s = s.replace(/[.,]\d{1,2}$/, '')
  const n = Number(s.replace(/[.,]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : null
}

const INCOME = /\b(recibiste|recibi[oó]|te\s+(?:enviaron|pagaron|consignaron|transfirieron)|abono|consignaci[oó]n|dep[oó]sito|pago\s+recibido|transferencia\s+recibida|te\s+lleg[oó])\b/i

const clean = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/[.,;:]+$/, '')
    .trim()
    .slice(0, 40)

/** Comprobantes (Nequi, Bancolombia…) traen etiquetas como "¿Para quién?" o "Beneficiario" en vez de una frase. */
const LABEL_END = String.raw`(?=\s+(?:¿|valor|monto|fecha|referencia|producto|cuenta|disponible|banco|n[uú]mero|celular|de\s+d[oó]nde|costo|comprobante|mensaje)|\s*$)`
const LABEL_TO = new RegExp(String.raw`(?:¿?\s*para\s+qui[eé]n\s*\??|nombre\s+del\s+beneficiario|beneficiari[oa]|destinatari[oa]|enviado\s+a)\s*:?\s*(.+?)${LABEL_END}`, 'i')
const LABEL_FROM = new RegExp(String.raw`(?:¿?\s*de\s+qui[eé]n\s*\??|remitente|enviado\s+por|ordenante)\s*:?\s*(.+?)${LABEL_END}`, 'i')

function readMerchant(text: string, type: 'income' | 'expense'): string | undefined {
  const labeled = text.match(type === 'income' ? LABEL_FROM : LABEL_TO)?.[1]
  if (labeled && !/^[\d$]/.test(labeled)) return clean(labeled)
  // Corta antes de "con tarjeta", "T.Cred", "*1234", una fecha o el final de la frase
  const stop = String.raw`(?=\s+(?:con|usando|en\s+tu|T\.?\s?(?:Cred|Deb)|tarjeta|cuenta|el\s+\d|\*|\d{1,2}[/-]\d{1,2})|[.,;]\s|\s*$)`
  const patterns = type === 'income' ? [new RegExp(String.raw`\bde\s+(.+?)${stop}`, 'i'), new RegExp(String.raw`\bpor\s+concepto\s+de\s+(.+?)${stop}`, 'i')] : [new RegExp(String.raw`\ben\s+(.+?)${stop}`, 'i'), new RegExp(String.raw`\ba\s+(?!tu\b|su\b)(.+?)${stop}`, 'i')]
  // El monto va antes del comercio: se busca solo después de la cifra
  const afterAmount = text.slice(Math.max(0, text.search(/\$/)))
  for (const re of patterns) {
    const m = afterAmount.replace(/^\$\s?[\d.,]+/, '').match(re)
    if (m?.[1] && !/^\d/.test(m[1])) return clean(m[1])
  }
  return undefined
}

export function parseBankMessage(input: string): ParsedMessage | null {
  const text = input.replace(/\s+/g, ' ').trim()
  if (!text) return null
  const money = text.match(/\$\s?([\d.,]+)/) ?? text.match(/\b(?:COP|por|valor(?:\s+\w+)?|cu[aá]nto\s*\??)\s*:?\s*\$?\s*(\d{1,3}(?:[.,]\d{3})+)/i)
  const amount = money ? parseAmount(money[1]) : null
  if (!amount) return null

  const type: ParsedMessage['type'] = INCOME.test(text) && !/\b(compra|compraste|pagaste)\b/i.test(text) ? 'income' : 'expense'
  const lower = text.toLowerCase()
  const bank = BANKS.find((b) => lower.includes(b)) ?? (/\bnu\b/.test(lower) ? 'nu' : undefined)
  return { type, amount, merchant: readMerchant(text, type), bank }
}

/* ───────────── Memoria de comercios: la próxima vez la categoría sale sola ───────────── */

const KEY = 'myfinance:merchant-cats'
const norm = (m: string) => m.toLowerCase().replace(/\s+/g, ' ').trim()

function readMap(): Record<string, string> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

export const learnedCategory = (merchant?: string) => (merchant ? readMap()[norm(merchant)] : undefined)

export function rememberMerchant(merchant: string | undefined, category: string) {
  if (!merchant?.trim()) return
  try {
    const map = readMap()
    map[norm(merchant)] = category
    // Se queda con los 200 más recientes
    const keys = Object.keys(map)
    for (const k of keys.slice(0, Math.max(0, keys.length - 200))) delete map[k]
    localStorage.setItem(KEY, JSON.stringify(map))
  } catch {
    /* sin almacenamiento: simplemente no se aprende */
  }
}
