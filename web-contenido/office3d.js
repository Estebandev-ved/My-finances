/* Oficina del Estudio: ventanales de piso a techo con vista al Valle de Aburrá (Medellín). */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

/** Pinta el valle: montañas en capas, casitas de ladrillo en las laderas, el centro, el Coltejer y el Metrocable. */
function paintMedellin(dark) {
  const W = 2048, H = 1024
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const r = rng(20251201)

  // Cielo: tarde dorada o noche
  const sky = g.createLinearGradient(0, 0, 0, H * 0.75)
  if (dark) {
    sky.addColorStop(0, '#081226'); sky.addColorStop(0.6, '#1B2D52'); sky.addColorStop(1, '#3A4A78')
  } else {
    sky.addColorStop(0, '#7FB2E6'); sky.addColorStop(0.55, '#BFD8EE'); sky.addColorStop(1, '#F7D9A8')
  }
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  if (dark) {
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`
      g.fillRect(r() * W, r() * H * 0.45, 2, 2)
    }
    g.fillStyle = '#F4F1E4'
    g.beginPath(); g.arc(1640, 170, 38, 0, 7); g.fill()
  } else {
    const sun = g.createRadialGradient(1500, 430, 10, 1500, 430, 260)
    sun.addColorStop(0, 'rgba(255,240,200,1)'); sun.addColorStop(0.15, 'rgba(255,224,160,.9)'); sun.addColorStop(1, 'rgba(255,224,160,0)')
    g.fillStyle = sun
    g.fillRect(1200, 150, 600, 600)
    g.fillStyle = 'rgba(255,255,255,.75)'
    for (let i = 0; i < 9; i++) {
      const x = r() * W, y = 80 + r() * 220
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 38, y + Math.sin(k) * 10, 60, 22, 0, 0, 7); g.fill() }
    }
  }

  // Cordillera alrededor del valle; en las laderas, casitas de ladrillo (de noche, sus luces)
  const ridge = (base, amp, color, seed, houses) => {
    const rr = rng(seed)
    const ph = [rr() * 6, rr() * 6, rr() * 6]
    const y = (x) => base - amp * (0.55 * Math.sin(x / 260 + ph[0]) + 0.3 * Math.sin(x / 120 + ph[1]) + 0.15 * Math.sin(x / 47 + ph[2]) + 0.35 * Math.pow(Math.abs(x - W / 2) / (W / 2), 1.6))
    g.fillStyle = color
    g.beginPath(); g.moveTo(0, H)
    for (let x = 0; x <= W; x += 8) g.lineTo(x, y(x))
    g.lineTo(W, H); g.closePath(); g.fill()
    for (let i = 0; i < houses; i++) {
      const x = rr() * W
      const top = y(x)
      const yy = top + 8 + rr() * (H * 0.86 - top) * 0.9
      if (yy > H * 0.86) continue
      if (dark) {
        g.fillStyle = rr() < 0.75 ? `rgba(255,${(190 + rr() * 50) | 0},110,${0.55 + rr() * 0.45})` : 'rgba(180,210,255,.6)'
        g.fillRect(x, yy, 3, 3)
      } else {
        g.fillStyle = ['#B85C38', '#C8693F', '#D98F5C', '#E3A97C', '#F1E4D3', '#A8553A'][(rr() * 6) | 0]
        g.fillRect(x, yy, 6 + rr() * 6, 4 + rr() * 4)
      }
    }
    return y
  }
  ridge(560, 230, dark ? '#16243F' : '#9DB3C2', 7, 0)
  ridge(640, 200, dark ? '#132039' : '#7FA088', 11, 900)
  const nearY = ridge(740, 150, dark ? '#101B31' : '#5F8B60', 23, 1400)

  // Metrocable subiendo la montaña de la derecha
  const x0 = 1180, y0 = 860, x1 = 1900, y1 = nearY(1900) + 30
  const cy = (y0 + y1) / 2 + 40
  const at = (t) => [x0 + (x1 - x0) * t, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]
  g.strokeStyle = dark ? 'rgba(200,215,240,.5)' : 'rgba(40,50,60,.55)'
  g.lineWidth = 2
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, cy, x1, y1); g.stroke()
  for (let k = 1; k <= 3; k++) {
    const [x, y] = at(k / 4)
    g.fillStyle = dark ? '#566887' : '#4A5563'
    g.fillRect(x - 3, y, 6, 60)
  }
  for (let k = 0; k < 6; k++) {
    const [x, y] = at(0.08 + k * 0.16)
    g.fillStyle = dark ? 'rgba(255,230,170,.9)' : '#E7ECEF'
    g.fillRect(x - 9, y + 6, 18, 14)
    g.fillStyle = dark ? '#2A3A55' : '#7A8794'
    g.fillRect(x - 1, y, 2, 7)
  }

  // El centro de la ciudad
  const build = (x, w, h, col) => {
    const top = H * 0.9 - h
    g.fillStyle = col
    g.fillRect(x, top, w, h)
    for (let wy = top + 10; wy < H * 0.9 - 8; wy += 16) {
      for (let wx = x + 6; wx < x + w - 6; wx += 12) {
        if (dark) {
          if (r() < 0.55) { g.fillStyle = r() < 0.8 ? 'rgba(255,214,140,.9)' : 'rgba(190,220,255,.8)'; g.fillRect(wx, wy, 5, 7) }
        } else {
          g.fillStyle = 'rgba(70,100,130,.35)'
          g.fillRect(wx, wy, 5, 8)
        }
      }
    }
  }
  const tones = dark ? ['#1A2742', '#1E2D4B', '#16223A', '#22324F'] : ['#E8E4DC', '#D7D2C8', '#C9B8A6', '#F2EEE7', '#B9C3CC', '#D0A584']
  for (let x = -20; x < W; x += 34 + r() * 40) {
    const w = 30 + r() * 46
    const center = 1 - Math.min(1, Math.abs(x - 820) / 900)
    build(x, w, 40 + r() * 110 + center * 170, tones[(r() * tones.length) | 0])
  }
  // Edificio Coltejer: torre delgada rematada en punta de aguja
  {
    const x = 790, w = 70, top = H * 0.9 - 430
    g.fillStyle = dark ? '#24365A' : '#C9CED4'
    g.fillRect(x, top + 80, w, 350)
    g.beginPath(); g.moveTo(x, top + 82); g.lineTo(x + w / 2, top - 40); g.lineTo(x + w, top + 82); g.closePath(); g.fill()
    g.fillStyle = dark ? '#1B2D52' : '#BFD8EE' // el ojo de la aguja
    g.beginPath(); g.ellipse(x + w / 2, top + 20, 9, 26, 0, 0, 7); g.fill()
    for (let wy = top + 95; wy < H * 0.9 - 8; wy += 14) {
      g.fillStyle = dark ? (r() < 0.6 ? 'rgba(255,214,140,.9)' : 'rgba(40,60,90,1)') : 'rgba(70,100,130,.4)'
      g.fillRect(x + 8, wy, w - 16, 5)
    }
  }
  // Calima sobre el valle
  const haze = g.createLinearGradient(0, H * 0.6, 0, H)
  haze.addColorStop(0, dark ? 'rgba(20,35,60,0)' : 'rgba(247,217,168,0)')
  haze.addColorStop(1, dark ? 'rgba(20,35,60,.35)' : 'rgba(247,225,190,.35)')
  g.fillStyle = haze
  g.fillRect(0, H * 0.6, W, H * 0.4)
  return c
}

export function buildOffice(scene, { dark, mat, add }) {
  // Piso de madera en tablas
  const fc = document.createElement('canvas')
  fc.width = 512
  fc.height = 512
  const f = fc.getContext('2d')
  const r = rng(42)
  for (let y = 0; y < 512; y += 32) {
    for (let x = -((y / 32) % 2) * 96; x < 512; x += 192) {
      const base = dark ? [58, 44, 36] : [196, 152, 110]
      const v = (r() - 0.5) * 26
      f.fillStyle = `rgb(${(base[0] + v) | 0},${(base[1] + v) | 0},${(base[2] + v) | 0})`
      f.fillRect(x, y, 190, 30)
    }
  }
  const floorTex = new THREE.CanvasTexture(fc)
  floorTex.colorSpace = THREE.SRGBColorSpace
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping
  floorTex.repeat.set(6, 5)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.z = 6
  floor.receiveShadow = true
  scene.add(floor)

  // Tapete azul bajo las estaciones
  const rug = new THREE.Mesh(new THREE.CircleGeometry(9.5, 64), new THREE.MeshStandardMaterial({ color: dark ? 0x1d2f4d : 0x2a5ea8, roughness: 1 }))
  rug.rotation.x = -Math.PI / 2
  rug.scale.set(1.25, 0.6, 1)
  rug.position.set(0, 0.01, -0.6)
  rug.receiveShadow = true
  scene.add(rug)

  // La ciudad detrás de los vidrios (sin luz ni niebla: es un paisaje pintado)
  const cityTex = new THREE.CanvasTexture(paintMedellin(dark))
  cityTex.colorSpace = THREE.SRGBColorSpace
  const city = new THREE.Mesh(new THREE.PlaneGeometry(64, 32), new THREE.MeshBasicMaterial({ map: cityTex, fog: false, toneMapped: false }))
  city.position.set(0, 6.2, -22)
  scene.add(city)

  // Ventanales de piso a techo
  const Z = -10.5
  const frameMat = mat(dark ? 0x0d1524 : 0x2b3442)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), new THREE.MeshStandardMaterial({ color: dark ? 0x6f8fc0 : 0xdcefff, transparent: true, opacity: dark ? 0.08 : 0.12, roughness: 0.05, metalness: 0.3 }))
  glass.position.set(0, 4.5, Z + 0.05)
  scene.add(glass)
  for (let x = -20; x <= 20; x += 3.4) add(new THREE.BoxGeometry(0.14, 9, 0.2), frameMat, x, 4.5, Z)
  add(new THREE.BoxGeometry(40, 0.14, 0.2), frameMat, 0, 2.6, Z)
  add(new THREE.BoxGeometry(40, 0.35, 0.3), frameMat, 0, 9, Z)
  add(new THREE.BoxGeometry(40, 0.45, 0.5), mat(dark ? 0x1a2436 : 0xe9e4dc), 0, 0.22, Z + 0.1)
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.3, 9.4, 24), mat(dark ? 0x172338 : 0xf2efe9), sx * 20, 4.7, 1.5)

  // Plantas en materas
  const pot = mat(dark ? 0x2a2f3a : 0xf4f1ec)
  const leaf = [mat(0x3f7f4a), mat(0x4f9a5a), mat(0x2f6b3d)]
  for (const [x, z, s] of [[-9.6, -8.6, 1.2], [9.4, -8.4, 1.4], [-12.5, -3, 1], [12.6, -2.5, 1.1]]) {
    add(new THREE.CylinderGeometry(0.42 * s, 0.32 * s, 0.8 * s, 16), pot, x, 0.4 * s, z)
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2
      add(new THREE.IcosahedronGeometry((0.32 + (k % 3) * 0.08) * s, 0), leaf[k % 3], x + Math.cos(a) * 0.3 * s, (1.05 + (k % 3) * 0.35) * s, z + Math.sin(a) * 0.3 * s)
    }
  }

  // Lámparas colgantes cálidas
  for (const x of [-7, 0, 7]) {
    add(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), frameMat, x, 7.9, -3)
    const shade = add(new THREE.ConeGeometry(0.55, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xf5b82e, emissive: 0xf5b82e, emissiveIntensity: dark ? 0.9 : 0.3, side: THREE.DoubleSide }), x, 6.65, -3)
    shade.castShadow = false
    if (dark) {
      const lamp = new THREE.PointLight(0xffd59a, 6, 9, 1.6)
      lamp.position.set(x, 6.2, -3)
      scene.add(lamp)
    }
  }

  // Sofá para descansar (derecha)
  const sofaMat = mat(dark ? 0x3a4f75 : 0x5b7fb8)
  add(new THREE.BoxGeometry(3.2, 0.45, 1.1), sofaMat, 12.4, 0.42, 2.6)
  add(new THREE.BoxGeometry(3.2, 0.9, 0.3), sofaMat, 12.4, 0.85, 3.15)
  for (const x of [10.7, 14.1]) add(new THREE.BoxGeometry(0.3, 0.7, 1.1), sofaMat, x, 0.55, 2.6)
  add(new THREE.BoxGeometry(1.2, 0.35, 0.7), mat(dark ? 0x2b2f38 : 0xb07a4f), 12.4, 0.18, 0.9) // mesita

  // Cafetera sobre un mueble (izquierda)
  add(new THREE.BoxGeometry(1.8, 1.0, 0.8), mat(dark ? 0x232c3b : 0xe9e4dc), -12.6, 0.5, 1.5)
  add(new THREE.BoxGeometry(0.5, 0.6, 0.4), mat(0x1d2433), -12.9, 1.3, 1.45)
  add(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 12), mat(0xffffff), -12.3, 1.08, 1.6)
  add(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 12), mat(0xf5b82e), -12.05, 1.08, 1.4)

  // Repisa de trofeos: uno por video producido (hasta 12)
  const shelfX = 13.6, shelfZ = -7.6
  add(new THREE.BoxGeometry(3.4, 3.0, 0.5), mat(dark ? 0x1f2a3d : 0xf2efe9), shelfX, 1.5, shelfZ - 0.1)
  for (const y of [0.9, 1.9, 2.9]) add(new THREE.BoxGeometry(3.2, 0.08, 0.55), mat(dark ? 0x3a3020 : 0xb07a4f), shelfX, y, shelfZ + 0.05)
  const gold = new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.6, roughness: 0.3, flatShading: true })
  const trophies = []
  for (let i = 0; i < 12; i++) {
    const t = new THREE.Group()
    const row = Math.floor(i / 4), col = i % 4
    t.position.set(shelfX - 1.2 + col * 0.8, 0.95 + row * 1.0, shelfZ + 0.1)
    add(new THREE.CylinderGeometry(0.08, 0.12, 0.1, 10), gold, 0, 0.05, 0, t)
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), gold, 0, 0.18, 0, t)
    add(new THREE.CylinderGeometry(0.18, 0.08, 0.26, 12), gold, 0, 0.4, 0, t)
    t.visible = false
    scene.add(t)
    trophies.push(t)
  }

  // Letrero de neón sobre los ventanales (se enciende al tercer video)
  const nc = document.createElement('canvas')
  nc.width = 1024
  nc.height = 200
  const n = nc.getContext('2d')
  n.font = '600 120px Georgia, serif'
  n.textAlign = 'center'
  n.shadowColor = '#F5B82E'
  n.shadowBlur = 30
  n.fillStyle = '#FFE7A8'
  n.fillText('Myfinance', 512, 140)
  const neonTex = new THREE.CanvasTexture(nc)
  neonTex.colorSpace = THREE.SRGBColorSpace
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(5, 1), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, toneMapped: false }))
  neon.position.set(-6.5, 7.9, -10.2)
  neon.visible = false
  scene.add(neon)

  /** Lugares a donde caminan los personajes en su tiempo libre. */
  const V = (x, z) => new THREE.Vector3(x, 0, z)
  const pois = {
    window: [V(-8, -8.6), V(-3.5, -8.8), V(3.5, -8.8), V(7.5, -8.6), V(-13, -8.4)],
    plant: [V(-8.6, -7.6), V(8.2, -7.4), V(-11.5, -2.2), V(11.5, -1.6)],
    coffee: [V(-12.4, 2.6), V(-11.2, 2.3)],
    sofa: [V(11.4, 2.5), V(12.4, 2.5), V(13.4, 2.5)],
    trophies: [V(13.0, -6.4), V(14.2, -6.4)],
    wander: [V(-6, 4), V(0, 5), V(6, 4.5), V(-9, -4.5), V(9, -4.5), V(0, -7.5)],
  }
  return {
    pois,
    setProgress(videos) {
      trophies.forEach((t, i) => (t.visible = i < videos))
      neon.visible = videos >= 3
    },
  }
}
