/** Texto de la foto del mundo: solo etapa y racha, nunca montos ni datos personales. */
export function shareCaption(a: { stageName: string; streak: number }): string {
  const streak = a.streak >= 2 ? ` · Racha de ${a.streak} días` : ''
  return `${a.stageName}${streak}`
}

const toDataUrl = async (href: string): Promise<string> => {
  const res = await fetch(href)
  const text = await res.text()
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(text)))}`
}

/** Dibuja la escena del mundo en una imagen PNG con un pie de foto. Todo pasa en el teléfono. */
export async function worldPhoto(svg: SVGSVGElement, caption: string): Promise<Blob> {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')
  const vb = svg.viewBox.baseVal
  const W = 1080
  const H = Math.round((W * vb.height) / vb.width)
  clone.setAttribute('width', String(W))
  clone.setAttribute('height', String(H))
  // Las imágenes externas (vecinos) no cargan dentro de un SVG: se incrustan como datos
  await Promise.all(
    [...clone.querySelectorAll('image')].map(async (img) => {
      const href = img.getAttribute('href')
      if (href && !href.startsWith('data:')) img.setAttribute('href', await toDataUrl(href).catch(() => href))
    }),
  )
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => fail(new Error('No se pudo armar la imagen.'))
      i.src = url
    })
    const FOOT = 150
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H + FOOT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Tu navegador no puede armar la imagen.')
    ctx.fillStyle = '#0e1213'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, W, H)
    ctx.fillStyle = '#f1f4f3'
    ctx.font = "700 46px 'Space Grotesk Variable', system-ui, sans-serif"
    ctx.textBaseline = 'middle'
    ctx.fillText(caption.slice(0, 48), 48, H + 56)
    ctx.fillStyle = '#5cc4b2'
    ctx.font = "700 34px 'Space Grotesk Variable', system-ui, sans-serif"
    ctx.fillText('Myfinance · Mi mundo', 48, H + 108)
    return await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('No se pudo guardar la imagen.'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Comparte la foto con el menú del celular; si no se puede, la descarga. */
export async function shareWorldPhoto(blob: Blob, text: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], 'mi-mundo-myfinance.png', { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text })
      return 'shared'
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file.name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return 'downloaded'
}
