/*
 * Vida de los personajes del Estudio: nivel, energía, ánimo, personalidad y memoria.
 * No usa IA: son reglas y recuerdos guardados en este navegador. El cuerpo 3D (set3d.js) les pregunta qué hacer.
 */
;(function () {
  const KEY = 'myfinance-estudio:vida'
  const KEYS = ['rufo', 'granizo', 'brownie', 'don-preston', 'cerdito-meta']
  const NAMES = { rufo: 'Tití', granizo: 'Granizo', brownie: 'Brownie', 'don-preston': 'Don Prestón', 'cerdito-meta': 'Cerdito Meta' }
  const TITLES = ['Practicante', 'Aprendiz', 'Junior', 'Creativo', 'Profesional', 'Senior', 'Experto', 'Estrella', 'Maestro', 'Leyenda']
  const MAX = 10
  const DAY = 864e5
  /** XP para pasar del nivel l al l+1: llegar a Leyenda toma unos 35 videos. */
  const need = (l) => 60 + 40 * (l - 1)

  /** Personalidad: qué les gusta hacer cuando no trabajan y qué dicen. */
  const PERSONA = {
    rufo: {
      likes: { window: 4, chat: 3, plant: 1, coffee: 1, sofa: 1, trophies: 2, wander: 2 },
      lines: ['Desde aquí se ve el Coltejer. Qué belleza.', 'Un buen gancho lo es todo.', '¿Y si un día grabamos en el Metrocable?', 'Ya tengo la idea del próximo video.', 'Equipo, la constancia le gana al talento.'],
    },
    granizo: {
      likes: { window: 2, plant: 3, chat: 2, coffee: 0, sofa: 2, trophies: 1, wander: 2 },
      lines: ['Hace calor en Medellín; me estoy derritiendo poquito.', 'Frases cortas, frases cortas…', 'Estoy puliendo un gancho buenísimo.', 'Un guion largo se derrite antes del segundo 10.', 'La mata está más fresca que yo.'],
    },
    brownie: {
      likes: { window: 1, plant: 1, chat: 3, coffee: 4, sofa: 2, trophies: 1, wander: 2 },
      lines: ['Huele a tinto recién hecho.', 'El azul de la marca me encanta.', 'El tema Maíz se ve delicioso en TikTok.', 'Diseñar con hambre es un riesgo, ja.', 'Un buen color vale más que mil palabras.'],
    },
    'don-preston': {
      likes: { window: 1, plant: 1, chat: 2, coffee: 2, sofa: 1, trophies: 4, wander: 2 },
      lines: ['Conté las monedas del cerdito: van bien.', 'Luces listas, cámara lista.', 'Un video a tiempo vale doble.', 'Ojo con las cuotas que salen carísimas.', 'Producir es como ahorrar: poquito y seguido.'],
    },
    'cerdito-meta': {
      likes: { window: 2, plant: 1, chat: 4, coffee: 1, sofa: 3, trophies: 2, wander: 2 },
      lines: ['Cada video es una monedita para la meta.', 'Ya quiero ver cuántas vistas sacamos.', 'Publicar a las 7 p. m. es la jugada.', '¡Oink! Digo… ¡a publicar!', 'Meta que no se mira, meta que se olvida.'],
    },
  }
  const ACT = {
    window: 'Mirando a Medellín', plant: 'Regando la mata', coffee: 'Tomando tinto', sofa: 'Descansando en el sofá',
    trophies: 'Admirando los trofeos', wander: 'Dando una vuelta', chat: 'Charlando', sleep: 'Durmiendo', work: 'Trabajando', go: 'Va para su estación',
  }

  const fresh = () => ({
    chars: Object.fromEntries(KEYS.map((k) => [k, { xp: 0, lvl: 1, energy: 85, mood: 75, memories: [] }])),
    videos: 0, published: 0, lastVisit: 0, themes: {}, made: [],
  })
  let st
  try {
    st = JSON.parse(localStorage.getItem(KEY))
  } catch {
    st = null
  }
  if (!st || !st.chars) st = fresh()
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(st))
    } catch {}
  }
  const clamp = (n) => Math.max(0, Math.min(100, n))
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  const today = () => new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })
  const activity = {} // qué está haciendo cada uno ahora (lo llena el set 3D)

  function remember(k, text) {
    const m = st.chars[k].memories
    m.unshift({ t: Date.now(), text })
    m.length = Math.min(m.length, 8)
  }

  /** Suma XP; devuelve las subidas de nivel para celebrarlas. */
  function addXp(k, n, ups) {
    const c = st.chars[k]
    if (c.lvl >= MAX) return
    c.xp += n
    while (c.lvl < MAX && c.xp >= need(c.lvl)) {
      c.xp -= need(c.lvl)
      c.lvl++
      ups.push({ k, name: NAMES[k], lvl: c.lvl, title: TITLES[c.lvl - 1] })
      remember(k, `Subí a nivel ${c.lvl} (${TITLES[c.lvl - 1]}) el ${today()}.`)
    }
    if (c.lvl >= MAX) c.xp = 0
  }

  function event(type, data = {}) {
    const ups = []
    const now = Date.now()
    if (type === 'visit') {
      const away = st.lastVisit ? Math.floor((now - st.lastVisit) / DAY) : -1
      // Mientras no estabas, descansaron; si pasaron muchos días, te extrañaron
      const hours = st.lastVisit ? (now - st.lastVisit) / 36e5 : 0
      for (const k of KEYS) {
        const c = st.chars[k]
        c.energy = clamp(c.energy + hours * 6)
        if (away >= 3) c.mood = clamp(c.mood - Math.min(25, away * 3))
      }
      st.lastVisit = now
      save()
      return { away }
    }
    if (type === 'station') {
      const k = KEYS[data.i]
      addXp(k, 25, ups)
      const c = st.chars[k]
      c.energy = clamp(c.energy - 8)
      c.mood = clamp(c.mood + 4)
    }
    if (type === 'produced') {
      st.videos++
      st.made.unshift(data.title)
      st.made.length = Math.min(st.made.length, 12)
      st.themes[data.theme] = (st.themes[data.theme] || 0) + 1
      for (const k of KEYS) {
        addXp(k, (k === 'don-preston' ? 50 : 30) + (data.onTime ? 20 : 0), ups)
        const c = st.chars[k]
        c.mood = clamp(c.mood + 12)
        c.energy = clamp(c.energy - 10)
      }
      remember('don-preston', `Producimos “${data.title}”.`)
      if (data.onTime) remember('rufo', `Sacamos “${data.title}” a tiempo.`)
    }
    if (type === 'published') {
      st.published++
      addXp('cerdito-meta', 40, ups)
      for (const k of KEYS) st.chars[k].mood = clamp(st.chars[k].mood + 6)
      remember('cerdito-meta', `Dejamos listo “${data.title}” para publicar.`)
    }
    save()
    return ups
  }

  /** Lo que el personaje dice ahora: según su energía, su ánimo, sus recuerdos o su personalidad. */
  function line(k, ctx = {}) {
    const c = st.chars[k]
    const opts = []
    if (ctx.night) opts.push('Ya es tarde… pero si hay video, ¡hay video!', 'Medellín de noche se ve brutal desde aquí.')
    if (c.energy < 30) opts.push('Estoy cansado; un tintico y vuelvo.', 'Necesito un ratico en el sofá.')
    if (c.mood > 85) opts.push('¡Qué buen equipo somos!', 'Hoy estoy inspirado.')
    if (c.mood < 40) opts.push('Hace días no hacemos videos… ¿grabamos uno?', 'Los extrañaba. ¿Hacemos algo hoy?')
    if (st.videos > 0) opts.push(`Ya llevamos ${st.videos} ${st.videos === 1 ? 'video' : 'videos'} juntos.`)
    if (st.made[0]) opts.push(`Me gustó cuando hicimos “${st.made[0]}”.`)
    const fav = Object.entries(st.themes).sort((a, b) => b[1] - a[1])[0]
    if (fav && fav[1] > 1) opts.push(`Tu color favorito para videos es ${{ banca: 'Banca azul', noche: 'Noche', maiz: 'Maíz' }[fav[0]] || fav[0]}.`)
    if (c.memories[0] && Math.random() < 0.35) opts.push(`Me acuerdo: ${c.memories[0].text}`)
    if (c.lvl < MAX) opts.push(`Me faltan ${need(c.lvl) - c.xp} puntos para nivel ${c.lvl + 1}.`)
    else opts.push('Soy Leyenda, pero sigo practicando.')
    opts.push(...PERSONA[k].lines, ...PERSONA[k].lines)
    return pick(opts)
  }

  /** Elige la siguiente actividad libre según gustos, energía y hora. */
  function nextActivity(k, { night }) {
    const c = st.chars[k]
    if (night && Math.random() < 0.7) return 'sleep'
    const w = { ...PERSONA[k].likes }
    if (c.energy < 35) { w.sofa += 6; w.coffee += 4 }
    if (c.mood < 45) { w.chat += 4; w.window += 2 }
    const total = Object.values(w).reduce((a, b) => a + b, 0)
    let r = Math.random() * total
    for (const [a, v] of Object.entries(w)) if ((r -= v) < 0) return a
    return 'wander'
  }

  /** Cambios de energía y ánimo por segundo según lo que hacen. */
  const RATE = { work: [-0.25, 0.05], go: [-0.1, 0], wander: [-0.05, 0.05], window: [0, 0.3], plant: [-0.05, 0.25], coffee: [1.6, 0.1], sofa: [1.2, 0.1], sleep: [2, 0.05], chat: [-0.02, 0.4], trophies: [0, 0.3] }
  let dirty = 0
  function tick(k, act, dt) {
    const c = st.chars[k]
    const [e, m] = RATE[act] || [0, 0]
    c.energy = clamp(c.energy + e * dt)
    c.mood = clamp(c.mood + m * dt)
    if ((dirty += dt) > 10) { dirty = 0; save() }
  }

  function char(k) {
    const c = st.chars[k]
    return { ...c, name: NAMES[k], title: TITLES[c.lvl - 1], need: c.lvl >= MAX ? 0 : need(c.lvl), max: c.lvl >= MAX }
  }
  const studioLevel = () => KEYS.reduce((a, k) => a + st.chars[k].lvl, 0)

  window.Vida = { KEYS, MAX, ACT, event, line, nextActivity, tick, char, studioLevel, activity, remember: (k, t) => { remember(k, t); save() }, get videos() { return st.videos }, get published() { return st.published } }
})()
