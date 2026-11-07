import { useLiveQuery } from 'dexie-react-hooks'
import { isFlexible, periodOf, readIncome, splitAmounts, useIncome, type IncomeProfile } from './income'
import { db, type Account, type Business, type Debt, type Pocket, type Tx } from './db'
import { formatCop } from './format'
import { personalFilter } from './myPeriod'
import { pocketPeriodStart } from './pockets'

const DAY = 86_400_000

export type Tone = 'good' | 'warn' | 'bad' | 'tip'

export interface Insight {
  id: string
  tone: Tone
  title: string
  body: string
  /** Ruta de la app donde la persona puede actuar */
  to?: string
  cta?: string
}

export interface CategorySlice {
  name: string
  amount: number
  share: number
  /** Lo gastado en esa categoría el mes pasado */
  prev: number
}

export interface CoachReport {
  income: number
  expense: number
  /** Cuánto se espera gastar al cierre del mes; null si aún no hay de dónde calcular */
  spendProjected: number | null
  /** Lo que sobraría (o faltaría) al cierre del mes */
  balanceProjected: number | null
  /** Cuánto puede gastar por día lo que resta del mes sin pasarse */
  perDay: number | null
  daysLeft: number
  savingsRate: number | null
  topCategories: CategorySlice[]
  insights: Insight[]
  /** 0 a 100: ahorro, ritmo del mes y hábito de anotar */
  score: number
  level: string
  /** Hay suficientes movimientos para que los consejos sirvan */
  enough: boolean
}

interface Input {
  txs: Tx[]
  accounts: Account[]
  pockets: Pocket[]
  debts: Debt[]
  businesses: Business[]
  now: number
  /** Cómo le entra la plata; sin esto se usa el que la persona guardó */
  profile?: IncomeProfile
}

/** Categorías que casi nunca se pueden recortar: no se sugiere bajarlas. */
const FIXED = /arriendo|renta|alquiler|servicio|matr[ií]cula|deuda|cuota|pr[eé]stamo|impuesto|seguro|salud|admin/i

const sum = (l: Tx[]) => l.reduce((s, t) => s + t.amount, 0)
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const roundK = (n: number) => Math.round(n / 1000) * 1000

function byCategory(expenses: Tx[]) {
  const m = new Map<string, number>()
  for (const t of expenses) m.set(t.category, (m.get(t.category) ?? 0) + t.amount)
  return m
}

const levelOf = (score: number) => (score >= 80 ? 'Crack del ahorro' : score >= 60 ? 'Vas bien' : score >= 40 ? 'Armando tu base' : 'Empezando')

/**
 * Analiza los movimientos personales del mes y arma consejos con reglas simples.
 * Todo se calcula en el teléfono: no sale ningún dato.
 * Los negocios (ventas, insumos y cuentas del negocio) se dejan por fuera: esto mira la plata de la persona.
 */
export function analyzeCoach({ txs, accounts, pockets, debts, businesses, now, profile = readIncome() }: Input): CoachReport {
  const personal = txs.filter(personalFilter(accounts, businesses))

  // El "mes" de la persona es su ciclo de pago (quincena, semana…); sin fecha de pago es el mes de calendario
  const cycle = periodOf(profile, now)
  const monthStart = cycle.start
  const prevStart = cycle.prevStart
  const daysInMonth = cycle.days
  const dayOfMonth = cycle.dayIn
  const daysLeft = cycle.daysLeft

  const cur = personal.filter((t) => t.date >= monthStart)
  const prev = personal.filter((t) => t.date >= prevStart && t.date < monthStart)
  const curExp = cur.filter((t) => t.type === 'expense')
  const prevExp = prev.filter((t) => t.type === 'expense')

  const income = sum(cur.filter((t) => t.type === 'income'))
  const expense = sum(curExp)
  const prevIncome = sum(prev.filter((t) => t.type === 'income'))
  const prevExpense = sum(prevExp)

  const enough = cur.length >= 5 || personal.length >= 12
  const lowConfidence = dayOfMonth < Math.min(5, Math.ceil(daysInMonth / 3)) || curExp.length < 4

  // Lo que se espera que entre en el ciclo: si ya entró algo pero menos de lo habitual, se cuenta lo habitual
  // (así un sueldo que aún no llega completo no te hace ver en rojo)
  const typical = profile.typical ?? 0
  const expectedIncome = income > 0 ? Math.max(income, typical) : prevIncome > 0 ? prevIncome : typical
  const incomePending = expectedIncome > 0 && income > 0 && income < expectedIncome * 0.8

  // Proyección de cierre de mes: los gastos únicos (arriendo, una compra grande) ya pasaron y no se repiten cada día
  const bigCut = expectedIncome > 0 ? expectedIncome * 0.2 : Infinity
  const oneOff = sum(curExp.filter((t) => t.oneOff || FIXED.test(t.category) || t.amount >= bigCut))
  // Lo que la persona marcó como "de una sola vez" no cuenta para el ahorro ni para decir que se pasó
  const flagged = sum(curExp.filter((t) => t.oneOff))
  let spendProjected: number | null = null
  if (expense > 0 || prevExpense > 0) {
    const pace = oneOff + ((expense - oneOff) / dayOfMonth) * daysInMonth
    spendProjected = lowConfidence && prevExpense > 0 ? Math.max(expense, prevExpense) : Math.max(expense, pace)
  }
  const balanceProjected = spendProjected !== null && expectedIncome > 0 ? expectedIncome - spendProjected : null
  const perDay = expectedIncome > 0 && daysLeft > 0 ? Math.max(0, (expectedIncome - expense) / daysLeft) : null
  // Sin la plata completa del ciclo no se puede decir cuánto ahorras: se deja sin calcular
  const savingsRate = income > 0 && !incomePending ? Math.round(((income - (expense - flagged)) / income) * 100) : null
  const loggedDays = new Set(cur.map((t) => new Date(t.date).toDateString())).size

  // Categorías
  const catNow = byCategory(curExp)
  const catPrev = byCategory(prevExp)
  const topCategories: CategorySlice[] = [...catNow]
    .sort((a, z) => z[1] - a[1])
    .slice(0, 5)
    .map(([name, amount]) => ({ name, amount, share: expense > 0 ? amount / expense : 0, prev: catPrev.get(name) ?? 0 }))

  const insights: Insight[] = []

  // Lo bueno primero: anotar ya es ganar, y bajar un gasto se celebra
  if (loggedDays >= 2) {
    insights.push({
      id: 'habit',
      tone: 'good',
      title: `Llevas ${loggedDays} días anotando`,
      body: 'Eso ya es lo más difícil. Lo que se ve se puede mejorar, y tú ya estás mirando tu plata de frente.',
    })
  }
  if (enough && dayOfMonth >= Math.min(10, Math.round(daysInMonth / 2))) {
    const dropped = [...catPrev]
      .filter(([name, before]) => before >= 30_000 && (catNow.get(name) ?? 0) <= before * 0.8 && before - (catNow.get(name) ?? 0) >= 20_000)
      .sort((a, z) => z[1] - a[1])[0]
    if (dropped) {
      insights.push({
        id: 'dropped',
        tone: 'good',
        title: `Bajaste en ${dropped[0]}`,
        body: `Vas en ${formatCop(catNow.get(dropped[0]) ?? 0)} y el mes pasado fueron ${formatCop(dropped[1])}. Esa diferencia se queda contigo.`,
      })
    }
  }
  if (incomePending) {
    insights.push({
      id: 'income-pending',
      tone: 'tip',
      title: 'Aún falta que llegue tu plata del ciclo',
      body: `Te han entrado ${formatCop(income)} y lo habitual es cerca de ${formatCop(expectedIncome)}. Calculo tu mes con lo habitual y lo ajusto cuando llegue el resto.`,
      to: '/nuevo?tipo=income',
      cta: 'Anotar un ingreso',
    })
  }

  if (!enough) {
    insights.push({
      id: 'few',
      tone: 'tip',
      title: 'Anota unos días más',
      body: 'Con más movimientos puedo decirte en qué se te va la plata y cuánto te sobra. Anota cada gasto al momento, así no se te olvida ninguno.',
      to: '/nuevo',
      cta: 'Anotar un gasto',
    })
  }

  // Ritmo del mes
  if (enough && balanceProjected !== null && spendProjected !== null) {
    if (balanceProjected < 0) {
      insights.push({
        id: 'pace-bad',
        tone: 'bad',
        title: 'Un ajuste pequeño y llegas bien',
        body: `Si todo sigue igual, podrían faltarte ${formatCop(-balanceProjected)} al cierre. Es solucionable y aún hay tiempo.${daysLeft > 0 ? (perDay !== null && perDay >= 1000 ? ` Si gastas hasta ${formatCop(roundK(perDay))} por día, cuadras.` : ' Lo que te ha entrado ya se usó: deja en pausa lo no esencial hasta que llegue más plata.') : ''}`,
      })
    } else if (balanceProjected < expectedIncome * 0.1) {
      insights.push({
        id: 'pace-warn',
        tone: 'warn',
        title: 'Vas ajustado, pero llegas',
        body: `Te quedarían unos ${formatCop(balanceProjected)}. Para estar más tranquilo ante un imprevisto, aparta algo pequeño hoy.`,
        to: '/mas/presupuesto',
        cta: 'Ver bolsillos',
      })
    } else {
      insights.push({
        id: 'pace-good',
        tone: 'good',
        title: 'Vas bien para cerrar el mes',
        body: `A este ritmo te sobrarían unos ${formatCop(balanceProjected)}. Aparta una parte hoy en un bolsillo de ahorro antes de que se gaste.`,
        to: '/mas/presupuesto',
        cta: 'Apartar plata',
      })
    }
  }

  // Dónde se va la plata y qué se puede recortar
  if (enough && topCategories.length > 0) {
    const top = topCategories[0]
    if (top.share >= 0.3) {
      insights.push({
        id: 'top-cat',
        tone: 'tip',
        title: `${Math.round(top.share * 100)}% de tus gastos es ${top.name}`,
        body: `Es lo que más pesa este mes (${formatCop(top.amount)}). ${FIXED.test(top.name) ? 'Parece un gasto fijo, mejor revisa dónde más puedes ajustar.' : `Si lo bajas 15% ahorras unos ${formatCop(roundK(top.amount * 0.15))} al mes.`}`,
      })
    }
    const cuttable = topCategories.find((c) => !FIXED.test(c.name) && c !== top && c.amount >= 30_000)
    if (cuttable) {
      insights.push({
        id: 'cut',
        tone: 'tip',
        title: `Prueba recortar en ${cuttable.name}`,
        body: `Llevas ${formatCop(cuttable.amount)} este mes. Bajarlo una cuarta parte te deja ${formatCop(roundK(cuttable.amount * 0.25))} para tus metas.`,
        to: '/mas/metas',
        cta: 'Ver metas',
      })
    }
  }

  // Categorías que se dispararon frente al mes pasado
  if (enough && dayOfMonth >= Math.min(10, Math.round(daysInMonth / 2))) {
    const spike = [...catNow]
      .filter(([name, amount]) => {
        const before = catPrev.get(name) ?? 0
        return before >= 30_000 && amount > before * 1.3 && amount - before >= 30_000
      })
      .sort((a, z) => z[1] - a[1])[0]
    if (spike) {
      const before = catPrev.get(spike[0]) ?? 0
      insights.push({
        id: 'spike',
        tone: 'warn',
        title: `${spike[0]} se subió`,
        body: `Va en ${formatCop(spike[1])}, y todo el mes pasado fueron ${formatCop(before)} (+${Math.round(((spike[1] - before) / before) * 100)}%). ¿Fue algo puntual o se volvió costumbre?`,
      })
    }
  }

  // Gastos hormiga
  const small = curExp.filter((t) => t.amount <= 15_000)
  if (enough && small.length >= 8 && sum(small) >= expense * 0.1) {
    insights.push({
      id: 'ants',
      tone: 'warn',
      title: 'Gastos hormiga',
      body: `${small.length} compras chiquitas (menos de $15.000) suman ${formatCop(sum(small))} este mes. Son las que no se sienten pero se acumulan.`,
    })
  }

  // Ahorro
  if (savingsRate !== null && enough) {
    if (savingsRate >= 20) {
      insights.push({ id: 'save-good', tone: 'good', title: `Estás ahorrando ${savingsRate}%`, body: 'Vas por encima del 20% que se recomienda. Mantén el ritmo y pásalo a una meta para que no se diluya.', to: '/mas/metas', cta: 'Ver metas' })
    } else if (savingsRate < 0) {
      insights.push({ id: 'save-neg', tone: 'bad', title: 'Este ciclo salió más de lo que entró', body: `Han salido ${formatCop(expense - flagged - income)} más de lo que ha entrado. Le pasa a mucha gente y se arregla con poco: elige un gasto para pausar esta semana.` })
    } else if (savingsRate < 10) {
      insights.push({ id: 'save-low', tone: 'warn', title: `Ahorras ${savingsRate}%: buen comienzo`, body: 'Lo ideal es llegar a 10%, y 20% si se puede. Un monto fijo apenas te llegue la plata te sube rápido.', to: '/mas/presupuesto', cta: 'Armar bolsillo' })
    }
  }

  // Bolsillos de gasto
  for (const p of pockets) {
    if (p.kind !== 'spend' || !p.limit || !p.categories?.length) continue
    const from = pocketPeriodStart(p)
    const used = sum(curExp.filter((t) => p.categories!.includes(t.category) && (p.period !== 'half' || t.date >= from)))
    const pct = used / p.limit
    if (pct >= 1) insights.push({ id: `pocket-${p.id}`, tone: 'bad', title: `${p.name} ya llegó a su tope`, body: `Llevas ${formatCop(used)} de ${formatCop(p.limit)}. Para lo que queda del ciclo, mira si puedes mover algo de otro bolsillo.`, to: '/mas/presupuesto', cta: 'Ver bolsillos' })
    else if (pct >= 0.8) insights.push({ id: `pocket-${p.id}`, tone: 'warn', title: `${p.name} casi se acaba`, body: `Gastaste ${Math.round(pct * 100)}% del tope y aún quedan ${daysLeft} días.`, to: '/mas/presupuesto', cta: 'Ver bolsillos' })
  }

  // Peso de las cuotas de deudas
  const installments = debts.reduce((s, x) => s + (x.installment ?? 0), 0)
  if (installments > 0 && expectedIncome > 0 && installments / expectedIncome > 0.35) {
    insights.push({ id: 'debt', tone: 'warn', title: 'Las cuotas pesan mucho', body: `Pagas ${formatCop(installments)} al mes en cuotas, ${Math.round((installments / expectedIncome) * 100)}% de lo que te entra. Lo sano es no pasar de 30%.`, to: '/mas/patrimonio', cta: 'Ver deudas' })
  }

  // A quien le entra variable (rebusque, negocio, proyectos) se le ayuda a repartir apenas le llega
  if (enough && isFlexible(profile) && income > 0) {
    const parts = splitAmounts(income, profile.split)
    insights.push({
      id: 'flex-split',
      tone: 'tip',
      title: 'Aparta el ahorro apenas te llegue',
      body: `Este ciclo te han entrado ${formatCop(income)}. Con tu reparto ${profile.split.needs}·${profile.split.wants}·${profile.split.save}, para ahorro van ${formatCop(parts.save)}. Cuando la plata cambia, lo que se aparta primero es lo que se salva.`,
      to: '/mas/ingresos',
      cta: 'Ver mi reparto',
    })
  }
  if (enough && profile.kinds.includes('allowance') && daysLeft > 0 && perDay !== null && perDay >= 1000) {
    insights.push({ id: 'allowance', tone: 'tip', title: 'Tu mesada te tiene que durar', body: `Quedan ${daysLeft} días para la próxima. Si gastas unos ${formatCop(roundK(perDay))} por día llegas justo; lo que no gastes, a la alcancía.`, to: '/mas/presupuesto', cta: 'Ver bolsillos' })
  }

  // Puntaje: ahorro (50), ritmo del mes (30), hábito de anotar (20)
  const saveScore = savingsRate === null ? 20 : clamp((savingsRate / 20) * 50, 0, 50)
  const paceScore = balanceProjected === null || expectedIncome === 0 ? 15 : balanceProjected >= 0 ? 30 : clamp(30 + (balanceProjected / expectedIncome) * 60, 0, 30)
  const activeDays = new Set(personal.filter((t) => t.date > now - 14 * DAY).map((t) => new Date(t.date).toDateString())).size
  const habitScore = clamp((activeDays / 10) * 20, 0, 20)
  // Sin datos suficientes solo cuenta el hábito: no se puede juzgar el ahorro ni el ritmo
  const score = Math.round(enough ? saveScore + paceScore + habitScore : habitScore)

  // Primero un logro, luego lo que toca ajustar. Solo un aviso "fuerte" a la vez: el resto baja a "ojo" para no abrumar.
  const order: Record<Tone, number> = { good: 0, bad: 1, warn: 2, tip: 3 }
  insights.sort((a, z) => order[a.tone] - order[z.tone])
  let strong = 0
  let wins = 0
  const shown = insights
    .map((i) => (i.tone === 'bad' && strong++ > 0 ? { ...i, tone: 'warn' as Tone } : i))
    .filter((i) => i.tone !== 'good' || wins++ < 2)

  // Con pocos datos no se califica: se queda en un punto neutro para no asustar
  const shownScore = enough ? score : 55
  return { income, expense, spendProjected, balanceProjected, perDay, daysLeft, savingsRate, topCategories, insights: shown.slice(0, 6), score: shownScore, level: enough ? levelOf(score) : 'Empezando', enough }
}

/** El análisis del mes en vivo (undefined mientras cargan los datos). */
export function useCoach(): CoachReport | undefined {
  const profile = useIncome()
  return useLiveQuery(async () => {
    const [txs, accounts, pockets, debts, businesses] = await Promise.all([db.transactions.toArray(), db.accounts.toArray(), db.pockets.toArray(), db.debts.toArray(), db.businesses.toArray()])
    return analyzeCoach({ txs, accounts, pockets, debts, businesses, now: Date.now(), profile })
  }, [profile])
}
