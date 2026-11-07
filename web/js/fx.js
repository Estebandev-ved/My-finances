// Capa interactiva de la web informativa: fondo vivo, demo jugable y minijuegos.
// Todo es local y de ejemplo: no pide datos, no guarda nada y no llama a ningún servidor.
const $ = (id) => document.getElementById(id)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const fine = matchMedia('(pointer: fine)').matches
const money = (n) => '$ ' + Math.round(n).toLocaleString('es-CO')

/* ---------- Monedas de fondo (se apartan del cursor; clic = lluvia de monedas) ---------- */
const cv = $('fxcanvas')
const ctx = cv && !calm ? cv.getContext('2d') : null
const coins = []
let W = 0
let H = 0
const mouse = { x: -999, y: -999 }
function size() {
  const d = Math.min(devicePixelRatio || 1, 2)
  W = innerWidth
  H = innerHeight
  cv.width = W * d
  cv.height = H * d
  ctx.setTransform(d, 0, 0, d, 0, 0)
}
const tones = ['#5cc4b2', '#e3b341', '#5fd3a5']
function spawn(x, y, burst) {
  coins.push({
    x, y,
    r: burst ? 5 + Math.random() * 5 : 2 + Math.random() * 4,
    vx: burst ? (Math.random() - 0.5) * 7 : (Math.random() - 0.5) * 0.3,
    vy: burst ? -3 - Math.random() * 5 : -0.15 - Math.random() * 0.4,
    t: tones[(Math.random() * tones.length) | 0],
    life: burst ? 90 : Infinity,
    ph: Math.random() * 6.28,
    burst,
  })
}
if (ctx) {
  size()
  addEventListener('resize', size)
  const nodes = Array.from({ length: Math.min(70, Math.round((W * H) / 22000)) }, () => ({
    x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, r: 1.2 + Math.random() * 1.8,
  }))
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY }, { passive: true })
  addEventListener('pointerleave', () => { mouse.x = mouse.y = -999 })
  const tick = () => {
    if (!document.hidden) {
      ctx.clearRect(0, 0, W, H)
      for (const n of nodes) {
        n.x += n.vx
        n.y += n.vy
        if (n.x < 0 || n.x > W) n.vx *= -1
        if (n.y < 0 || n.y > H) n.vy *= -1
      }
      const all = mouse.x > -900 ? [...nodes, { x: mouse.x, y: mouse.y, r: 3, m: true }] : nodes
      ctx.lineWidth = 1
      for (let i = 0; i < all.length; i++) {
        const a = all[i]
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          const max = a.m || b.m ? 170 : 125
          if (d < max) {
            ctx.globalAlpha = (1 - d / max) * (a.m || b.m ? 0.9 : 0.6)
            ctx.strokeStyle = a.m || b.m ? '#e3b341' : '#5cc4b2'
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }
      ctx.fillStyle = '#5fd3a5'
      for (const n of nodes) {
        ctx.globalAlpha = 0.95
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r, 0, 6.283)
        ctx.fill()
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i]
        const dx = c.x - mouse.x
        const dy = c.y - mouse.y
        const d2 = dx * dx + dy * dy
        if (d2 < 14400 && !c.burst) {
          const f = (1 - Math.sqrt(d2) / 120) * 1.6
          c.vx += (dx / (Math.sqrt(d2) || 1)) * f * 0.3
          c.vy += (dy / (Math.sqrt(d2) || 1)) * f * 0.3
        }
        c.x += c.vx + Math.sin(c.ph += 0.01) * 0.2
        c.y += c.vy
        if (c.burst) c.vy += 0.22
        else {
          c.vx *= 0.97
          c.vy = c.vy * 0.97 + (-0.25 - c.vy) * 0.01
        }
        if (c.burst && --c.life <= 0) { coins.splice(i, 1); continue }
        if (!c.burst) {
          if (c.y < -10) c.y = H + 10
          if (c.x < -10) c.x = W + 10
          if (c.x > W + 10) c.x = -10
        }
        ctx.globalAlpha = c.burst ? Math.min(1, c.life / 30) : 0.55
        ctx.fillStyle = c.t
        ctx.beginPath()
        ctx.ellipse(c.x, c.y, c.r, c.r * Math.abs(Math.cos(c.ph)) * 0.6 + c.r * 0.4, 0, 0, 6.283)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    requestAnimationFrame(tick)
  }
  tick()
}
const burst = (x, y, n = 18) => { if (ctx) for (let i = 0; i < n; i++) spawn(x, y, true) }
addEventListener('click', (e) => {
  if (e.target.closest('a,button,input,label,summary,details,.card')) return
  burst(e.clientX, e.clientY, 12)
})

/* ---------- Aparecer al hacer scroll, brillo que sigue al cursor, marquesina ---------- */
const io = 'IntersectionObserver' in window && !calm
  ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.12 })
  : null
document.querySelectorAll('section.block h2, section.block .intro, .grid > .card, .steps li, .shot, details').forEach((el, i) => {
  if (!io) return
  el.classList.add('reveal')
  el.style.transitionDelay = `${(i % 3) * 70}ms`
  io.observe(el)
})
document.querySelectorAll('#labGoal, #labSplit').forEach((el) => io ? io.observe(el) : el.classList.add('in'))
document.addEventListener('pointermove', (e) => {
  const t = e.target.closest?.('.card, .steps li')
  if (!t) return
  const r = t.getBoundingClientRect()
  t.style.setProperty('--mx', `${e.clientX - r.left}px`)
  t.style.setProperty('--my', `${e.clientY - r.top}px`)
}, { passive: true })
const mq = $('marq')
if (mq) mq.innerHTML += mq.innerHTML

/* ---------- Teléfono que se inclina hacia el cursor ---------- */
const tilt = $('tilt')
if (tilt && fine && !calm) {
  const box = tilt.parentElement
  box.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    tilt.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`
  })
  box.addEventListener('pointerleave', () => { tilt.style.transform = '' })
}

/* ---------- Animación de números ---------- */
function tween(el, from, to, fmt, ms = 500) {
  if (calm) { el.textContent = fmt(to); return }
  const t0 = performance.now()
  const step = (t) => {
    const p = Math.min(1, (t - t0) / ms)
    el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)))
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

/* ---------- Demo jugable del inicio ---------- */
const demo = $('demo')
if (demo) {
  const st = { bal: 500000, xp: 0, lvl: 1, goal: 0, goalMax: 100000, n: 0 }
  const moods = { neutral: 1, happy: 1, worried: 1, celebrate: 1, thinking: 1, surprised: 1 }
  const say = (txt, mood = 'neutral') => {
    $('dSay').textContent = txt
    const img = $('dTiti')
    if (moods[mood]) img.src = `email/titi-${mood}.png`
    img.classList.remove('bump')
    void img.offsetWidth
    img.classList.add('bump')
  }
  const render = () => {
    $('dXp').style.width = `${st.xp}%`
    $('dXpT').textContent = `${st.xp}/100`
    $('dLvl').textContent = `Nv ${st.lvl}`
    $('dGoal').style.width = `${(st.goal / st.goalMax) * 100}%`
    $('dGoalT').textContent = `${money(st.goal)} de ${money(st.goalMax)}`
  }
  render()
  const lines = {
    out: [['Anotado. Ver a dónde se va la plata ya es ganar.', 'happy'], ['Un gasto menos por adivinar.', 'thinking']],
    in: [['¡Entró plata! Aparta un pedacito antes de gastar.', 'happy'], ['Buen día de pago. ¿Y si mandas algo a tu meta?', 'thinking']],
    sv: [['¡Eso! Poquito a poco se llega.', 'celebrate'], ['Tu meta avanzó. Así se construyen los hábitos.', 'celebrate']],
  }
  demo.addEventListener('click', (e) => {
    const b = e.target.closest('.d-chip')
    if (!b) return
    const k = b.dataset.k
    const v = +b.dataset.v
    if (k !== 'in' && v > st.bal) { say('Ahí no te alcanza. Justo para eso sirve anotar: te avisa antes.', 'surprised'); return }
    const r = b.getBoundingClientRect()
    const from = st.bal
    st.bal += k === 'in' ? v : -v
    if (k === 'sv') st.goal += v
    st.n++
    tween($('dBal'), from, st.bal, money)
    st.xp += k === 'sv' ? 25 : 15
    const li = document.createElement('li')
    const left = document.createElement('span')
    left.textContent = b.dataset.n
    const right = document.createElement('span')
    right.className = k === 'in' ? 'pos' : k === 'sv' ? 'sav' : 'neg'
    right.textContent = (k === 'in' ? '+' : '−') + money(v)
    li.append(left, right)
    const list = $('dList')
    list.prepend(li)
    while (list.children.length > 4) list.lastChild.remove()
    const days = 1 + Math.floor((st.n - 1) / 3)
    $('dStreakN').textContent = days
    const sEl = $('dStreak')
    sEl.classList.remove('hot')
    void sEl.offsetWidth
    sEl.classList.add('hot')
    const pick = lines[k][st.n % 2]
    let msg = pick[0]
    let mood = pick[1]
    if (st.bal < 150000 && k !== 'in') { msg = 'Ojo, el saldo bajó harto. Mira qué puedes recortar esta semana.'; mood = 'worried' }
    if (st.goal >= st.goalMax) {
      msg = '¡Meta cumplida! Ahora toca poner una más grande.'
      mood = 'celebrate'
      st.goal = 0
      st.goalMax += 50000
      burst(r.left + r.width / 2, r.top, 30)
    } else if (k === 'sv') burst(r.left + r.width / 2, r.top, 10)
    if (st.xp >= 100) {
      st.xp -= 100
      st.lvl++
      const up = $('dLvlUp')
      up.textContent = `¡Nivel ${st.lvl}!`
      up.classList.remove('go')
      void up.offsetWidth
      up.classList.add('go')
      burst(r.left + r.width / 2, r.top, 28)
      msg = `¡Subiste al nivel ${st.lvl}! Así se juega con la plata.`
      mood = 'celebrate'
    }
    render()
    say(msg, mood)
  })
}

/* ---------- Minijuego 1: ¿en cuánto llegas a tu meta? ---------- */
if ($('labGoal')) {
  let goal = 1200000
  let gname = 'tu celular nuevo'
  const rs = $('rSave')
  const rc = $('rCrav')
  const draw = () => {
    const save = +rs.value
    const crav = +rc.value
    $('vSave').textContent = money(save)
    $('vCrav').textContent = money(crav)
    const per = save + crav * 4
    const m = Math.ceil(goal / per)
    const yrs = Math.floor(m / 12)
    const rest = m % 12
    $('gOut').textContent = m <= 12 ? `${m} ${m === 1 ? 'mes' : 'meses'}` : `${yrs} ${yrs === 1 ? 'año' : 'años'}${rest ? ` y ${rest} ${rest === 1 ? 'mes' : 'meses'}` : ''}`
    const when = new Date()
    when.setMonth(when.getMonth() + m)
    let sub = `Con ${money(per)} al mes llegas a ${gname} en ${when.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}.`
    if (crav > 0) {
      const m0 = Math.ceil(goal / save)
      if (m0 > m) sub += ` Sin ahorrar en antojos serían ${m0} meses: te adelantas ${m0 - m}.`
    }
    $('gSub').textContent = sub
    const N = Math.min(m, 120)
    let d = 'M0,84'
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * 300
      const y = 84 - Math.min(1, (i * per) / goal) * 78
      d += i === 0 ? '' : ` L${x.toFixed(1)},${(84 - Math.min(1, ((i - 1) * per) / goal) * 78).toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)}`
    }
    $('gLine').setAttribute('d', d.replace('M0,84', 'M0,84'))
    $('gArea').setAttribute('d', `${d} L300,84 Z`)
  }
  rs.addEventListener('input', draw)
  rc.addEventListener('input', draw)
  $('goalChips').addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    goal = +b.dataset.g
    gname = b.dataset.n
    $('goalChips').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    draw()
  })
  draw()
}

/* ---------- Minijuego 2: reparte tu mesada ---------- */
if ($('labSplit')) {
  const ri = $('rInc')
  const rn = $('rNeed')
  const rv = $('rSav')
  const draw = (who) => {
    let need = +rn.value
    let sav = +rv.value
    if (need + sav > 100) {
      if (who === 'need') { sav = 100 - need; rv.value = sav } else { need = 100 - sav; rn.value = need }
    }
    const want = 100 - need - sav
    const inc = +ri.value
    $('vInc').textContent = money(inc)
    $('vNeed').textContent = `${need}%`
    $('vSav').textContent = `${sav}%`
    $('aNeed').textContent = money((inc * need) / 100)
    $('aWant').textContent = `${money((inc * want) / 100)} (${want}%)`
    $('aSav').textContent = money((inc * sav) / 100)
    $('bN').style.width = `${need}%`
    $('bW').style.width = `${want}%`
    $('bS').style.width = `${sav}%`
    let msg = 'Va bien. Ajústalo a tu realidad, no hay una sola receta.'
    let mood = 'neutral'
    if (sav < 10) { msg = 'Intenta dejar mínimo 10% para ahorrar, aunque sea poquito.'; mood = 'worried' }
    else if (want < 10) { msg = 'Te quedó muy poco para gustos. Es difícil mantenerlo mucho tiempo.'; mood = 'thinking' }
    else if (sav >= 20) { msg = '¡Buen reparto! Así se arman las metas sin sentir que te privas.'; mood = 'happy' }
    $('splitSay').textContent = msg
    $('splitTiti').src = `email/titi-${mood}.png`
  }
  ri.addEventListener('input', () => draw())
  rn.addEventListener('input', () => draw('need'))
  rv.addEventListener('input', () => draw('sav'))
  draw()
}
