import { Area, AreaChart, ResponsiveContainer } from 'recharts'

/** Curva del patrimonio del Inicio. Vive aparte para que la librería de gráficas se descargue después de que la pantalla ya se vea. */
export default function HeroChart({ data }: { data: { v: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="patrimonio" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-soft)" stopOpacity={0.55} />
            <stop offset="100%" stopColor="var(--color-brand-soft)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke="var(--color-brand-soft)" strokeWidth={2} fill="url(#patrimonio)" isAnimationActive />
      </AreaChart>
    </ResponsiveContainer>
  )
}
