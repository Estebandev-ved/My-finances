import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Download, FileText, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { LoadingScene } from '../components/LoadingScene'
import { SubPage } from '../components/SubPage'
import { useBusinesses } from '../lib/business'
import { db, type Tx } from '../lib/db'
import { formatCop } from '../lib/format'
import { useNow } from '../lib/clock'

const monthFmt = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' })
const dateFmt = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const TYPE_LABEL: Record<Tx['type'], string> = { income: 'Ingreso', expense: 'Gasto', sale: 'Venta' }

const sum = (l: Tx[]) => l.reduce((s, t) => s + t.amount, 0)

function summarize(txs: Tx[]) {
  const income = sum(txs.filter((t) => t.type !== 'expense'))
  const expense = sum(txs.filter((t) => t.type === 'expense'))
  const byCat = new Map<string, number>()
  for (const t of txs) if (t.type === 'expense') byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
  return {
    income,
    expense,
    net: income - expense,
    rate: income > 0 ? Math.round(((income - expense) / income) * 100) : null,
    categories: [...byCat].sort((a, z) => z[1] - a[1]),
  }
}

function delta(now: number, before: number) {
  if (before === 0) return now === 0 ? null : 100
  return Math.round(((now - before) / before) * 100)
}

const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

/** CSV con ; y BOM: Excel en español lo abre bien con tildes. */
function downloadCsv(txs: Tx[], accountName: Map<number, string>, filename: string) {
  const rows = [['Fecha', 'Tipo', 'Categoría', 'Cuenta', 'Monto (COP)', 'Nota', 'Etiquetas', 'Lugar (lat,lng)']]
  for (const t of txs) rows.push([dateFmt.format(t.date), TYPE_LABEL[t.type], t.category, accountName.get(t.accountId) ?? '', String(t.type === 'expense' ? -t.amount : t.amount), t.note ?? '', (t.tags ?? []).join(' '), t.place ? `${t.place.lat},${t.place.lng}` : ''])
  const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ReportsPage() {
  const txs = useLiveQuery(() => db.transactions.orderBy('date').toArray())
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const [offset, setOffset] = useState(0)
  const businesses = useBusinesses()

  const clock = useNow()
  const data = useMemo(() => {
    if (!txs || !businesses) return null
    const base = new Date(clock)
    const start = new Date(base.getFullYear(), base.getMonth() + offset, 1)
    const end = new Date(base.getFullYear(), base.getMonth() + offset + 1, 1)
    const prevStart = new Date(base.getFullYear(), base.getMonth() + offset - 1, 1)
    const inRange = (a: Date, b: Date) => txs.filter((t) => t.date >= a.getTime() && t.date < b.getTime())
    const cur = inRange(start, end)
    const days = Array.from({ length: new Date(end.getTime() - 1).getDate() }, (_, i) => ({ d: i + 1, v: 0 }))
    for (const t of cur) if (t.type === 'expense') days[new Date(t.date).getDate() - 1].v += t.amount
    const biz = businesses.map((b) => {
      const sales = sum(cur.filter((t) => (t.type === 'sale' || t.type === 'income') && t.category === b.saleCat))
      const costs = sum(cur.filter((t) => t.type === 'expense' && t.category === b.costCat))
      return { b, sales, costs, profit: sales - costs }
    })
    return { start, cur, now: summarize(cur), before: summarize(inRange(prevStart, start)), days, biz, top: cur.filter((t) => t.type === 'expense').sort((a, z) => z.amount - a.amount).slice(0, 5) }
  }, [txs, offset, businesses, clock])

  const accountName = new Map(accounts?.map((a) => [a.id, a.name]))
  const raw = data ? monthFmt.format(data.start) : ''
  const label = raw.charAt(0).toUpperCase() + raw.slice(1)

  return (
    <SubPage
      title="Reportes"
      right={
        <div className="no-print flex gap-2">
          <button aria-label="Guardar como PDF" onClick={() => window.print()} className="flex size-11 items-center justify-center rounded-full border border-line bg-surface">
            <FileText size={18} />
          </button>
        </div>
      }
    >
      <div className="no-print flex items-center justify-between rounded-2xl border border-line bg-surface p-1.5">
        <button aria-label="Mes anterior" onClick={() => setOffset((o) => o - 1)} className="flex size-9 items-center justify-center rounded-xl bg-elevated">
          <ChevronLeft size={18} />
        </button>
        <span className="font-display text-base font-bold">{label}</span>
        <button aria-label="Mes siguiente" onClick={() => setOffset((o) => Math.min(0, o + 1))} disabled={offset >= 0} className="flex size-9 items-center justify-center rounded-xl bg-elevated disabled:opacity-30">
          <ChevronRight size={18} />
        </button>
      </div>
      <h2 className="print-only hidden font-display text-xl font-bold">Myfinance · {label}</h2>

      {!data ? (
        <LoadingScene kind="count" label="Armando tu reporte…" />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3">
            <Kpi label="Ingresos" value={formatCop(data.now.income)} tone="text-income" change={delta(data.now.income, data.before.income)} goodWhenUp />
            <Kpi label="Gastos" value={formatCop(data.now.expense)} tone="text-expense" change={delta(data.now.expense, data.before.expense)} />
            <Kpi label="Te quedó" value={formatCop(data.now.net)} tone={data.now.net < 0 ? 'text-expense' : ''} change={null} />
            <Kpi label="Ahorraste" value={data.now.rate === null ? '—' : `${data.now.rate}%`} tone="" change={data.now.rate !== null && data.before.rate !== null ? data.now.rate - data.before.rate : null} goodWhenUp points />
          </section>

          <section className="rounded-3xl border border-line bg-surface p-4">
            <h2 className="h-mark font-display text-base font-bold">En qué gastaste</h2>
            {data.now.categories.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Sin gastos este mes.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {data.now.categories.map(([c, v]) => (
                  <li key={c}>
                    <div className="flex justify-between text-sm">
                      <span>{c}</span>
                      <span className="tabular text-muted">
                        {formatCop(v)} · {Math.round((v / data.now.expense) * 100)}%
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-elevated">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${(v / data.now.categories[0][1]) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border border-line bg-surface p-4">
            <h2 className="h-mark font-display text-base font-bold">Gasto por día</h2>
            <div className="mt-2 h-32" role="img" aria-label="Gasto diario del mes">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.days} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                  <XAxis dataKey="d" axisLine={false} tickLine={false} interval={4} tick={{ fill: '#9a9aa5', fontSize: 10 }} />
                  <Tooltip cursor={{ fill: '#ffffff10' }} contentStyle={{ background: '#1f1f25', border: '1px solid #2a2a32', borderRadius: 12, fontSize: 12 }} formatter={(v) => formatCop(Number(v))} labelFormatter={(d) => `Día ${d}`} />
                  <Bar dataKey="v" name="Gasto" fill="#ff6b7a" radius={[3, 3, 0, 0]} minPointSize={1} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {data.biz.some((b) => b.sales > 0 || b.costs > 0) && (
            <section className="rounded-3xl border border-line bg-surface p-4">
              <h2 className="h-mark font-display text-base font-bold">Tus negocios</h2>
              <ul className="mt-2 divide-y divide-line">
                {data.biz.map(({ b, sales, costs, profit }) => (
                  <li key={b.id} className="flex items-center justify-between py-2 text-sm">
                    <span>{b.label}</span>
                    <span className="tabular text-xs text-muted">
                      {formatCop(sales)} − {formatCop(costs)} = <b className={profit < 0 ? 'text-expense' : 'text-income'}>{formatCop(profit)}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.top.length > 0 && (
            <section className="rounded-3xl border border-line bg-surface p-4">
              <h2 className="h-mark font-display text-base font-bold">Tus 5 gastos más grandes</h2>
              <ol className="mt-2 divide-y divide-line">
                {data.top.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="truncate pr-3">{t.note ?? t.category}</span>
                    <span className="tabular font-semibold text-expense">−{formatCop(t.amount)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="no-print grid grid-cols-2 gap-2">
            <button onClick={() => downloadCsv(data.cur, accountName, `myfinance-${data.start.getFullYear()}-${String(data.start.getMonth() + 1).padStart(2, '0')}.csv`)} className="flex items-center justify-center gap-2 rounded-2xl bg-elevated py-3 text-sm font-semibold">
              <Download size={16} /> Este mes (Excel)
            </button>
            <button onClick={() => txs && downloadCsv([...txs].reverse(), accountName, 'myfinance-todo.csv')} className="flex items-center justify-center gap-2 rounded-2xl bg-elevated py-3 text-sm font-semibold">
              <Download size={16} /> Todo (Excel)
            </button>
          </section>
          <p className="no-print px-1 text-[11px] text-muted">El archivo se abre en Excel o Google Sheets. Para el PDF toca el ícono de arriba y elige "Guardar como PDF" (en iPhone: Compartir → Guardar en Archivos).</p>
        </>
      )}
    </SubPage>
  )
}

function Kpi({ label, value, tone, change, goodWhenUp, points }: { label: string; value: string; tone: string; change: number | null; goodWhenUp?: boolean; points?: boolean }) {
  const good = change === null ? null : goodWhenUp ? change >= 0 : change <= 0
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-[11px] text-muted">{label}</p>
      <p className={`tabular mt-1 font-display text-xl font-bold ${tone}`}>{value}</p>
      {change !== null && change !== 0 && (
        <p className={`mt-1 flex items-center gap-1 text-[11px] ${good ? 'text-income' : 'text-expense'}`}>
          {change > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {change > 0 ? '+' : ''}
          {change}
          {points ? ' pts' : '%'} vs mes anterior
        </p>
      )}
    </div>
  )
}
