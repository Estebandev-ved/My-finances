import { Check, Coins, Lock } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { moodFromScore, UserAvatar } from '../components/UserAvatar'
import { SubPage } from '../components/SubPage'
import {
  ACCESSORIES,
  BACKGROUNDS,
  FACES,
  HAIR_COLORS,
  HAIR_STYLES,
  HATS,
  JEWELS,
  WATCHES,
  LOGOS,
  PATTERNS,
  onSale,
  NECKS,
  PROFESSIONS,
  TOPS,
  TOP_COLORS,
  hairColorPrice,
  hairStylePrice,
  paidItems,
  saveAvatar,
  SKINS,
  useAvatar,
  type AvatarConfig,
  type WardrobeItem,
} from '../lib/avatar'
import { useCoach } from '../lib/coach'
import { buyWardrobe, useGame, useSavedGame } from '../lib/game'

const swatch = (active: boolean) => `relative size-9 rounded-full border-2 transition-transform active:scale-90 ${active ? 'border-brand scale-110' : 'border-line'}`
const chip = (active: boolean) => `rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? 'border-brand bg-brand/15 text-ink' : 'border-line bg-surface text-muted'}`

/** Cuántas monedas cuesta, o "Tuyo" si ya lo compró. Lo gratis no lleva etiqueta. */
function Price({ price, owned }: { price: number; owned: boolean }) {
  if (price === 0) return null
  if (owned)
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-income">
        <Check size={10} /> Tuyo
      </span>
    )
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-warn">
      <Coins size={10} /> {price}
    </span>
  )
}

/** Editor del avatar: oficio, piel, pelo, gorro, cara, cuello y fondo. Lo más especial cuesta monedas de Tití. */
export function AvatarEditorPage() {
  const { cfg: saved, chosen } = useAvatar()
  const coach = useCoach()
  const game = useGame()
  const wallet = useSavedGame()
  const navigate = useNavigate()
  const [cfg, setCfg] = useState<AvatarConfig>(saved)
  const [msg, setMsg] = useState('')
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => {
    setMsg('')
    setCfg((c) => ({ ...c, [k]: v }))
  }
  const prof = PROFESSIONS.find((p) => p.id === cfg.profession)

  const has = (key: string, price: number) => price === 0 || wallet.wardrobe.includes(key)
  const pending = paidItems(cfg).filter((i) => !wallet.wardrobe.includes(i.key))
  const total = pending.reduce((n, i) => n + i.price, 0)
  const missing = Math.max(0, total - wallet.coins)

  const save = () => {
    if (pending.length > 0 && !buyWardrobe(pending)) {
      setMsg(`Te faltan ${missing} monedas. Las ganas con la ruta diaria, el baúl del día y resistiendo antojos.`)
      return
    }
    saveAvatar(cfg)
    navigate(-1)
  }

  /** Cuadrícula de ítems con vista previa puesta en tu avatar. */
  const grid = (slot: 'hat' | 'face' | 'neck' | 'top' | 'logo' | 'pattern' | 'jewel' | 'watch', items: WardrobeItem[]) => (
    <div className="grid grid-cols-3 gap-2">
      {items.map((it) => {
        const active = cfg[slot] === it.id
        const mine = has(`${slot}:${it.id}`, it.price)
        const gone = !onSale(it) && !mine
        return (
          <button key={it.id} onClick={() => set(slot, it.id)} disabled={gone} aria-pressed={active} className={`flex flex-col items-center gap-1 rounded-2xl border p-2 disabled:opacity-40 ${active ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
            <UserAvatar config={{ ...cfg, [slot]: it.id }} size={52} />
            <span className="w-full truncate text-center text-[11px] font-semibold leading-tight">{it.label}</span>
            {gone ? <span className="text-[10px] font-bold text-muted">Se acabó</span> : <Price price={it.price} owned={mine} />}
            {it.until && !gone && <span className="rounded-full bg-expense/15 px-1.5 text-[9px] font-bold text-expense">Edición limitada</span>}
          </button>
        )
      })}
    </div>
  )

  return (
    <SubPage title="Mi avatar">
      <section className="rise flex flex-col items-center gap-2 rounded-3xl border border-brand/25 p-5 hero-card">
        <UserAvatar config={cfg} size={132} mood={moodFromScore(coach?.score ?? 60)} level={game?.level ?? 1} animate />
        <p className="font-display text-lg font-bold">{prof?.label}</p>
        <span className="rounded-full bg-warn/15 px-3 py-1 text-sm font-bold text-warn" aria-label={`${wallet.coins} monedas de Tití`}>
          <Coins size={14} className="mr-1 inline" />
          <span className="tabular">{wallet.coins}</span> monedas
        </span>
        <p className="text-center text-xs text-muted">Pruébate lo que quieras. Lo especial cuesta monedas de Tití, que solo se ganan dentro de la app (no valen plata real).</p>
      </section>

      <Section title="¿A qué te dedicas?">
        <div className="grid grid-cols-2 gap-2">
          {PROFESSIONS.map((p) => (
            <button key={p.id} onClick={() => set('profession', p.id)} className={`flex items-center gap-2 rounded-2xl border p-2 text-left ${cfg.profession === p.id ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
              <UserAvatar config={{ ...cfg, profession: p.id }} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{p.label}</span>
                <span className="block truncate text-[10px] text-muted">{p.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Piel">
        <div className="flex flex-wrap gap-2.5">
          {SKINS.map((c, i) => (
            <button key={c} aria-label={`Tono de piel ${i + 1}`} onClick={() => set('skin', i)} className={swatch(cfg.skin === i)} style={{ background: c }} />
          ))}
        </div>
      </Section>

      <Section title="Pelo">
        <div className="flex flex-wrap gap-2">
          {HAIR_STYLES.map((h, i) => (
            <button key={h} onClick={() => set('hair', i)} className={chip(cfg.hair === i)}>
              {h}
              {hairStylePrice(i) > 0 && (
                <span className="ml-1.5">
                  <Price price={hairStylePrice(i)} owned={has(`hair:${i}`, hairStylePrice(i))} />
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {HAIR_COLORS.map((c, i) => (
            <button key={c} aria-label={`Color de pelo ${i + 1}${hairColorPrice(i) > 0 ? ` (${hairColorPrice(i)} monedas)` : ''}`} onClick={() => set('hairColor', i)} className={swatch(cfg.hairColor === i)} style={{ background: c }}>
              {hairColorPrice(i) > 0 && !has(`hairColor:${i}`, hairColorPrice(i)) && <Lock size={12} className="absolute inset-0 m-auto text-white drop-shadow" />}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">Los colores con candado y los peinados con monedas son de fantasía.</p>
      </Section>

      <Section title="Ropa">
        {grid('top', TOPS)}
        <p className="mb-1.5 mt-3 text-xs font-semibold text-muted">Color de la prenda</p>
        <div className="flex flex-wrap gap-2.5">
          {TOP_COLORS.map((c, i) => (
            <button key={c} aria-label={`Color de la ropa ${i + 1}`} onClick={() => set('topColor', i)} className={swatch(cfg.topColor === i)} style={{ background: c }} />
          ))}
        </div>
      </Section>

      <Section title="Marcas">
        {grid('logo', LOGOS)}
        <p className="mt-2 text-[11px] text-muted">Marcas de mentiritas, solo una parodia: no están afiliadas a ninguna marca real. Se estampan en tu ropa y tu gorra.</p>
      </Section>

      <Section title="Gorro o sombrero">{grid('hat', HATS)}</Section>

      <Section title="Gafas y más">
        <div className="grid grid-cols-3 gap-2">
          {ACCESSORIES.map((a) => {
            const active = cfg.accessory === a.id
            return (
              <button key={a.id} onClick={() => set('accessory', a.id)} aria-pressed={active} className={`flex flex-col items-center gap-1 rounded-2xl border p-2 ${active ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
                <UserAvatar config={{ ...cfg, accessory: a.id }} size={52} />
                <span className="w-full truncate text-center text-[11px] font-semibold leading-tight">{a.label}</span>
                <Price price={a.price} owned={has(`accessory:${a.id}`, a.price)} />
              </button>
            )
          })}
        </div>
      </Section>

      <Section title="Joyas">{grid('jewel', JEWELS)}</Section>
      <Section title="Reloj">
        {grid('watch', WATCHES)}
        <p className="mt-2 text-[11px] text-muted">Relojes de mentiritas con nombre de chiste: no están afiliados a ninguna marca real.</p>
      </Section>
      <Section title="Cara">{grid('face', FACES)}</Section>
      <Section title="Cuello">{grid('neck', NECKS)}</Section>

      <Section title="Fondo de marca">{grid('pattern', PATTERNS)}</Section>

      <Section title="Fondo">
        <div className="flex flex-wrap gap-2.5">
          {BACKGROUNDS.map((c, i) => (
            <button key={c} aria-label={`Fondo ${i + 1}`} onClick={() => set('bg', i)} className={swatch(cfg.bg === i)} style={{ background: c }} />
          ))}
        </div>
      </Section>

      <div className="sticky bottom-20 space-y-2">
        {pending.length > 0 && (
          <p className="rounded-2xl border border-warn/40 bg-surface p-3 text-xs">
            Llevas puesto: <b>{pending.map((i) => i.label).join(', ')}</b>. Cuesta <b className="text-warn">{total} monedas</b>
            {missing > 0 ? ` y te faltan ${missing}. Quítalo o sigue ganando monedas.` : '.'}
          </p>
        )}
        {msg && <p className="rounded-2xl border border-expense/40 bg-surface p-3 text-xs">{msg}</p>}
        <button onClick={save} disabled={missing > 0} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 font-display text-base font-bold text-white active:scale-[0.98] disabled:opacity-50">
          <Check size={18} /> {pending.length > 0 ? `Comprar y guardar · ${total} monedas` : chosen ? 'Guardar cambios' : 'Crear mi avatar'}
        </button>
      </div>
    </SubPage>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rise">
      <h2 className="mb-2 font-display text-base font-bold">{title}</h2>
      {children}
    </section>
  )
}
