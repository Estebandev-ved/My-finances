import { useEffect, useRef } from 'react'

/** Qué widget gratuito de TradingView se dibuja. */
type Kind = 'advanced-chart' | 'ticker-tape'

const isDark = () => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(document.body).backgroundColor)
  return !m || (Number(m[1]) + Number(m[2]) + Number(m[3])) / 3 < 128
}

/**
 * Widget de TradingView (gráficas y precios en vivo). Carga el script de TradingView dentro de este recuadro: ellos
 * dibujan y actualizan los precios; Myfinance no los recibe ni los guarda. Solo se monta cuando la persona lo pide.
 */
export function TradingViewWidget({ kind, config, height }: { kind: Kind; config: Record<string, unknown>; height: number }) {
  const box = useRef<HTMLDivElement>(null)
  const key = JSON.stringify(config)

  useEffect(() => {
    const el = box.current
    if (!el) return
    el.innerHTML = '<div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>'
    const s = document.createElement('script')
    s.src = `https://s3.tradingview.com/external-embedding/embed-widget-${kind}.js`
    s.async = true
    s.text = JSON.stringify({ colorTheme: isDark() ? 'dark' : 'light', theme: isDark() ? 'dark' : 'light', locale: 'es', isTransparent: true, width: '100%', height: '100%', ...JSON.parse(key) })
    el.appendChild(s)
    return () => {
      el.innerHTML = ''
    }
  }, [kind, key])

  return <div ref={box} className="tradingview-widget-container overflow-hidden rounded-lg border border-line" style={{ height }} aria-label="Gráfica de TradingView" />
}
