/*
 * Set 3D del Estudio: una oficina en Medellín donde los personajes viven.
 * Caminan, miran la ciudad, toman tinto, descansan, charlan y duermen; cuando les toca, corren a su estación.
 * Su "mente" (nivel, energía, ánimo, memoria) está en vida.js; aquí está su cuerpo.
 * Si WebGL o la librería no cargan, la página sigue funcionando con la barra 2D de siempre.
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
import { buildOffice } from './office3d.js'

const S = window.studio
const L = window.Vida
const stage = document.getElementById('stage')
const glc = document.getElementById('gl')
const labelsEl = document.getElementById('labels')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const dark = matchMedia('(prefers-color-scheme: dark)').matches

let renderer
try {
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true })
} catch {
  renderer = null
}
if (renderer && S && L) start()

function start() {
  stage.hidden = false
  document.body.classList.add('has3d')
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(dark ? 0x101c30 : 0xf1e6d6, 26, 60)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
  scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x22334d : 0xb7c7db, dark ? 1.5 : 1.9))
  const sun = new THREE.DirectionalLight(0xfff6e8, dark ? 1.7 : 2.3)
  sun.position.set(7, 13, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 12, bottom: -12, near: 1, far: 45 })
  scene.add(sun)

  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...extra })
  const add = (geo, m, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(geo, m)
    o.position.set(x, y, z)
    o.castShadow = true
    o.receiveShadow = true
    parent.add(o)
    return o
  }

  const office = buildOffice(scene, { dark, mat, add })
  office.setProgress(L.videos)

  /* ── Estaciones ── */
  const KEYS = S.order
  const ACCENT = [0xf5b82e, 0x86b0ea, 0x8a5a3c, 0xc9a86a, 0xff9db0]
  const POS = KEYS.map((_, i) => new THREE.Vector3((i - 2) * 3.5, 0, -Math.sin((i / 4) * Math.PI) * 2.4))
  const TOP = 0.32
  const rings = []
  const stations = POS.map((p, i) => {
    const g = new THREE.Group()
    g.position.copy(p)
    scene.add(g)
    add(new THREE.CylinderGeometry(1.2, 1.3, TOP, 32), mat(ACCENT[i]), 0, TOP / 2, 0, g)
    const ring = add(new THREE.TorusGeometry(1.42, 0.06, 8, 48), new THREE.MeshStandardMaterial({ color: 0x2a5ea8, emissive: 0x2a5ea8, emissiveIntensity: 0.8, transparent: true }), 0, 0.05, 0, g)
    ring.rotation.x = Math.PI / 2
    ring.castShadow = false
    rings.push(ring)
    return g
  })
  const white = mat(0xffffff), ink = mat(0x1d2433), wood = mat(0xb07a4f)
  {
    const g = stations[0] // claqueta
    add(new THREE.BoxGeometry(0.75, 0.52, 0.08), ink, 0.95, TOP + 0.26, 0.15, g).rotation.y = -0.4
    add(new THREE.BoxGeometry(0.78, 0.12, 0.09), white, 0.95, TOP + 0.6, 0.15, g).rotation.set(0, -0.4, 0.22)
  }
  {
    const g = stations[1] // hojas y lápiz
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.62, 0.035, 0.82), white, 0.95, TOP + 0.03 + k * 0.04, 0.2, g).rotation.y = 0.15 * (k % 2 ? 1 : -1)
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8), mat(0xf5b82e), 0.95, TOP + 0.22, 0.2, g).rotation.set(Math.PI / 2, 0, 0.6)
  }
  const easelMat = mat(0x2a5ea8)
  {
    const g = stations[2] // caballete
    for (const [x, z, r] of [[0.75, 0.35, 0.18], [1.15, 0.35, -0.18], [0.95, -0.05, 0]]) add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), wood, x, TOP + 0.72, z, g).rotation.set(z < 0 ? -0.25 : 0.1, 0, r)
    add(new THREE.BoxGeometry(0.85, 0.65, 0.05), easelMat, 0.95, TOP + 1.05, 0.4, g).rotation.x = -0.1
  }
  {
    const g = stations[3] // cámara de cine
    for (const a of [0, 2.1, 4.2]) add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), ink, 1.0 + Math.cos(a) * 0.22, TOP + 0.55, 0.15 + Math.sin(a) * 0.22, g).rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3)
    add(new THREE.BoxGeometry(0.55, 0.38, 0.34), ink, 1.0, TOP + 1.25, 0.15, g).rotation.y = -0.5
    add(new THREE.CylinderGeometry(0.13, 0.16, 0.32, 16), mat(0x3a4a66), 1.2, TOP + 1.25, 0.4, g).rotation.set(Math.PI / 2, 0, 0.5)
  }
  // Pantallas con el video (copia pequeña del lienzo, barata para la GPU)
  const mini = document.createElement('canvas')
  mini.width = 270
  mini.height = 480
  const miniCtx = mini.getContext('2d')
  const screenTex = new THREE.CanvasTexture(mini)
  screenTex.colorSpace = THREE.SRGBColorSpace
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
  {
    const phone = add(new THREE.BoxGeometry(0.62, 1.1, 0.07), ink, 1.0, TOP + 0.7, 0.2, stations[4])
    phone.rotation.y = -0.35
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.96), screenMat)
    scr.position.z = 0.04
    phone.add(scr)
    const frame = add(new THREE.BoxGeometry(2.9, 4.9, 0.18), ink, 0, 2.85, -6.2)
    const big = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.62), screenMat)
    big.position.z = 0.1
    frame.add(big)
    add(new THREE.BoxGeometry(0.3, 0.5, 0.3), ink, 0, 0.25, -6.2)
  }
  const dotOff = mat(dark ? 0x30476a : 0xb9c8da), dotOn = mat(0x2a5ea8)
  const paths = []
  for (let i = 0; i < 4; i++) {
    const dots = []
    for (let k = 1; k <= 5; k++) {
      const p = POS[i].clone().lerp(POS[i + 1], k / 6)
      const d = add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), dotOff, p.x, 0.02, p.z + 0.9)
      d.castShadow = false
      dots.push(d)
    }
    paths.push(dots)
  }

  /* ── Insignias de nivel: estrella desde nivel 5, corona en nivel 10 ── */
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, emissive: 0xc88f0f, emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.35, flatShading: true })
  const starShape = new THREE.Shape()
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.09 : 0.2, a = (k / 10) * Math.PI * 2 + Math.PI / 2
    k ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: false })
  function makeCrown() {
    const g = new THREE.Group()
    add(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 16, 1, true), goldMat, 0, 0, 0, g)
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      add(new THREE.ConeGeometry(0.06, 0.18, 6), goldMat, Math.cos(a) * 0.24, 0.15, Math.sin(a) * 0.24, g)
    }
    return g
  }

  /* ── Personajes: cuerpo de cada agente ── */
  const IMG_SLEEP = { rufo: 'personajes/titi-sleeping.png' }
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x14233a, transparent: true, opacity: dark ? 0.35 : 0.16, depthWrite: false })
  const loadTex = (src, cb) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth * 2
      c.height = img.naturalHeight * 2
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
      cb(t, img.naturalHeight / img.naturalWidth)
    }
    img.src = src
  }
  const agents = KEYS.map((k, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }))
    sp.center.set(0.5, 0)
    scene.add(sp)
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), shadowMat)
    blob.rotation.x = -Math.PI / 2
    scene.add(blob)
    const a = {
      k, i, sp, blob, h: 2.1, w: 1.5, tex: null, sleepTex: null,
      pos: POS[i].clone(), y: TOP, target: null, speed: 1.5,
      act: 'work', timer: 2 + i * 2.5 + Math.random() * 3, face: 1, phase: 0, hop: 1,
      say: '', sayT: 0, partner: null, star: null, crown: null,
    }
    loadTex(S.cast[k].img, (t, ratio) => {
      a.tex = t
      a.h = ratio < 1.1 ? 2.3 : 2.2
      a.w = a.h / ratio
      sp.material.map = t
      sp.material.needsUpdate = true
    })
    if (IMG_SLEEP[k]) loadTex(IMG_SLEEP[k], (t) => (a.sleepTex = t))
    // Etiqueta con nombre, nivel y barrita de experiencia; globo de diálogo encima
    a.tag = document.createElement('div')
    a.tag.className = 'lbl3d'
    labelsEl.appendChild(a.tag)
    a.bub = document.createElement('div')
    a.bub.className = 'bub3d'
    labelsEl.appendChild(a.bub)
    return a
  })

  function refreshBadges() {
    agents.forEach((a) => {
      const c = L.char(a.k)
      a.tag.innerHTML = `<b>${S.cast[a.k].name} <i>Nv ${c.lvl}</i></b><span class="xpm"><span style="width:${c.max ? 100 : Math.round((c.xp / c.need) * 100)}%"></span></span>`
      if (c.lvl >= 5 && !a.star && c.lvl < 10) {
        a.star = add(starGeo, goldMat, 0, 0, 0)
        a.star.castShadow = false
      }
      if (c.lvl >= 10 && !a.crown) {
        if (a.star) { scene.remove(a.star); a.star = null }
        a.crown = makeCrown()
        scene.add(a.crown)
      }
    })
  }
  refreshBadges()

  // Marcador de misión sobre quien debe trabajar
  const marker = add(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xf5b82e, emissive: 0xc88f0f, emissiveIntensity: 0.6, flatShading: true }), 0, 3, 0)

  /* ── El guion: carpeta azul que pasa de mano en mano ── */
  const sc = document.createElement('canvas')
  sc.width = 256
  sc.height = 340
  {
    const c = sc.getContext('2d')
    c.fillStyle = '#2A5EA8'
    c.fillRect(0, 0, 256, 340)
    c.fillStyle = '#FFFFFF'
    c.font = '600 44px Georgia, serif'
    c.textAlign = 'center'
    c.fillText('Guion', 128, 90)
    c.fillStyle = 'rgba(255,255,255,.55)'
    for (let y = 140; y < 300; y += 34) c.fillRect(40, y, 176 - (y % 3) * 20, 10)
  }
  const scTex = new THREE.CanvasTexture(sc)
  scTex.colorSpace = THREE.SRGBColorSpace
  const blue = mat(0x2a5ea8)
  const script = new THREE.Group()
  add(new THREE.BoxGeometry(0.46, 0.6, 0.05), [blue, blue, blue, blue, new THREE.MeshStandardMaterial({ map: scTex }), white], 0, 0, 0, script)
  scene.add(script)
  const atStation = (a) => a.pos.distanceTo(POS[a.i]) < 0.35
  const hand = (a) => new THREE.Vector3(a.pos.x - 0.8 * a.face, a.y + 1.0, a.pos.z + 0.5)
  const deskSpot = (i) => new THREE.Vector3(POS[i].x - 0.6, TOP + 0.06, POS[i].z + 0.55)
  let fly = null

  /* ── Confeti al subir de nivel ── */
  const confetti = []
  const confGeo = new THREE.PlaneGeometry(0.09, 0.14)
  const confColors = [0xf5b82e, 0x2a5ea8, 0xff9db0, 0x7fdc9a, 0xffffff].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }))
  function burst(p) {
    if (reduce) return
    for (let n = 0; n < 60; n++) {
      const m = new THREE.Mesh(confGeo, confColors[n % confColors.length])
      m.position.copy(p)
      m.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 4, 3 + Math.random() * 3, (Math.random() - 0.5) * 4), life: 1.8, spin: (Math.random() - 0.5) * 12 }
      scene.add(m)
      confetti.push(m)
    }
  }

  /* ── Cámara: estación activa o toda la oficina ── */
  const look = new THREE.Vector3(0, 1.2, -1.5)
  const camPos = new THREE.Vector3(0, 8.5, 17)
  const camGoal = camPos.clone()
  const lookGoal = look.clone()
  let view = 'station'
  function frame() {
    const mobile = camera.aspect < 1
    if (view === 'office') {
      lookGoal.set(0, 1.2, -2.5)
      camGoal.set(0, mobile ? 11 : 7.5, mobile ? 24 : 17)
    } else {
      const p = POS[S.step]
      const far = mobile ? 1.7 : 1
      lookGoal.set(p.x * (mobile ? 1 : 0.8), 1.5, p.z)
      camGoal.set(p.x * (mobile ? 1 : 0.65), 2.4 * far, p.z + 8.2 * far)
    }
    if (reduce) {
      camPos.copy(camGoal)
      look.copy(lookGoal)
    }
  }
  const viewBtn = document.getElementById('viewBtn')
  viewBtn?.addEventListener('click', () => {
    view = view === 'office' ? 'station' : 'office'
    viewBtn.textContent = view === 'office' ? 'Volver a la estación' : 'Ver toda la oficina'
    viewBtn.setAttribute('aria-pressed', String(view === 'office'))
    frame()
  })

  /* ── Lo que la página le pide al set ── */
  const speak = (a, text, secs = 4.5) => {
    a.say = text
    a.sayT = secs
  }
  window.stage3d = {
    handoff(from, to) {
      if (from === to) return
      view = 'station'
      if (viewBtn) viewBtn.textContent = 'Ver toda la oficina'
      frame()
      const giver = agents[from], taker = agents[to]
      speak(giver, `¡Toma, ${S.cast[taker.k].name}!`, 2.5)
      speak(taker, '¡Voy!', 2.5)
      if (reduce) return
      fly = { a: script.position.clone(), b: atStation(taker) ? hand(taker) : deskSpot(to), t: 0 }
      giver.hop = 0
    },
    cheer(i = S.step) {
      agents[i].hop = 0
    },
    levelUps(ups) {
      refreshBadges()
      ups.forEach((u, n) => {
        const a = agents[KEYS.indexOf(u.k)]
        setTimeout(() => {
          a.hop = 0
          burst(new THREE.Vector3(a.pos.x, a.y + a.h * 0.8, a.pos.z))
          speak(a, `¡Subí a nivel ${u.lvl}: ${u.title}!`, 5)
        }, n * 700)
      })
    },
    progress() {
      office.setProgress(L.videos)
      refreshBadges()
    },
    reset() {
      fly = null
      agents[0].hop = 0
    },
  }

  /* ── Tocar un personaje: te saluda y abre su estación ── */
  const ray = new THREE.Raycaster()
  const pt = new THREE.Vector2()
  glc.addEventListener('click', (e) => {
    const r = glc.getBoundingClientRect()
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(pt, camera)
    const hit = ray.intersectObjects(agents.map((a) => a.sp))[0]
    if (!hit) return
    const a = agents.find((x) => x.sp === hit.object)
    a.hop = 0
    speak(a, L.line(a.k, { night: isNight() }))
    S.go(a.i)
  })

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = camera.aspect < 1 ? 48 : 38
    camera.updateProjectionMatrix()
    frame()
  }
  new ResizeObserver(resize).observe(stage)
  resize()
  setTimeout(frame, reduce ? 0 : 700)
  let visible = true
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(stage)

  /* ── Cerebro en marcha: decidir, caminar, hacer cosas ── */
  const isNight = () => {
    const h = new Date().getHours()
    return h >= 22 || h < 6
  }
  const taken = new Map() // lugar ocupado → agente
  function placeFor(a, kind) {
    const list = office.pois[kind] || office.pois.wander
    const free = list.filter((p) => !taken.has(p) || taken.get(p) === a)
    const p = (free.length ? free : list)[Math.floor(Math.random() * (free.length || list.length))]
    for (const [q, who] of taken) if (who === a) taken.delete(q)
    taken.set(p, a)
    return p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4))
  }
  function release(a) {
    for (const [q, who] of taken) if (who === a) taken.delete(q)
  }
  function choose(a, night) {
    let act = L.nextActivity(a.k, { night })
    if (act === 'chat') {
      const others = agents.filter((o) => o !== a && o.i !== S.step && !o.partner && o.act !== 'sleep' && o.act !== 'go')
      if (!others.length) act = 'wander'
      else {
        const o = others[Math.floor(Math.random() * others.length)]
        const mid = a.pos.clone().lerp(o.pos, 0.5)
        mid.x = Math.max(-16, Math.min(16, mid.x))
        mid.z = Math.max(-8, Math.min(6, mid.z + 2))
        a.partner = o
        o.partner = a
        release(a)
        release(o)
        a.act = o.act = 'chat'
        a.target = mid.clone().add(new THREE.Vector3(-0.7, 0, 0))
        o.target = mid.clone().add(new THREE.Vector3(0.7, 0, 0))
        a.timer = o.timer = 9 + Math.random() * 6
        a.speed = o.speed = 1.4
        return
      }
    }
    const kind = act === 'sleep' ? 'sofa' : act
    a.act = act
    a.target = placeFor(a, kind)
    a.speed = 1.4 + Math.random() * 0.3
    a.timer = act === 'sleep' ? 40 + Math.random() * 30 : 8 + Math.random() * 10
  }

  const clock = new THREE.Clock()
  const v = new THREE.Vector3()
  const camRight = new THREE.Vector3()
  const themeColor = new THREE.Color()
  let tick = 0, chatter = 6, shownStep = S.step
  script.position.copy(deskSpot(S.step))

  function loop() {
    requestAnimationFrame(loop)
    if (!visible || window.studioBusy) return
    const dt = Math.min(0.05, clock.getDelta())
    const t = clock.elapsedTime
    const step = S.step, done = S.done, night = isNight()
    if (step !== shownStep) {
      shownStep = step
      if (view === 'station') frame()
    }

    // Cámara suave
    const k = reduce ? 1 : 1 - Math.pow(0.02, dt)
    camPos.lerp(camGoal, k)
    look.lerp(lookGoal, k)
    camera.position.copy(camPos)
    camera.lookAt(look)
    camRight.setFromMatrixColumn(camera.matrixWorld, 0)

    // De vez en cuando alguien comenta algo (con su personalidad y sus recuerdos)
    if ((chatter -= dt) < 0) {
      chatter = 8 + Math.random() * 7
      const awake = agents.filter((a) => a.act !== 'sleep' && !a.sayT)
      if (awake.length) {
        const a = awake[Math.floor(Math.random() * awake.length)]
        speak(a, a.act === 'chat' && a.partner ? `${L.line(a.k, { night })}` : L.line(a.k, { night }))
      }
    }

    agents.forEach((a) => {
      const active = a.i === step
      // Si le toca trabajar, deja lo que esté haciendo y corre a su estación
      if (active && a.act !== 'work' && a.act !== 'go') {
        if (a.partner) { a.partner.partner = null; a.partner.timer = 0; a.partner = null }
        release(a)
        if (a.act === 'sleep') speak(a, '¡Uy, me dormí! Ya voy.', 3)
        a.act = 'go'
        a.target = POS[a.i].clone()
        a.speed = 3.2
      }
      // Al entregar el guion, el que terminó se toma un respiro y sale a hacer sus cosas
      if (a.wasActive && !active) a.timer = 1.5
      a.wasActive = active
      // Charlando: se miran entre ellos
      if (a.act === 'chat' && a.partner && !a.target) a.face = (a.partner.pos.x - a.pos.x) * camRight.x >= 0 ? 1 : -1

      // Caminar
      let moving = false
      if (a.target) {
        v.subVectors(a.target, a.pos)
        v.y = 0
        const d = v.length()
        if (d < 0.05) {
          a.pos.copy(a.target)
          a.target = null
          if (a.act === 'go') a.act = 'work'
          else if (a.act !== 'work') speak(a, L.ACT[a.act], 2.5)
        } else {
          const stepLen = Math.min(d, a.speed * dt * (reduce ? 4 : 1))
          v.normalize()
          a.pos.addScaledVector(v, stepLen)
          const side = v.dot(camRight)
          if (Math.abs(side) > 0.2) a.face = side > 0 ? 1 : -1
          moving = true
        }
      } else if (!active) {
        a.timer -= dt
        if (a.timer <= 0) {
          if (a.partner) { a.partner.partner = null; a.partner = null }
          choose(a, night)
        }
      }

      // Altura: sobre cualquier pedestal se sube
      const onPed = POS.some((p) => Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < 1.2)
      a.y += ((onPed ? TOP : 0) - a.y) * Math.min(1, dt * 10)

      // Cuerpo: pasitos al caminar, respiración, saltico, dormir
      if (a.hop < 1) a.hop = Math.min(1, a.hop + dt * 1.9)
      a.phase += dt * (moving ? 11 : 0)
      const stepBob = moving && !reduce ? Math.abs(Math.sin(a.phase)) * 0.14 : 0
      const jump = reduce ? 0 : Math.sin(a.hop * Math.PI) * 0.7
      const breathe = reduce ? 0 : Math.sin(t * 2.2 + a.i) * (a.act === 'sleep' ? 0.035 : 0.018)
      const sleeping = a.act === 'sleep' && !a.target
      if (a.tex) {
        const want = sleeping && a.sleepTex ? a.sleepTex : a.tex
        if (a.sp.material.map !== want) { a.sp.material.map = want; a.sp.material.needsUpdate = true }
      }
      a.sp.position.set(a.pos.x, a.y + stepBob + jump, a.pos.z)
      a.sp.scale.set(a.w * a.face * (1 - breathe * 0.5), a.h * (1 + breathe) * (sleeping ? 0.92 : 1), 1)
      a.sp.material.rotation = moving && !reduce ? Math.sin(a.phase) * 0.07 : sleeping ? 0.08 : 0
      a.blob.position.set(a.pos.x, a.y + 0.01, a.pos.z)
      // Necesidades: trabajar cansa, el tinto y el sofá recargan
      L.tick(a.k, a.target ? (a.act === 'go' ? 'go' : 'wander') : a.act, dt)
      L.activity[a.k] = sleeping ? 'Durmiendo' : a.target ? (a.act === 'go' ? 'Va para su estación' : 'Caminando') : a.act === 'chat' && a.partner ? `Charlando con ${S.cast[a.partner.k].name}` : L.ACT[a.act]

      // Insignias sobre la cabeza
      const top = a.y + stepBob + jump + a.h + 0.25
      if (a.star) { a.star.position.set(a.pos.x - 0.03, top, a.pos.z); a.star.rotation.y = t * 1.5 }
      if (a.crown) { a.crown.position.set(a.pos.x, top - 0.12, a.pos.z) }

      // Etiqueta y globo
      v.set(a.pos.x, 0, a.pos.z + 0.9).project(camera)
      const W = stage.clientWidth, H = stage.clientHeight
      a.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, 0)`
      a.tag.className = 'lbl3d' + (active ? ' on' : '') + (done[a.i] ? ' ok' : '') + (v.z > 1 ? ' hide' : '')
      if (a.sayT > 0) a.sayT -= dt
      const text = sleeping && a.sayT <= 0 ? 'Zzz…' : a.sayT > 0 ? a.say : ''
      v.set(a.pos.x, top + (a.crown || a.star ? 0.35 : 0.1), a.pos.z).project(camera)
      a.bub.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`
      if (a.bub.textContent !== text) a.bub.textContent = text
      a.bub.classList.toggle('on', !!text && v.z < 1)
    })

    // Que no se encimen
    for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) {
      const A = agents[i], B = agents[j]
      if (A.partner === B) continue
      const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z, d = Math.hypot(dx, dz)
      if (d > 0.01 && d < 0.9) {
        const push = (0.9 - d) * 0.5
        if (A.i !== step) { A.pos.x -= (dx / d) * push * 0.5; A.pos.z -= (dz / d) * push * 0.5 }
        if (B.i !== step) { B.pos.x += (dx / d) * push * 0.5; B.pos.z += (dz / d) * push * 0.5 }
      }
    }

    // Anillo, camino y marcador
    rings.forEach((r, i) => { r.visible = i === step; r.material.opacity = 0.55 + Math.sin(t * 4) * 0.35 })
    paths.forEach((dots, i) => dots.forEach((d) => (d.material = done[i] ? dotOn : dotOff)))
    const act = agents[step]
    marker.position.set(act.pos.x, act.sp.position.y + act.h + (act.crown || act.star ? 0.75 : 0.45) + (reduce ? 0 : Math.sin(t * 3) * 0.1), act.pos.z)
    if (!reduce) marker.rotation.y += dt * 2

    // El guion: vuela en arco; luego lo tiene en la mano quien trabaja (o espera en su escritorio)
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.1)
      const e = fly.t < 0.5 ? 2 * fly.t * fly.t : 1 - Math.pow(-2 * fly.t + 2, 2) / 2
      script.position.lerpVectors(fly.a, fly.b, e)
      script.position.y += Math.sin(e * Math.PI) * 2.4
      script.rotation.set(Math.sin(e * Math.PI) * 0.6, e * Math.PI * 4, 0)
      if (fly.t === 1) fly = null
    } else {
      const holder = agents[step]
      const goal = atStation(holder) && holder.act === 'work' ? hand(holder) : deskSpot(step)
      script.position.lerp(goal, reduce ? 1 : Math.min(1, dt * 8))
      script.rotation.set(atStation(holder) ? 0 : -Math.PI / 2, atStation(holder) && !reduce ? Math.sin(t * 0.8) * 0.25 : 0, 0)
    }

    // Confeti
    for (let n = confetti.length - 1; n >= 0; n--) {
      const m = confetti[n], u = m.userData
      u.life -= dt
      u.v.y -= 6 * dt
      m.position.addScaledVector(u.v, dt)
      m.rotation.x += u.spin * dt
      m.rotation.y += u.spin * 0.7 * dt
      if (u.life <= 0 || m.position.y < 0) { scene.remove(m); confetti.splice(n, 1) }
    }

    easelMat.color.copy(themeColor.set(S.themes[S.theme].bg))
    if (tick++ % 4 === 0) {
      miniCtx.drawImage(document.getElementById('cv'), 0, 0, mini.width, mini.height)
      screenTex.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  loop()
}
