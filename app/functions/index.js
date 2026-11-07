/**
 * Myfinance — correos: bienvenida, aviso al admin y recordatorios (mañana, tarde y noche).
 *
 * NO está desplegada: Cloud Functions exige el plan Blaze de Firebase (con tarjeta; el uso de Myfinance
 * cabe de sobra en la capa gratuita) y una cuenta en Brevo para enviar. Pasos en el README.
 *
 * Lee solo `notify` (lo que cada persona dejó si activó los recordatorios) y escucha `members` para dar
 * la bienvenida. Nunca toca los respaldos.
 */
const { onSchedule } = require('firebase-functions/v2/scheduler')
const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const { defineSecret, defineString } = require('firebase-functions/params')
const logger = require('firebase-functions/logger')
const admin = require('firebase-admin')

admin.initializeApp()

const BREVO_API_KEY = defineSecret('BREVO_API_KEY')
// Correo remitente ya verificado en Brevo (por ejemplo, el tuyo)
const SENDER_EMAIL = defineString('SENDER_EMAIL')
// A este correo llega el aviso de "se unió un amigo nuevo"
const ADMIN_EMAIL = defineString('ADMIN_EMAIL', { default: 'grubiano23@gmail.com' })

const APP_URL = 'https://myfinance-gr23.web.app'
const TZ = 'America/Bogota'
const STALE_AFTER_MS = 14 * 24 * 60 * 60 * 1000
const SCHEDULER = { timeZone: TZ, region: 'southamerica-east1', secrets: [BREVO_API_KEY] }

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const dayKey = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ })
const firstName = (n) => esc(String(n || 'amigo').trim().split(/\s+/)[0])

function layout(inner) {
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#111">
    <h2 style="color:#e5253b;margin:0 0 4px">Myfinance</h2>
    ${inner}
    <p style="margin:20px 0"><a href="${APP_URL}" style="background:#e5253b;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Abrir Myfinance</a></p>
    <p style="color:#888;font-size:12px">Puedes apagar estos correos en Más → Ajustes → Recordatorios por correo.</p>
  </div>`
}

function pendingRows(items) {
  const rows = items
    .map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #eee"><b style="color:${i.level === 'late' ? '#d62839' : '#b36b00'}">${esc(i.title)}</b><br><span style="color:#666;font-size:13px">${esc(i.detail)}</span></td></tr>`)
    .join('')
  return rows ? `<table style="width:100%;border-collapse:collapse;margin-top:12px">${rows}</table>` : ''
}

async function sendMail(to, name, subject, html) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY.value(), 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: 'Myfinance', email: SENDER_EMAIL.value() }, to: [{ email: to, name: name || undefined }], subject, htmlContent: html }),
  })
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`)
}

/* ───────────── Bienvenida: cuando alguien canjea su invitación ───────────── */
exports.welcome = onDocumentCreated(
  // La base está en nam5, cuyas funciones viven en us-central1
  { document: 'members/{uid}', region: 'us-central1', secrets: [BREVO_API_KEY] },
  async (event) => {
    const m = event.data?.data()
    if (!m?.email) return
    const name = firstName(m.name)
    try {
      await sendMail(
        m.email,
        m.name,
        '¡Bienvenido a Myfinance!',
        layout(`<p style="margin:0 0 12px">Hola ${name}, ya eres parte de Myfinance. 🎉</p>
          <p style="margin:0 0 8px">Para empezar con el pie derecho:</p>
          <ol style="margin:0;padding-left:20px;line-height:1.7">
            <li>Registra tus movimientos del día (toma 10 segundos).</li>
            <li>Ponle un tope a tus gastos en <b>Presupuesto</b>.</li>
            <li>Crea una meta de ahorro y mira cómo crece.</li>
          </ol>
          <p style="margin:12px 0 0;color:#666;font-size:13px">Tip: instálala en tu celular desde el menú del navegador → "Agregar a pantalla de inicio".</p>`),
      )
      await sendMail(ADMIN_EMAIL.value(), 'Admin', `Myfinance: se unió ${m.name || m.email}`, layout(`<p>${esc(m.name || '')} (${esc(m.email)}) acaba de entrar con su código de invitación.</p>`))
    } catch (e) {
      logger.error('No se pudo enviar la bienvenida', { uid: event.params.uid, error: String(e) })
    }
  },
)

/* ───────────── Recordatorios: 8:00, 14:00 y 20:00 ───────────── */
const SLOTS = {
  morning: {
    // Pendientes del día; si no hay, un empujón suave
    skipIfRegistered: false,
    build(name, items) {
      const urgent = items.filter((i) => i.level === 'late').length
      const subject = items.length
        ? urgent ? `Myfinance: ${urgent} pendiente${urgent > 1 ? 's' : ''} vencido${urgent > 1 ? 's' : ''}` : `Myfinance: tienes ${items.length} pendiente${items.length > 1 ? 's' : ''}`
        : 'Buenos días: ¿qué vas a registrar hoy?'
      const body = items.length
        ? `<p style="margin:0 0 4px">Buenos días ${name}, esto es lo que necesita tu atención hoy:</p>${pendingRows(items)}`
        : `<p style="margin:0">Buenos días ${name} ☀️ Un buen día empieza sabiendo cuánto tienes. Anota lo de ayer que se te haya quedado por fuera.</p>`
      return { subject, html: layout(body) }
    },
  },
  afternoon: {
    skipIfRegistered: true,
    build(name) {
      return {
        subject: '¿Ya anotaste tus gastos de hoy?',
        html: layout(`<p style="margin:0">Hola ${name}, todavía no has registrado nada hoy. Anotar el almuerzo y el transporte toma 10 segundos y mantiene tus cuentas claras. 💪</p>`),
      }
    },
  },
  night: {
    skipIfRegistered: true,
    build(name) {
      return {
        subject: 'Cierra tu día en Myfinance 🌙',
        html: layout(`<p style="margin:0">${name}, no dejes que se te olvide: registra lo que gastaste o ganaste hoy antes de dormir. Mañana ya no te acordarás de los detalles.</p>`),
      }
    },
  },
}

async function runSlot(slot) {
  const cfg = SLOTS[slot]
  const db = admin.firestore()
  const snap = await db.collection('notify').where('enabled', '==', true).get()
  const today = dayKey(Date.now())
  let sent = 0

  for (const doc of snap.docs) {
    const d = doc.data()
    const updated = d.updatedAt?.toMillis?.() ?? 0
    // Sin correo, ya enviado este turno hoy, o la app lleva más de 2 semanas sin abrirse (no insistimos)
    if (!d.email || d.sent?.[slot] === today || Date.now() - updated > STALE_AFTER_MS) continue
    if (cfg.skipIfRegistered && d.lastTxAt && dayKey(d.lastTxAt) === today) continue
    const items = Array.isArray(d.items) ? d.items : []
    try {
      const { subject, html } = cfg.build(firstName(d.name), items)
      await sendMail(d.email, d.name, subject, html)
      await doc.ref.set({ sent: { [slot]: today } }, { merge: true })
      sent++
    } catch (e) {
      logger.error('No se pudo enviar el recordatorio', { uid: doc.id, slot, error: String(e) })
    }
  }
  logger.info(`Recordatorio ${slot}: ${sent} correo(s) enviados de ${snap.size} activados`)
}

exports.remindMorning = onSchedule({ ...SCHEDULER, schedule: 'every day 08:00' }, () => runSlot('morning'))
exports.remindAfternoon = onSchedule({ ...SCHEDULER, schedule: 'every day 14:00' }, () => runSlot('afternoon'))
exports.remindNight = onSchedule({ ...SCHEDULER, schedule: 'every day 20:00' }, () => runSlot('night'))

// Coach con IA (necesita la clave ANTHROPIC_API_KEY; ver ai.js)
exports.aiCoach = require('./ai').aiCoach
