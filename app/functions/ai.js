/**
 * Myfinance — Coach con IA.
 *
 * NO está desplegada: necesita el plan Blaze de Firebase y una clave de Anthropic guardada como secreto:
 *   npx firebase-tools functions:secrets:set ANTHROPIC_API_KEY --project myfinance-gr23
 *   npx firebase-tools deploy --only functions:aiCoach --project myfinance-gr23
 *
 * Recibe un RESUMEN (totales por categoría, ingresos, gastos, metas en porcentaje), nunca movimientos sueltos,
 * notas, lugares ni fotos. Solo responde a personas con acceso (members) o al admin, y limita el uso diario.
 */
const { onCall, HttpsError } = require('firebase-functions/v2/https')
const { defineSecret } = require('firebase-functions/params')
const logger = require('firebase-functions/logger')
const admin = require('firebase-admin')

const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY')
const ADMIN_EMAIL = 'grubiano23@gmail.com'
const MODEL = 'claude-haiku-5-5'
const DAILY_LIMIT = 5
const TZ = 'America/Bogota'

const SYSTEM = `Eres "Rufo", un coach de educación financiera para jóvenes colombianos de 18 a 30 años. Hablas en español colombiano, cercano y con buena energía, sin regaños ni lenguaje de banco.
Recibes un resumen de las finanzas del mes de la persona. Reglas:
- Usa SOLO los números que te doy; no inventes cifras ni supuestos sobre su vida.
- Da de 3 a 5 consejos concretos y accionables, en viñetas cortas, empezando por lo que más impacto tenga.
- Si hay forma de recortar, di cuánto ahorraría (con sus números). Respeta que gastos fijos como arriendo o servicios casi no se recortan.
- Si el ingreso es variable o informal, sugiere repartir por porcentajes cada vez que le entre plata.
- Cierra con un reto pequeño para esta semana.
- Es educación financiera general: NO recomiendes productos de inversión, acciones, criptomonedas ni entidades específicas, ni prometas rendimientos.
- Máximo 160 palabras. Sin encabezados.`

const num = (v, max = 1e12) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-max, Math.min(max, Math.round(v))) : null)
const str = (v, n = 40) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').slice(0, n) : '')

/** Solo pasa a la IA lo que esperamos, con límites de tamaño. */
function cleanSummary(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  const cats = Array.isArray(s.categories) ? s.categories.slice(0, 8) : []
  return {
    profession: str(s.profession, 30),
    income: num(s.income),
    expense: num(s.expense),
    savingsRate: num(s.savingsRate, 100),
    projectedBalance: num(s.projectedBalance),
    daysLeft: num(s.daysLeft, 31),
    perDay: num(s.perDay),
    score: num(s.score, 100),
    streak: num(s.streak, 10000),
    goalsPct: num(s.goalsPct, 100),
    debtInstallmentsPct: num(s.debtInstallmentsPct, 1000),
    categories: cats.map((c) => ({ name: str(c && c.name, 30), amount: num(c && c.amount), prev: num(c && c.prev) })),
    notes: (Array.isArray(s.notes) ? s.notes.slice(0, 6) : []).map((n) => str(n, 120)),
  }
}

exports.aiCoach = onCall({ region: 'southamerica-east1', secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 40, maxInstances: 5 }, async (req) => {
  const uid = req.auth && req.auth.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Inicia sesión para usar el Coach con IA.')

  const db = admin.firestore()
  const isAdmin = req.auth.token.email_verified === true && req.auth.token.email === ADMIN_EMAIL
  if (!isAdmin && !(await db.doc(`members/${uid}`).get()).exists) throw new HttpsError('permission-denied', 'Esta función es solo para quienes tienen acceso a Myfinance.')

  // Límite diario por persona (cuida el costo)
  const day = new Date().toLocaleDateString('en-CA', { timeZone: TZ })
  const usageRef = db.doc(`aiUsage/${uid}`)
  await db.runTransaction(async (tx) => {
    const cur = await tx.get(usageRef)
    const data = cur.exists ? cur.data() : {}
    const count = data.day === day ? data.count || 0 : 0
    if (count >= DAILY_LIMIT) throw new HttpsError('resource-exhausted', `Ya usaste tus ${DAILY_LIMIT} consejos de IA de hoy. Vuelve mañana.`)
    tx.set(usageRef, { day, count: count + 1 })
  })

  const summary = cleanSummary(req.data && req.data.summary)
  if (summary.income === null && summary.expense === null) throw new HttpsError('invalid-argument', 'Falta el resumen del mes.')

  let res
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_API_KEY.value(), 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 600,
        system: SYSTEM,
        messages: [{ role: 'user', content: `Este es el resumen del mes (COP). Dame tus consejos.\n${JSON.stringify(summary)}` }],
      }),
    })
  } catch (e) {
    logger.error('anthropic fetch', e)
    throw new HttpsError('unavailable', 'No se pudo contactar a la IA. Intenta de nuevo.')
  }
  if (!res.ok) {
    logger.error('anthropic status', res.status, await res.text().catch(() => ''))
    throw new HttpsError('unavailable', 'La IA no pudo responder ahora. Intenta de nuevo en un rato.')
  }
  const body = await res.json()
  const text = (body.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
  if (!text) throw new HttpsError('unavailable', 'La IA no devolvió respuesta.')
  return { text }
})
