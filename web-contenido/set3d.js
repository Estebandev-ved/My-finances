/*
 * Set 3D del Estudio: cada personaje en su estación, como un mapa de videojuego.
 * Lee el estado de window.studio (estudio.html) y, al pasar de estación, el guion vuela al siguiente personaje.
 * Si WebGL o la librería no cargan, la página sigue funcionando con la barra 2D de siempre.
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
import { buildOffice } from './office3d.js'

const S = window.studio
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
if (renderer && S) start()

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
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 40 })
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

  buildOffice(scene, { dark, mat, add })

  /* ── Estaciones ── */
  const KEYS = S.order
  const ACCENT = [0xf5b82e, 0x86b0ea, 0x8a5a3c, 0xc9a86a, 0xff9db0]
  const POS = KEYS.map((_, i) => new THREE.Vector3((i - 2) * 3.5, 0, -Math.sin((i / 4) * Math.PI) * 2.4))
  const TOP = 0.32 // altura del pedestal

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

  // Utilería de cada estación (a la derecha del personaje)
  const white = mat(0xffffff), ink = mat(0x1d2433), wood = mat(0xb07a4f)
  {
    // Tití, dirección: claqueta
    const g = stations[0]
    const b = add(new THREE.BoxGeometry(0.75, 0.52, 0.08), ink, 0.95, TOP + 0.26, 0.15, g)
    b.rotation.y = -0.4
    const top = add(new THREE.BoxGeometry(0.78, 0.12, 0.09), white, 0.95, TOP + 0.6, 0.15, g)
    top.rotation.set(0, -0.4, 0.22)
  }
  {
    // Granizo, guion: pila de hojas y lápiz
    const g = stations[1]
    for (let k = 0; k < 4; k++) {
      const h = add(new THREE.BoxGeometry(0.62, 0.035, 0.82), white, 0.95, TOP + 0.03 + k * 0.04, 0.2, g)
      h.rotation.y = 0.15 * (k % 2 ? 1 : -1)
    }
    const pencil = add(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8), mat(0xf5b82e), 0.95, TOP + 0.22, 0.2, g)
    pencil.rotation.set(Math.PI / 2, 0, 0.6)
  }
  // Brownie, diseño: caballete con un lienzo del color del tema
  const easelMat = mat(0x2a5ea8)
  {
    const g = stations[2]
    for (const [x, z, r] of [[0.75, 0.35, 0.18], [1.15, 0.35, -0.18], [0.95, -0.05, 0]]) {
      const leg = add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), wood, x, TOP + 0.72, z, g)
      leg.rotation.set(z < 0 ? -0.25 : 0.1, 0, r)
    }
    add(new THREE.BoxGeometry(0.85, 0.65, 0.05), easelMat, 0.95, TOP + 1.05, 0.4, g).rotation.x = -0.1
  }
  {
    // Don Prestón, producción: cámara de cine en trípode
    const g = stations[3]
    for (const a of [0, 2.1, 4.2]) {
      const leg = add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), ink, 1.0 + Math.cos(a) * 0.22, TOP + 0.55, 0.15 + Math.sin(a) * 0.22, g)
      leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3)
    }
    const body = add(new THREE.BoxGeometry(0.55, 0.38, 0.34), ink, 1.0, TOP + 1.25, 0.15, g)
    body.rotation.y = -0.5
    const lens = add(new THREE.CylinderGeometry(0.13, 0.16, 0.32, 16), mat(0x3a4a66), 1.0 + 0.2, TOP + 1.25, 0.15 + 0.25, g)
    lens.rotation.set(Math.PI / 2, 0, 0.5)
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16), mat(0xc9a86a), 0.88, TOP + 1.52, 0.1, g).rotation.x = Math.PI / 2
  }

  // Pantalla del video: copia pequeña del lienzo del estudio (barata de subir a la GPU)
  const mini = document.createElement('canvas')
  mini.width = 270
  mini.height = 480
  const miniCtx = mini.getContext('2d')
  const screenTex = new THREE.CanvasTexture(mini)
  screenTex.colorSpace = THREE.SRGBColorSpace
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
  {
    // Cerdito Meta, publicación: celular gigante con el video
    const g = stations[4]
    const phone = add(new THREE.BoxGeometry(0.62, 1.1, 0.07), ink, 1.0, TOP + 0.7, 0.2, g)
    phone.rotation.y = -0.35
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.96), screenMat)
    scr.position.set(0, 0, 0.04)
    phone.add(scr)
  }
  {
    // Pantalla grande al fondo del estudio
    const frame = add(new THREE.BoxGeometry(2.9, 4.9, 0.18), ink, 0, 2.85, -6.2)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.62), screenMat)
    scr.position.set(0, 0, 0.1)
    frame.add(scr)
    add(new THREE.BoxGeometry(0.3, 0.5, 0.3), ink, 0, 0.25, -6.2)
  }

  // Camino de puntos entre estaciones (se pinta al completar)
  const dotOff = mat(dark ? 0x30476a : 0xb9c8da)
  const dotOn = mat(0x2a5ea8)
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

  /* ── Personajes (imágenes como figuras que siempre miran a la cámara) ── */
  const sprites = []
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x14233a, transparent: true, opacity: dark ? 0.35 : 0.16, depthWrite: false })
  KEYS.forEach((k, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }))
    sp.center.set(0.5, 0)
    sp.position.set(POS[i].x, TOP, POS[i].z)
    sp.userData = { i, h: 2.1, hop: 1, base: TOP }
    scene.add(sp)
    sprites.push(sp)
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), shadowMat)
    blob.rotation.x = -Math.PI / 2
    blob.position.set(POS[i].x, TOP + 0.01, POS[i].z)
    scene.add(blob)
    const img = new Image()
    img.onload = () => {
      // Se pinta al doble de tamaño para que se vea nítido de cerca
      const c = document.createElement('canvas')
      c.width = img.naturalWidth * 2
      c.height = img.naturalHeight * 2
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
      sp.material.map = t
      sp.material.needsUpdate = true
      const ratio = img.naturalHeight / img.naturalWidth
      sp.userData.h = ratio < 1.1 ? 2.3 : 2.2
      sp.userData.w = sp.userData.h / ratio
    }
    img.src = S.cast[k].img
  })

  // Marcador de misión sobre el personaje activo (rombo dorado que gira)
  const marker = add(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xf5b82e, emissive: 0xc88f0f, emissiveIntensity: 0.6, flatShading: true }), 0, 3, 0)

  // El guion: una carpeta con hojas que pasa de mano en mano
  const scriptTexCanvas = document.createElement('canvas')
  scriptTexCanvas.width = 256
  scriptTexCanvas.height = 340
  {
    const c = scriptTexCanvas.getContext('2d')
    c.fillStyle = '#2A5EA8'
    c.fillRect(0, 0, 256, 340)
    c.fillStyle = '#FFFFFF'
    c.font = '600 44px Georgia, serif'
    c.textAlign = 'center'
    c.fillText('Guion', 128, 90)
    c.fillStyle = 'rgba(255,255,255,.55)'
    for (let y = 140; y < 300; y += 34) c.fillRect(40, y, 176 - (y % 3) * 20, 10)
  }
  const scriptTex = new THREE.CanvasTexture(scriptTexCanvas)
  scriptTex.colorSpace = THREE.SRGBColorSpace
  const script = new THREE.Group()
  const cover = add(new THREE.BoxGeometry(0.46, 0.6, 0.05), [mat(0x2a5ea8), mat(0x2a5ea8), mat(0x2a5ea8), mat(0x2a5ea8), new THREE.MeshStandardMaterial({ map: scriptTex }), white], 0, 0, 0, script)
  cover.castShadow = true
  scene.add(script)
  const handPos = (i) => new THREE.Vector3(POS[i].x - 0.85, TOP + 1.0, POS[i].z + 0.55)
  script.position.copy(handPos(S.step))

  /* ── Etiquetas HTML bajo cada pedestal ── */
  const labels = KEYS.map((k) => {
    const d = document.createElement('div')
    d.className = 'lbl3d'
    d.innerHTML = `<b>${S.cast[k].name}</b><span>${S.cast[k].role}</span>`
    labelsEl.appendChild(d)
    return d
  })

  /* ── Cámara: se pasea de estación en estación ── */
  const look = new THREE.Vector3(0, 1, -1)
  const camPos = new THREE.Vector3(0, 7, 15)
  const camGoal = camPos.clone()
  const lookGoal = look.clone()
  let wide = false
  function frame(i) {
    const p = POS[i]
    const far = camera.aspect < 1 ? 1.7 : 1
    lookGoal.set(p.x * (camera.aspect < 1 ? 1 : 0.8), 1.5, p.z)
    camGoal.set(p.x * (camera.aspect < 1 ? 1 : 0.65), 2.4 * far, p.z + 8.2 * far)
    if (reduce) {
      camPos.copy(camGoal)
      look.copy(lookGoal)
    }
  }

  // Animaciones
  let fly = null // { from, to, t }
  let shownStep = S.step
  const hop = (i) => {
    sprites[i].userData.hop = 0
  }
  window.stage3d = {
    handoff(from, to) {
      if (from === to) return
      frame(to)
      if (reduce) {
        script.position.copy(handPos(to))
        return
      }
      fly = { a: handPos(from), b: handPos(to), t: 0 }
      hop(from)
    },
    cheer(i = S.step) {
      hop(i)
    },
    reset() {
      fly = null
      script.position.copy(handPos(0))
      hop(0)
    },
  }

  /* ── Tocar un personaje lleva a su estación ── */
  const ray = new THREE.Raycaster()
  const pt = new THREE.Vector2()
  glc.addEventListener('click', (e) => {
    const r = glc.getBoundingClientRect()
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(pt, camera)
    const hit = ray.intersectObjects(sprites)[0]
    if (hit) S.go(hit.object.userData.i)
  })

  /* ── Tamaño ── */
  const resize = () => {
    const w = stage.clientWidth
    const h = stage.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = camera.aspect < 1 ? 48 : 38
    camera.updateProjectionMatrix()
    frame(S.step)
  }
  new ResizeObserver(resize).observe(stage)
  resize()
  // Arranca con una vista general del set y luego vuela a la estación activa
  camPos.set(0, 8.5, 17)
  look.set(0, 1.2, -1.5)
  setTimeout(() => frame(S.step), reduce ? 0 : 700)

  let visible = true
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(stage)

  const clock = new THREE.Clock()
  const v = new THREE.Vector3()
  let tick = 0
  const themeColor = new THREE.Color()
  function loop() {
    requestAnimationFrame(loop)
    // Mientras se graba el video no se dibuja el set: toda la potencia va a la grabación
    if (!visible || window.studioBusy) return
    const dt = Math.min(0.05, clock.getDelta())
    const t = clock.elapsedTime
    const step = S.step
    const done = S.done

    if (step !== shownStep) {
      if (!fly) {
        script.position.copy(handPos(step))
        frame(step)
      }
      hop(step)
      shownStep = step
    }

    // Cámara suave
    const k = reduce ? 1 : 1 - Math.pow(0.02, dt)
    camPos.lerp(camGoal, k)
    look.lerp(lookGoal, k)
    camera.position.copy(camPos)
    camera.lookAt(look)

    // Personajes: respiran, saltan al recibir el guion, se apagan si están bloqueados
    sprites.forEach((sp, i) => {
      const u = sp.userData
      const open = i === 0 || done[i - 1]
      const breathe = reduce ? 0 : Math.sin(t * 2.2 + i) * 0.018
      if (u.hop < 1) u.hop = Math.min(1, u.hop + dt * 1.9)
      const jump = reduce ? 0 : Math.sin(u.hop * Math.PI) * 0.7
      sp.position.y = u.base + jump
      sp.scale.set((u.w || 1.6) * (1 - breathe * 0.5), u.h * (1 + breathe), 1)
      sp.material.color.setScalar(open ? 1 : 0.5)
      sp.material.opacity = open ? 1 : 0.75
      rings[i].visible = i === step
      rings[i].material.opacity = 0.55 + Math.sin(t * 4) * 0.35
      // Etiqueta
      v.set(POS[i].x, 0, POS[i].z + 1.45).project(camera)
      const L = labels[i]
      L.style.transform = `translate(${(v.x * 0.5 + 0.5) * stage.clientWidth}px, ${(-v.y * 0.5 + 0.5) * stage.clientHeight}px) translate(-50%, 0)`
      L.className = 'lbl3d' + (i === step ? ' on' : '') + (done[i] ? ' ok' : '') + (open ? '' : ' lock')
    })
    paths.forEach((dots, i) => dots.forEach((d) => (d.material = done[i] ? dotOn : dotOff)))

    // Marcador de misión
    const a = sprites[step]
    marker.position.set(POS[step].x, TOP + a.userData.h + 0.45 + (reduce ? 0 : Math.sin(t * 3) * 0.1) + (a.position.y - TOP), POS[step].z)
    if (!reduce) marker.rotation.y += dt * 2

    // El guion vuela en arco y da vueltas
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.1)
      const e = fly.t < 0.5 ? 2 * fly.t * fly.t : 1 - Math.pow(-2 * fly.t + 2, 2) / 2
      script.position.lerpVectors(fly.a, fly.b, e)
      script.position.y += Math.sin(e * Math.PI) * 2.4
      script.rotation.set(Math.sin(e * Math.PI) * 0.6, e * Math.PI * 4, 0)
      if (fly.t === 1) {
        script.rotation.set(0, 0, 0)
        fly = null
        hop(S.step)
      }
    } else if (!reduce) {
      script.position.y = handPos(S.step).y + sprites[S.step].position.y - TOP + Math.sin(t * 2.5) * 0.04
      script.rotation.y = Math.sin(t * 0.8) * 0.25
    }

    // Lienzo del caballete con el color del tema, y pantallas con el video (15 veces por segundo)
    easelMat.color.copy(themeColor.set(S.themes[S.theme].bg))
    if (tick++ % 4 === 0) {
      const cv = document.getElementById('cv')
      miniCtx.drawImage(cv, 0, 0, mini.width, mini.height)
      screenTex.needsUpdate = true
    }

    renderer.render(scene, camera)
  }
  loop()
}
