import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'
import { addDoc, collection, doc, getDocs, getCountFromServer, setDoc, updateDoc, deleteDoc, getDoc, serverTimestamp, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'
import { app, db, ADMIN_EMAIL, dayKey } from '../js/fb.js'

const auth = getAuth(app)
const $ = (id) => document.getElementById(id)
const MAX_BYTES = 10 * 1024 * 1024
const CHUNK = 700_000 // caracteres base64 por documento (Firestore admite 1 MiB)
const nf = new Intl.NumberFormat('es-CO')
const addDays = (key, n) => dayKey(Date.parse(`${key}T12:00:00-05:00`) + n * 86_400_000)
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const ICONS = {
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
}
const icon = (n) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`

/* ───────── Acceso ───────── */
$('in').onclick = async () => {
  $('loginErr').hidden = true
  try {
    await signInWithPopup(auth, new GoogleAuthProvider())
  } catch (e) {
    $('loginErr').textContent =
      e?.code === 'auth/unauthorized-domain'
        ? 'Falta autorizar este dominio en Firebase → Authentication → Configuración → Dominios autorizados (myfinance-info.web.app).'
        : 'No se pudo iniciar sesión. Intenta de nuevo.'
    $('loginErr').hidden = false
  }
}
$('out').onclick = () => signOut(auth)

onAuthStateChanged(auth, (u) => {
  const ok = !!u && u.email === ADMIN_EMAIL && u.emailVerified
  $('login').hidden = ok
  $('app').hidden = !ok
  if (u && !ok) {
    $('loginErr').textContent = `${u.email} no es administrador.`
    $('loginErr').hidden = false
    signOut(auth)
  }
  if (ok) {
    $('who').textContent = u.email
    void loadData()
    void loadApk()
    void loadReviews()
    void loadHealth()
    void loadReleased()
    void loadPolls()
  }
})

/* ───────── Datos ───────── */
let data = null
let period = 14

async function count(q) {
  try {
    return (await getCountFromServer(q)).data().count
  } catch {
    return 0
  }
}

async function loadData() {
  $('kpis').innerHTML = Array.from({ length: 6 }, () => '<div class="kpi"><div class="skeleton" style="height:90px"></div></div>').join('')
  try {
    const days = new Map()
    const totals = { views: 0, apk: 0, web: 0 }
    ;(await getDocs(collection(db, 'siteDays'))).forEach((d) => {
      days.set(d.id, d.data())
      for (const k of Object.keys(totals)) totals[k] += d.data()[k] ?? 0
    })
    const users = collection(db, 'users')
    const [unique, accepted, android] = await Promise.all([
      count(collection(db, 'siteVisitors')),
      count(query(users, where('consentAt', '!=', null))),
      count(query(users, where('viaApk', '==', true))),
    ])
    data = { days, totals, unique, accepted, android }
    $('stamp').textContent = `Actualizado a las ${new Date().toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}`
    render()
  } catch {
    $('kpis').innerHTML = '<p class="err">No se pudieron cargar los datos. Revisa tu conexión y recarga.</p>'
  }
}

const sum = (field, from, n) => {
  let t = 0
  for (let i = 0; i < n; i++) t += data.days.get(addDays(dayKey(), -(from + i)))?.[field] ?? 0
  return t
}

function delta(now, before) {
  if (before === 0 && now === 0) return '<span class="delta flat">sin cambios</span>'
  if (before === 0) return '<span class="delta up">▲ nuevo</span>'
  const pct = Math.round(((now - before) / before) * 100)
  if (pct === 0) return '<span class="delta flat">igual</span>'
  return `<span class="delta ${pct > 0 ? 'up' : 'down'}">${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)} %</span>`
}

function render() {
  if (!data) return
  const n = period
  const cards = [
    ['eye', 'Visitas', sum('views', 0, n), sum('views', n, n), `En los últimos ${n} días`],
    ['download', 'Descargas del APK', sum('apk', 0, n), sum('apk', n, n), 'Veces que tocaron “Descargar”'],
    ['globe', 'Abrieron la app web', sum('web', 0, n), sum('web', n, n), 'Desde el botón de la web'],
    ['users', 'Personas distintas', data.unique, null, 'En toda la historia'],
    ['check', 'Aceptaron los términos', data.accepted, null, 'Cuentas creadas en total'],
    ['phone', 'Usan la app de Android', data.android, null, 'Cuentas que entran desde el APK'],
  ]
  $('kpis').innerHTML = cards
    .map(([ic, label, v, prev, hint]) => `<div class="kpi"><div class="ic">${icon(ic)}</div><div class="v">${nf.format(v)}${prev === null ? '' : delta(v, prev)}</div><div class="l">${label}</div><div class="h">${hint}</div></div>`)
    .join('')
  drawChart(n)
  drawFunnel()
}

/* ───────── Gráfica ───────── */
function drawChart(n) {
  const W = 700
  const H = 230
  const m = { l: 36, r: 10, t: 12, b: 26 }
  const today = dayKey()
  const series = Array.from({ length: n }, (_, i) => {
    const k = addDays(today, i - (n - 1))
    const d = data.days.get(k)
    return { k, v: d?.views ?? 0, a: d?.apk ?? 0 }
  })
  const max = Math.max(4, ...series.map((s) => Math.max(s.v, s.a)))
  const top = Math.ceil(max / 4) * 4
  const x = (i) => m.l + (i * (W - m.l - m.r)) / Math.max(1, n - 1)
  const y = (v) => H - m.b - (v / top) * (H - m.t - m.b)
  const line = (key) => series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s[key]).toFixed(1)}`).join(' ')
  const grid = [0, 1, 2, 3, 4]
    .map((t) => {
      const v = (top / 4) * t
      return `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${Math.round(v)}</text>`
    })
    .join('')
  const step = n <= 7 ? 1 : n <= 14 ? 2 : 5
  const labels = series
    .map((s, i) => (i % step === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--muted)">${s.k.slice(8)}/${s.k.slice(5, 7)}</text>` : ''))
    .join('')
  const dots = series.map((s, i) => `<circle cx="${x(i)}" cy="${y(s.v)}" r="3" fill="var(--brand)"/>`).join('')
  const empty = series.every((s) => s.v === 0 && s.a === 0)
  $('chart').innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitas y descargas por día">
      <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--brand)" stop-opacity=".35"/><stop offset="1" stop-color="var(--brand)" stop-opacity="0"/></linearGradient></defs>
      ${grid}${labels}
      <path d="${line('v')} L${x(n - 1)} ${y(0)} L${x(0)} ${y(0)} Z" fill="url(#g)"/>
      <path d="${line('v')}" fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${line('a')}" fill="none" stroke="var(--ok)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      <rect id="hit" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>
    </svg>
    <div class="tip" id="tip"></div>
    ${empty ? '<p class="sub" style="text-align:center;margin:6px 0 0">Todavía no hay visitas en este periodo.</p>' : ''}`
  const hit = $('hit')
  const tip = $('tip')
  const box = $('chart')
  const move = (ev) => {
    const r = hit.getBoundingClientRect()
    const i = Math.max(0, Math.min(n - 1, Math.round(((ev.clientX - r.left) / r.width) * (n - 1))))
    const s = series[i]
    tip.innerHTML = `<b>${s.k.slice(8)}/${s.k.slice(5, 7)}</b> · ${s.v} visitas · ${s.a} descargas`
    const b = box.getBoundingClientRect()
    tip.style.left = `${(x(i) / W) * b.width}px`
    tip.style.top = `${(y(Math.max(s.v, s.a)) / H) * b.height}px`
    tip.style.opacity = 1
  }
  hit.addEventListener('pointermove', move)
  hit.addEventListener('pointerdown', move)
  hit.addEventListener('pointerleave', () => (tip.style.opacity = 0))
}

/* ───────── Camino de una persona ───────── */
function drawFunnel() {
  const { totals, accepted, android } = data
  const visits = Math.max(totals.views, 1)
  const stepped = totals.apk + totals.web
  const rows = [
    ['Visitaron la web', totals.views, 100, 'Todas las visitas registradas.'],
    ['Dieron el paso', stepped, (stepped / visits) * 100, 'Descargaron el APK o abrieron la app web.'],
    ['Crearon su cuenta y aceptaron los términos', accepted, (accepted / visits) * 100, 'Incluye a quienes llegaron por otros medios.'],
    ['Usan la app de Android', android, accepted > 0 ? (android / accepted) * 100 : 0, 'Del total de cuentas, las que entran desde el APK.'],
  ]
  $('funnel').innerHTML = rows
    .map(
      ([label, v, pct, hint], i) =>
        `<div class="step"><div class="row"><span>${esc(label)}</span><span>${nf.format(v)}${i ? ` · ${Math.round(Math.min(pct, 100))} %` : ''}</span></div><div class="track" role="progressbar" aria-valuenow="${Math.round(Math.min(pct, 100))}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${Math.max(2, Math.min(pct, 100))}%"></i></div><small>${esc(hint)}</small></div>`,
    )
    .join('')
}

document.querySelectorAll('.seg button').forEach((b) =>
  b.addEventListener('click', () => {
    period = Number(b.dataset.days)
    document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    render()
  }),
)

/* ───────── APK ───────── */
let current = null
const nextVersion = (v) => {
  const p = String(v ?? '').split('.').map(Number)
  if (p.length === 3 && p.every(Number.isFinite)) return `${p[0]}.${p[1] + 1}.0`
  return '1.0.0'
}

async function loadApk() {
  const s = await getDoc(doc(db, 'siteApk', 'current'))
  current = s.exists() ? s.data() : null
  $('del').hidden = !current
  $('ping').hidden = !current
  $('apkBadge').textContent = current ? 'Publicado' : 'Sin publicar'
  $('apkBadge').className = `badge ${current ? 'on' : 'off'}`
  $('apkInfo').textContent = current ? `La versión ${current.version} está disponible para descargar en la web.` : 'Todavía no hay un APK. La web muestra “próximamente”.'
  $('apkFacts').hidden = !current
  if (current) {
    const when = current.updatedAt?.toDate?.().toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) ?? '—'
    $('apkFacts').innerHTML = [
      ['Versión', current.version],
      ['Tamaño', `${(current.size / 1048576).toFixed(2)} MB`],
      ['Subido', when],
      ['Huella', `${String(current.sha256).slice(0, 16)}…`],
    ]
      .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
      .join('')
  }
  if (!$('ver').value) $('ver').value = nextVersion(current?.version)
}

/** Deja un aviso push para todos en la bandeja (outbox): el envío lo hace el servicio de correos en su próxima vuelta. */
async function notifyAll(version) {
  await addDoc(collection(db, 'outbox'), {
    channel: 'push',
    subject: 'Hay una versión nueva de Myfinance para Android',
    body: `Descarga la ${version} desde la página de Myfinance e instálala encima: trae mejoras.`,
    audience: 'all',
    status: 'pending',
    createdAt: serverTimestamp(),
  })
}

const msg = (t, cls = '') => {
  $('apkMsg').textContent = t
  $('apkMsg').className = `msg ${cls}`
}

function showFile() {
  const f = $('file').files[0]
  $('dropTitle').textContent = f ? f.name : 'Elige o arrastra el archivo .apk'
  $('dropHint').textContent = f ? `${(f.size / 1048576).toFixed(2)} MB` : 'Máximo 10 MB. Está en la carpeta android del proyecto.'
}
$('file').addEventListener('change', showFile)
const drop = $('drop')
drop.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), $('file').click()))
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => (e.preventDefault(), drop.classList.add('over')))
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'))
drop.addEventListener('drop', (e) => {
  e.preventDefault()
  const f = e.dataTransfer?.files?.[0]
  if (!f) return
  const dt = new DataTransfer()
  dt.items.add(f)
  $('file').files = dt.files
  showFile()
})

const toB64 = (bytes) => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

async function removeParts(meta) {
  for (let n = 0; n < meta.parts; n++) await deleteDoc(doc(db, 'siteApkParts', `apk-${meta.id}-${n}`))
}

$('up').onclick = async () => {
  const f = $('file').files[0]
  const version = $('ver').value.trim()
  if (!f) return msg('Elige el archivo .apk.', 'err')
  if (!/^[0-9A-Za-z.-]{1,20}$/.test(version)) return msg('Escribe la versión, por ejemplo 1.1.0.', 'err')
  if (!f.name.toLowerCase().endsWith('.apk')) return msg('El archivo debe terminar en .apk.', 'err')
  if (f.size > MAX_BYTES) return msg('El archivo pesa más de 10 MB.', 'err')
  $('up').disabled = true
  $('prog').hidden = false
  $('prog').value = 0
  try {
    const bytes = new Uint8Array(await f.arrayBuffer())
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('')
    const text = toB64(bytes)
    const parts = Math.ceil(text.length / CHUNK)
    const id = Date.now().toString(36)
    for (let n = 0; n < parts; n++) {
      await setDoc(doc(db, 'siteApkParts', `apk-${id}-${n}`), { n, data: text.slice(n * CHUNK, (n + 1) * CHUNK) })
      $('prog').value = (n + 1) / parts
      msg(`Subiendo parte ${n + 1} de ${parts}…`)
    }
    const old = current
    await setDoc(doc(db, 'siteApk', 'current'), { id, version, size: f.size, parts, sha256: hash, updatedAt: serverTimestamp() })
    if (old) await removeParts(old).catch(() => {})
    let note = ''
    if ($('notify').checked) {
      try {
        await notifyAll(version)
        note = ' Dejé el aviso para todos: sale en la próxima vuelta del servicio de avisos (hasta unos 15 minutos).'
      } catch {
        note = ' No pude dejar el aviso para todos: usa “Avisar ahora”.'
      }
    }
    msg(`Listo: la versión ${version} ya se puede descargar desde la web.${note}`, 'ok')
    $('file').value = ''
    $('ver').value = ''
    showFile()
    await loadApk()
  } catch {
    msg('No se pudo subir. Revisa tu conexión e intenta de nuevo.', 'err')
  }
  $('up').disabled = false
  $('prog').hidden = true
}

$('ping').onclick = async () => {
  if (!current || !confirm(`¿Avisar a todos que está disponible la versión ${current.version}?`)) return
  try {
    await notifyAll(current.version)
    msg('Listo: el aviso sale en la próxima vuelta del servicio de avisos (hasta unos 15 minutos).', 'ok')
  } catch {
    msg('No se pudo dejar el aviso.', 'err')
  }
}

$('del').onclick = async () => {
  if (!current || !confirm('¿Quitar el APK? La web volverá a mostrar “próximamente”.')) return
  try {
    await deleteDoc(doc(db, 'siteApk', 'current'))
    await removeParts(current)
    msg('APK quitado.', 'ok')
    await loadApk()
  } catch {
    msg('No se pudo quitar.', 'err')
  }
}

/* ───────── Retención y errores ───────── */
const DAY_MS = 86_400_000
const when = (ts) => (ts?.toMillis ? new Date(ts.toMillis()).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')

/** De quienes se registraron hace ≥ n días, qué parte abrió la app n días o más después de registrarse (aproximación: usa la última vez que abrieron). */
export function retentionOf(users, now, n) {
  const eligible = users.filter((u) => u.createdAt && now - u.createdAt >= n * DAY_MS)
  const kept = eligible.filter((u) => u.lastSeen && u.lastSeen - u.createdAt >= n * DAY_MS)
  return { eligible: eligible.length, kept: kept.length, pct: eligible.length ? Math.round((kept.length / eligible.length) * 100) : null }
}

async function loadHealth() {
  try {
    const users = (await getDocs(collection(db, 'users'))).docs.map((d) => ({ createdAt: d.data().createdAt?.toMillis?.() ?? null, lastSeen: d.data().lastSeen?.toMillis?.() ?? null }))
    const now = Date.now()
    $('retention').innerHTML =
      users.length === 0
        ? 'Todavía no hay personas registradas.'
        : [1, 7, 30]
            .map((n) => {
              const r = retentionOf(users, now, n)
              const txt = r.pct === null ? 'sin datos todavía' : `${r.pct} % (${r.kept} de ${r.eligible})`
              return `<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line)"><span>Siguen al día ${n}</span><b style="color:var(--text)">${txt}</b></div>`
            })
            .join('')
  } catch {
    $('retention').textContent = 'No se pudo cargar la retención.'
  }
  try {
    const rows = (await getDocs(collection(db, 'appErrors'))).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, z) => (z.at?.toMillis?.() ?? 0) - (a.at?.toMillis?.() ?? 0))
    $('clearErrors').hidden = rows.length === 0
    if (!rows.length) {
      $('errorsBox').textContent = 'Sin errores registrados.'
      return
    }
    const groups = new Map()
    for (const r of rows) {
      const key = `${r.msg}|${r.where}`
      const g = groups.get(key) ?? { msg: r.msg, where: r.where, via: new Set(), builds: new Set(), n: 0, last: r.at }
      g.n++
      g.via.add(r.via)
      g.builds.add(r.v)
      groups.set(key, g)
    }
    $('errorsBox').innerHTML = [...groups.values()]
      .sort((a, z) => z.n - a.n)
      .slice(0, 20)
      .map((g) => `<div style="padding:8px 0;border-top:1px solid var(--line)"><b style="color:var(--text)">${g.n}×</b> ${esc(g.msg)}<div class="sub" style="margin:2px 0 0">Pantalla ${esc(g.where)} · ${[...g.via].join('/')} · versión ${esc([...g.builds].join(', '))} · último ${when(g.last)}</div></div>`)
      .join('')
  } catch {
    $('errorsBox').textContent = 'No se pudieron cargar los errores.'
  }
}

$('clearErrors').onclick = async () => {
  if (!confirm('¿Borrar todos los errores registrados?')) return
  try {
    for (const d of (await getDocs(collection(db, 'appErrors'))).docs) await deleteDoc(d.ref)
    await loadHealth()
  } catch {
    alert('No se pudo borrar.')
  }
}

/* ───────── Encuestas de un toque ───────── */
const POLL_Q = {
  helps: '¿Te ha ayudado a entender mejor tu plata?',
  easy: '¿Te resulta fácil anotar tus gastos?',
  recommend: '¿Se la recomendarías a un amigo?',
  titi: '¿Te gusta Tití, la mascota?',
  path: '¿Te sirve la ruta de cada día?',
  debts: '¿Te sirve saber cuánto apartar para deudas?',
  emails: '¿Te gustan los correos con gráficos?',
}

async function loadPolls() {
  const box = $('polls')
  try {
    const by = new Map()
    for (const d of (await getDocs(collection(db, 'polls'))).docs) {
      const { poll, value } = d.data()
      const g = by.get(poll) ?? { yes: 0, mid: 0, no: 0, n: 0 }
      if (value in g) g[value]++
      g.n++
      by.set(poll, g)
    }
    const order = Object.keys(POLL_Q)
    const rows = [...by.entries()].sort((a, z) => (order.indexOf(a[0]) + 99) % 99 - (order.indexOf(z[0]) + 99) % 99)
    if (!rows.length) {
      box.innerHTML = '<p class="sub">Todavía nadie ha contestado. La primera pregunta le sale a quien ya lleva 3 días de uso.</p>'
      return
    }
    const seg = (n, total, color) => (n ? `<div style="width:${(n / total) * 100}%;background:${color}" title="${n}"></div>` : '')
    box.innerHTML = rows
      .map(([id, g]) => {
        const pct = Math.round((g.yes / g.n) * 100)
        return `<div class="card"><b>${esc(POLL_Q[id] ?? id)}</b>
          <p class="sub" style="margin:2px 0 8px">${g.n} respuesta(s) · ${pct}% dijo que sí${g.n < 5 ? ' · aún no se publica en la web (faltan ' + (5 - g.n) + ')' : ' · ya se publica en la web'}</p>
          <div style="display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--line)">${seg(g.yes, g.n, 'var(--ok)')}${seg(g.mid, g.n, 'var(--warn)')}${seg(g.no, g.n, 'var(--bad)')}</div>
          <p class="sub" style="margin:6px 0 0">Sí ${g.yes} · Más o menos ${g.mid} · No ${g.no}</p></div>`
      })
      .join('')
  } catch {
    box.innerHTML = '<p class="sub">No se pudieron cargar las encuestas.</p>'
  }
}

/* ───────── Cupos liberados por inactividad ───────── */
async function loadReleased() {
  const box = $('released')
  try {
    const rows = (await getDocs(collection(db, 'released'))).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, z) => (z.releasedAt?.toMillis?.() ?? 0) - (a.releasedAt?.toMillis?.() ?? 0))
    const waiting = (await getCountFromServer(collection(db, 'waitlist'))).data().count
    if (!rows.length) {
      box.innerHTML = `<p class="sub">Todavía no se ha liberado ningún cupo. Hay ${waiting} persona(s) en la lista de espera.</p>`
      return
    }
    box.innerHTML =
      `<p class="sub" style="margin:0">Lista de espera: <b>${waiting}</b> persona(s).</p>` +
      rows
        .map(
          (r) => `<div class="card" data-id="${esc(r.id)}">
            <span class="badge ${r.seatGiven ? 'on' : 'off'}">${r.seatGiven ? 'Cupo ya dado' : 'Cupo por dar'}</span>
            <p style="margin:8px 0 2px"><b>${esc(r.name || r.email)}</b> · ${esc(r.email)}</p>
            <p class="sub" style="margin:0">${r.idle} días sin entrar · liberado ${when(r.releasedAt)}</p>
            ${r.seatGiven ? '' : '<div class="actions"><button class="btn primary" data-give>Dar este cupo</button></div>'}
          </div>`,
        )
        .join('')
  } catch {
    box.innerHTML = '<p class="sub">No se pudieron cargar los cupos.</p>'
  }
}

$('released').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-give]')
  const id = btn?.closest('[data-id]')?.dataset.id
  if (!btn || !id) return
  if (!confirm('¿Dar este cupo? Quedará disponible para que entre otra persona (baja en 1 los cupos usados).')) return
  try {
    const spots = await getDoc(doc(db, 'config', 'spots'))
    if (spots.exists() && (spots.data().used ?? 0) > 0) await updateDoc(doc(db, 'config', 'spots'), { used: spots.data().used - 1 })
    await updateDoc(doc(db, 'released', id), { seatGiven: true, givenAt: serverTimestamp() })
    await loadReleased()
  } catch {
    alert('No se pudo dar el cupo.')
  }
})

/* ───────── Reseñas: aprobar, ocultar, borrar ───────── */
const RV_STATE = { pending: ['Por revisar', 'off'], approved: ['En la web', 'on'], hidden: ['Oculta', 'off'] }
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n)

async function loadReviews() {
  const box = $('rvAdmin')
  try {
    const rows = (await getDocs(collection(db, 'reviews'))).docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, z) => (z.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
    const avg = rows.length ? rows.reduce((s, r) => s + r.stars, 0) / rows.length : 0
    $('rvSummary').textContent = rows.length ? `${rows.length} reseñas · promedio ${avg.toFixed(1).replace('.', ',')} de 5 · ${rows.filter((r) => r.status === 'pending').length} por revisar` : ''
    if (!rows.length) {
      box.innerHTML = '<p class="sub">Todavía no hay reseñas. La app invita a opinar a quien lleva 5 días o más.</p>'
      return
    }
    box.innerHTML = rows
      .map((r) => {
        const [label, cls] = RV_STATE[r.status] ?? RV_STATE.pending
        const publicTxt = r.publicOk ? 'Dejó que se publique' : 'NO dejó publicar (solo para ti)'
        const canShow = r.publicOk && r.status !== 'approved'
        return `<div class="card" data-id="${esc(r.id)}">
          <span class="badge ${cls}">${label}</span>
          <b style="margin-left:8px;color:#f5b301;letter-spacing:2px">${stars(r.stars)}</b>
          <p style="margin:8px 0 4px">${r.text ? esc(r.text) : '<i>(sin texto)</i>'}</p>
          <p class="sub" style="margin:0">${esc(r.name)} · ${publicTxt}</p>
          <div class="actions">
            ${canShow ? '<button class="btn primary" data-act="approved">Mostrar en la web</button>' : ''}
            ${r.status === 'approved' ? '<button class="btn" data-act="hidden">Ocultar</button>' : ''}
            <button class="btn danger" data-act="delete">Borrar</button>
          </div>
        </div>`
      })
      .join('')
  } catch {
    box.innerHTML = '<p class="sub">No se pudieron cargar las reseñas.</p>'
  }
}

$('rvAdmin').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]')
  const id = btn?.closest('[data-id]')?.dataset.id
  if (!btn || !id) return
  try {
    if (btn.dataset.act === 'delete') {
      if (!confirm('¿Borrar esta reseña para siempre?')) return
      await deleteDoc(doc(db, 'reviews', id))
    } else {
      await updateDoc(doc(db, 'reviews', id), { status: btn.dataset.act })
    }
    await loadReviews()
  } catch {
    alert('No se pudo guardar el cambio.')
  }
})

/* Resalta la sección visible en la barra lateral */
const links = [...document.querySelectorAll('.nav a')]
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`))
  },
  { rootMargin: '-30% 0px -60% 0px' },
)
document.querySelectorAll('main section').forEach((s) => io.observe(s))

/* Si algo falla al cargar, que se vea el motivo en vez de una pantalla vacía */
const fail = (e) => {
  let box = document.getElementById('fatal')
  if (!box) {
    box = document.createElement('div')
    box.id = 'fatal'
    box.setAttribute('role', 'alert')
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99;background:#3a1218;color:#ffd7dc;border:1px solid #ff6b7a;border-radius:12px;padding:12px 14px;font:14px system-ui'
    document.body.append(box)
  }
  box.textContent = `Algo falló en el panel: ${e?.message ?? e}. Recarga con Ctrl + Shift + R.`
}
window.addEventListener('error', (ev) => fail(ev.error ?? ev.message))
window.addEventListener('unhandledrejection', (ev) => fail(ev.reason))
