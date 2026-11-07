import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Coins, Gift, Lock, MoveHorizontal, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ChestOpen } from '../components/ChestOpen'
import { SpeechBubble } from '../components/Character'
import { LoadingScene } from '../components/LoadingScene'
import { SubPage } from '../components/SubPage'
import { UserAvatar, moodFromScore } from '../components/UserAvatar'
import { ROOF_COLORS, ROOF_DEFAULT, ROOF_SPECIAL, WorldScene } from '../components/WorldScene'
import { useAvatar } from '../lib/avatar'
import { useCoach } from '../lib/coach'
import { todayIso } from '../lib/clock'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { ROOF_PRICE, buyRoof, claimWorldItem, openDailyChest, setItemSlot, setRoofColor, setShareWorld, useGame, useSavedGame } from '../lib/game'
import { useSession } from '../lib/session'
import { SERIES, STAGES, useWorld, type Extra } from '../lib/world'
import { SEASON_LABEL, chestTip, rufoWorldSays, useWorldLife } from '../lib/worldLife'
import { shareCaption, shareWorldPhoto, worldPhoto } from '../lib/worldShare'
import { VISIT_LABEL, giftsFrom, publishWorld, removeVisit, unpublishWorld, useVisits, viewPayload } from '../lib/worldVisit'

const VISIT_KEY = 'myfinance:world-visit'

/** Mi mundo: un lugar dibujado que crece con tu patrimonio y se llena de cosas que ganas con tus buenos hábitos. */
export function WorldPage() {
  const world = useWorld()
  const game = useGame()
  const coach = useCoach()
  const life = useWorldLife()
  const saved = useSavedGame()
  const { cfg } = useAvatar()
  const [pop, setPop] = useState<string | undefined>()
  const [tip, setTip] = useState<{ title: string; text: string } | null>(null)
  const session = useSession()
  const visits = useVisits(session.uid, saved.share)
  const sceneBox = useRef<HTMLDivElement>(null)
  const [photoMsg, setPhotoMsg] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)

  // Si la persona lo permitió, se publica (y se mantiene al día) solo etapa, racha, nivel, objetos y techo: nunca montos
  const stageId = world?.stage.id
  const streakNow = game?.streak
  const levelNow = game?.level
  const itemsKey = saved.items.join(',')
  useEffect(() => {
    if (!saved.share || !session.uid || stageId === undefined || streakNow === undefined || levelNow === undefined) return
    void publishWorld(session.uid, viewPayload({ name: session.name, stage: stageId, streak: streakNow, level: levelNow, items: itemsKey ? itemsKey.split(',') : [], roof: saved.roof }, Date.now())).catch(() => {})
  }, [saved.share, session.uid, session.name, stageId, streakNow, levelNow, itemsKey, saved.roof])

  // ¿Hace cuánto no entraba? (Tití lo celebra al volver; se lee una vez al abrir y la visita se anota después)
  const [daysAway] = useState(() => {
    try {
      const last = Number(localStorage.getItem(VISIT_KEY) ?? 0)
      return last > 0 ? Math.floor((Date.now() - last) / 86_400_000) : 0
    } catch {
      return 0
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(VISIT_KEY, String(Date.now()))
    } catch {
      /* sin almacenamiento */
    }
  }, [])

  if (!world || !game) {
    return (
      <SubPage title="Mi mundo">
        <LoadingScene kind="count" label="Armando tu mundo…" />
      </SubPage>
    )
  }

  const { stage, next, progress, extras, net, readyCount } = world
  const missing = next ? next.from - net : 0
  const today = todayIso()
  const chestState: 'wait' | 'ready' | 'done' = saved.chestDay === today ? 'done' : game.loggedToday ? 'ready' : 'wait'
  const claimed = extras.filter((e) => e.claimed)
  const roof = saved.roof || ROOF_DEFAULT

  const claim = (e: Extra) => {
    claimWorldItem(e.id)
    setPop(e.id)
    setTip({ title: `Reclamaste: ${e.name}`, text: e.tip })
    window.setTimeout(() => setPop(undefined), 1600)
  }
  const openChest = () => {
    const reward = openDailyChest(today)
    if (reward) setTip({ title: `Baúl del día: +${reward.coins} monedas y +25 XP`, text: chestTip(today) })
    return reward
  }
  const nextGolden = (saved.chests + 1) % 7 === 0

  const takePhoto = async () => {
    const svg = sceneBox.current?.querySelector('svg')
    if (!svg) return
    setPhotoBusy(true)
    setPhotoMsg('')
    try {
      const caption = shareCaption({ stageName: stage.name, streak: game.streak })
      const blob = await worldPhoto(svg as SVGSVGElement, caption)
      const r = await shareWorldPhoto(blob, `Mi mundo en Myfinance: ${caption}`)
      setPhotoMsg(r === 'downloaded' ? 'Guardé la foto en tus descargas.' : r === 'shared' ? '¡Foto compartida!' : '')
    } catch (e) {
      setPhotoMsg(e instanceof Error ? e.message : 'No se pudo armar la foto.')
    } finally {
      setPhotoBusy(false)
    }
  }
  const toggleShare = (on: boolean) => {
    setShareWorld(on)
    if (!on && session.uid) void unpublishWorld(session.uid).catch(() => {})
  }

  return (
    <SubPage title="Mi mundo">
      <div className="rise">
        <SpeechBubble name="rufo" mood="happy">{rufoWorldSays({ daysAway, ready: readyCount, chestReady: chestState === 'ready', streak: game.streak })}</SpeechBubble>
      </div>

      <section className="rise t-ink overflow-hidden p-0" style={{ animationDelay: '40ms' }}>
        <div className="relative" ref={sceneBox}>
          <WorldScene stage={stage.id} extras={extras} streak={game.streak} weather={life.weather} season={life.season} neighbors={life.neighbors.map((n) => n.id)} roof={roof} pop={pop} gifts={giftsFrom(visits)} />
          <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2">
            <UserAvatar config={cfg} size={52} mood={moodFromScore(coach?.score ?? 60)} level={game.level} animate />
          </div>
          <span className="absolute right-2 top-2 rounded-full border-2 border-[var(--stroke)] bg-[var(--color-paper)] px-2.5 py-0.5 text-[11px] font-bold text-[#16161a]">Etapa {stage.id} de {STAGES.length}</span>
          {life.season && <span className="absolute left-2 top-2 rounded-full border-2 border-[var(--stroke)] bg-[var(--color-paper)] px-2.5 py-0.5 text-[11px] font-bold text-[#16161a]">{SEASON_LABEL[life.season]}</span>}
        </div>
        <div className="p-4">
          <h2 className="font-display text-xl font-bold leading-tight">{stage.name}</h2>
          <p className="mt-1 text-sm text-ink/85">{stage.line}</p>
          {life.neighbors.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-[11px] text-muted">
              {life.neighbors.map((n) => (
                <li key={n.id}>• {n.why}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {tip && (
        <section role="status" className="rise t-bar t-bar-income p-4">
          <div className="flex items-start gap-3">
            <Sparkles size={20} className="mt-0.5 shrink-0 text-income" />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-[15px] font-bold leading-tight">{tip.title}</h3>
              <p className="mt-1 text-sm leading-snug text-ink/85">Dato de Tití: {tip.text}</p>
              <button onClick={() => setTip(null)} className="mt-2 min-h-11 text-xs font-semibold text-income">
                ¡Gracias, Tití!
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="rise t-big p-4" style={{ animationDelay: '80ms' }}>
        <div className="flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 font-display text-[15px] font-bold leading-tight">
              <Gift size={17} className={chestState === 'ready' ? 'text-warn' : 'text-muted'} /> Baúl del día
            </span>
            <span className="mt-0.5 block text-xs text-muted">
              {chestState === 'ready' ? (nextGolden ? '¡Hoy toca el dorado! Triple premio.' : 'Anotaste hoy: ¡ya puedes abrirlo!') : chestState === 'done' ? 'Ya abriste el de hoy. Mañana hay otro.' : 'Anota un movimiento hoy para abrirlo.'}
              {saved.chests > 0 && ` · ${saved.chests} abiertos`}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-warn/15 px-3 py-1.5 text-sm font-bold text-warn" aria-label={`${saved.coins} monedas de Tití`}>
            <Coins size={14} className="mr-1 inline" />
            <span className="tabular">{saved.coins}</span>
          </span>
        </div>
        <ChestOpen state={chestState} golden={nextGolden} onOpen={openChest} />
        <p className="mt-2 text-center text-[11px] text-muted">Las monedas de Tití son solo de la app: sirven para decorar tu mundo y no valen plata real.</p>
      </section>

      <section className="rise t-big p-4" style={{ animationDelay: '110ms' }}>
        {next ? (
          <>
            <p className="text-xs text-muted">Siguiente etapa: <b className="text-ink">{next.name}</b></p>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <p className="mt-2 text-sm">
              {missing > 0 ? (
                <>
                  Te faltan <b className="tabular">{formatCop(missing)}</b> de patrimonio para desbloquear: <span className="text-muted">{next.scene.toLowerCase()}</span>.
                </>
              ) : (
                <>Estás a punto de subir de etapa.</>
              )}
            </p>
          </>
        ) : (
          <p className="text-sm">
            <Sparkles size={15} className="mr-1 inline text-warn" /> ¡Llegaste a la cima! Tu mundo ya está completo. Sigue sumando y cuida lo que construiste.
          </p>
        )}
        {net < 0 && <p className="mt-2 text-xs text-warn">Ahora tus deudas pesan más que lo que tienes. Cada deuda que pagues levanta tu mundo.</p>}
      </section>

      <GoalBuild />

      {[...SERIES.map((s) => ({ id: s.id as string, name: s.name, reward: s.reward })), { id: 'premio', name: 'Premios', reward: '' }].map((s) => {
        const items = extras.filter((e) => e.series === s.id)
        if (items.length === 0) return null
        const members = s.id === 'premio' ? [] : items
        const got = members.filter((e) => e.claimed).length
        return (
          <section key={s.id} className="rise space-y-2.5" style={{ animationDelay: '150ms' }}>
            <h2 className="h-mark font-display text-base font-bold">
              {s.id === 'premio' ? 'Premios por completar series' : `Misiones de ${s.name}`}{' '}
              {s.id !== 'premio' && (
                <span className="text-xs font-normal text-muted">
                  {got} de {members.length}
                </span>
              )}
            </h2>
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
              {items.map((e) => (
                <Mission key={e.id} e={e} onClaim={() => claim(e)} />
              ))}
            </ul>
          </section>
        )
      })}

      {claimed.length > 0 && (
        <section className="rise space-y-2.5" style={{ animationDelay: '190ms' }}>
          <h2 className="h-mark font-display text-base font-bold">Decorar tu mundo</h2>
          <div className="t-big space-y-3 p-4">
            <div>
              <p className="text-xs text-muted">Color del techo</p>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {ROOF_COLORS.map((c) => (
                  <button key={c} onClick={() => setRoofColor(c)} aria-label={`Techo ${c}`} aria-pressed={roof === c} className={`size-11 rounded-full border-2 ${roof === c ? 'border-ink' : 'border-line'}`} style={{ background: c }} />
                ))}
                {ROOF_SPECIAL.map((c) => {
                  const owned = saved.roofs.includes(c)
                  const afford = saved.coins >= ROOF_PRICE
                  return (
                    <button key={c} onClick={() => (owned ? setRoofColor(c) : buyRoof(c))} disabled={!owned && !afford} aria-label={owned ? `Techo especial ${c}` : `Comprar techo especial ${c} por ${ROOF_PRICE} monedas`} aria-pressed={owned && roof === c} className={`relative size-11 rounded-full border-2 ${owned && roof === c ? 'border-ink' : 'border-line'} ${!owned && !afford ? 'opacity-50' : ''}`} style={{ background: c }}>
                      {!owned && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-surface px-1.5 text-[11px] font-bold text-warn">{ROOF_PRICE}</span>}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-[11px] text-muted">Los colores con número se compran con monedas de Tití.</p>
            </div>
            <ul className="divide-y divide-line">
              {claimed.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 text-sm font-medium">{e.name}</span>
                  <button onClick={() => setItemSlot(e.id, (e.slot + 1) % e.slots.length)} className="flex min-h-11 items-center gap-1.5 rounded-full bg-elevated px-3 text-xs font-semibold" aria-label={`Mover ${e.name}`}>
                    <MoveHorizontal size={15} /> Mover
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="rise space-y-2.5" style={{ animationDelay: '210ms' }}>
        <h2 className="h-mark font-display text-base font-bold">Compartir tu mundo</h2>
        <div className="t-big space-y-3 p-4">
          <button onClick={() => void takePhoto()} disabled={photoBusy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white disabled:opacity-60 active:scale-[0.98]">
            <Camera size={17} /> {photoBusy ? 'Armando la foto…' : 'Compartir foto de mi mundo'}
          </button>
          <p className="text-[11px] text-muted">La foto solo muestra tu mundo, tu etapa y tu racha. Nunca montos ni datos personales.</p>
          {photoMsg && (
            <p role="status" className="text-sm text-income">
              {photoMsg}
            </p>
          )}
          <div className="border-t border-line pt-3">
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" checked={saved.share} onChange={(e) => toggleShare(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
              <span className="text-sm">Dejar que mis amigos de retos visiten mi mundo</span>
            </label>
            <p className="mt-1 text-[11px] text-muted">Solo se publica tu nombre, etapa, racha, nivel, objetos y color de techo. Nunca montos. Lo apagas cuando quieras y se borra al instante.</p>
          </div>
          {saved.share && (
            <div>
              <p className="text-xs font-semibold">Visitas recientes</p>
              {visits.length === 0 ? (
                <p className="mt-1 text-[11px] text-muted">Aún nadie ha pasado. Tus amigos te encuentran en el ranking de un reto.</p>
              ) : (
                <ul className="mt-1 divide-y divide-line">
                  {visits.slice(0, 8).map((v) => (
                    <li key={v.uid} className="flex items-center gap-2 py-2 text-sm">
                      <span className="min-w-0 flex-1 truncate">
                        <b>{v.name}</b> {VISIT_LABEL[v.kind]}
                      </span>
                      <button onClick={() => void removeVisit(session.uid, v.uid).catch(() => {})} className="min-h-11 px-2 text-[11px] text-muted underline" aria-label={`Quitar la visita de ${v.name}`}>
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="rise space-y-2.5" style={{ animationDelay: '240ms' }}>
        <h2 className="h-mark font-display text-base font-bold">El camino</h2>
        <ol className="space-y-2">
          {STAGES.map((s) => {
            const done = s.id <= stage.id
            return (
              <li key={s.id} className={`t-bar flex items-center gap-3 p-3 ${s.id === stage.id ? '' : done ? 't-bar-income' : 't-bar-idle'}`}>
                <span className={`tabular flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-brand text-white' : 'bg-elevated text-muted'}`}>{s.id}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-semibold leading-tight ${done ? '' : 'text-muted'}`}>{s.name}</span>
                  <span className="block text-[11px] text-muted">{s.from === -Infinity ? 'El punto de partida' : `Desde ${formatCop(s.from)} de patrimonio`}</span>
                </span>
                {s.id === stage.id && <span className="text-[11px] font-bold text-brand-soft">Aquí estás</span>}
              </li>
            )
          })}
        </ol>
      </section>

      <p className="text-center text-[11px] text-muted">Tu patrimonio es solo tuyo: tu mundo se calcula en tu teléfono y no se comparte con nadie.</p>
    </SubPage>
  )
}

function Mission({ e, onClaim }: { e: Extra; onClaim: () => void }) {
  const pct = e.goal > 0 ? Math.round((e.cur / e.goal) * 100) : 0
  return (
    <li className="px-3.5 py-3">
      <div className="flex items-center gap-3">
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-md ${e.claimed ? 'bg-income/15 text-income' : e.ready ? 'bg-warn/20 text-warn' : 'bg-elevated text-muted'}`}>{e.claimed || e.ready ? <Sparkles size={17} /> : <Lock size={16} />}</span>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-semibold leading-tight ${e.claimed || e.ready ? '' : 'text-muted'}`}>
            {e.name}
            {e.rare && <span className="ml-1.5 rounded-full bg-warn/20 px-1.5 py-0.5 align-middle text-[11px] font-bold text-warn">Raro</span>}
          </span>
          <span className="block text-[11px] text-muted">{e.claimed ? '¡Ya está en tu mundo!' : e.how}</span>
        </span>
        {e.ready && (
          <button onClick={onClaim} className="min-h-11 rounded-full bg-brand px-4 font-display text-sm font-bold text-white active:scale-[0.97]">
            Reclamar
          </button>
        )}
      </div>
      {!e.claimed && !e.ready && e.goal > 1 && (
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
          </div>
          <span className="tabular text-[11px] text-muted">
            {e.cur}/{e.goal}
          </span>
        </div>
      )}
    </li>
  )
}

/** Tu meta de ahorro se ve como una obra: un piso por cada quinta parte ahorrada. */
function GoalBuild() {
  const goal = useLiveQuery(async () => {
    const all = (await db.goals.toArray()).filter((g) => g.target > 0 && !g.purchasedAt)
    return all.sort((a, z) => z.saved / z.target - a.saved / a.target).find((g) => g.saved < g.target) ?? all[0]
  })
  if (!goal) return null
  const pct = Math.min(1, goal.saved / goal.target)
  const floors = Math.floor(pct * 5)
  const done = pct >= 1
  return (
    <section className="rise t-big p-4" style={{ animationDelay: '125ms' }}>
      <p className="text-xs text-muted">Tu meta en obra</p>
      <div className="mt-2 flex items-center gap-4">
        <svg viewBox="0 0 90 100" className="h-24 w-20 shrink-0" role="img" aria-label={`${Math.round(pct * 100)}% de la meta`}>
          <rect x="4" y="90" width="82" height="6" rx="2" fill="var(--color-elevated)" />
          {[0, 1, 2, 3, 4].map((i) => {
            const y = 78 - i * 14
            const built = i < floors
            const current = i === floors && !done
            return (
              <g key={i}>
                <rect x="14" y={y} width="62" height="12" rx="2" fill={built ? 'var(--color-brand)' : 'none'} stroke={built ? 'var(--color-brand-soft)' : 'var(--color-line)'} strokeWidth={built ? 1.5 : 1.5} strokeDasharray={built ? undefined : '4 3'} opacity={current ? 1 : built ? 1 : 0.6} />
                {built && <rect x="22" y={y + 3} width="8" height="6" rx="1" fill="#e3b341" />}
                {built && <rect x="40" y={y + 3} width="8" height="6" rx="1" fill="#e3b341" />}
                {built && <rect x="58" y={y + 3} width="8" height="6" rx="1" fill="#e3b341" />}
              </g>
            )
          })}
          {done && <polygon points="10,8 45,-6 80,8" fill="var(--color-warn)" />}
        </svg>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15px] font-bold leading-tight">{goal.name}</p>
          <p className="tabular mt-1 text-sm">
            {formatCop(goal.saved)} <span className="text-muted">de {formatCop(goal.target)}</span>
          </p>
          <p className="mt-1 text-[11px] text-muted">{done ? '¡Terminaste la obra! Ya puedes cumplir tu meta.' : `Piso ${Math.min(5, floors + 1)} de 5 en construcción. Cada aporte levanta un poquito más.`}</p>
        </div>
      </div>
    </section>
  )
}
