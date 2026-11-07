import { Check } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { moodFromScore, UserAvatar } from '../components/UserAvatar'
import { SubPage } from '../components/SubPage'
import { ACCESSORIES, BACKGROUNDS, HAIR_COLORS, HAIR_STYLES, PROFESSIONS, saveAvatar, SKINS, useAvatar, type AvatarConfig } from '../lib/avatar'
import { useCoach } from '../lib/coach'
import { useGame } from '../lib/game'

const swatch = (active: boolean) => `size-9 rounded-full border-2 transition-transform active:scale-90 ${active ? 'border-brand scale-110' : 'border-line'}`
const chip = (active: boolean) => `rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? 'border-brand bg-brand/15 text-ink' : 'border-line bg-surface text-muted'}`

/** Editor del avatar: profesión, piel, pelo y accesorio. Se ve el resultado al instante. */
export function AvatarEditorPage() {
  const { cfg: saved, chosen } = useAvatar()
  const coach = useCoach()
  const game = useGame()
  const navigate = useNavigate()
  const [cfg, setCfg] = useState<AvatarConfig>(saved)
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => setCfg((c) => ({ ...c, [k]: v }))
  const prof = PROFESSIONS.find((p) => p.id === cfg.profession)

  return (
    <SubPage title="Mi avatar">
      <section className="rise flex flex-col items-center gap-2 rounded-3xl border border-brand/25 p-5 hero-card">
        <UserAvatar config={cfg} size={132} mood={moodFromScore(coach?.score ?? 60)} level={game?.level ?? 1} animate />
        <p className="font-display text-lg font-bold">{prof?.label}</p>
        <p className="text-center text-xs text-muted">Se anima con la salud de tu plata y gana detalles al subir de nivel.</p>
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
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {HAIR_COLORS.map((c, i) => (
            <button key={c} aria-label={`Color de pelo ${i + 1}`} onClick={() => set('hairColor', i)} className={swatch(cfg.hairColor === i)} style={{ background: c }} />
          ))}
        </div>
      </Section>

      <Section title="Accesorio">
        <div className="flex flex-wrap gap-2">
          {ACCESSORIES.map((a) => (
            <button key={a.id} onClick={() => set('accessory', a.id)} className={chip(cfg.accessory === a.id)}>
              {a.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Fondo">
        <div className="flex flex-wrap gap-2.5">
          {BACKGROUNDS.map((c, i) => (
            <button key={c} aria-label={`Fondo ${i + 1}`} onClick={() => set('bg', i)} className={swatch(cfg.bg === i)} style={{ background: c }} />
          ))}
        </div>
      </Section>

      <button
        onClick={() => {
          saveAvatar(cfg)
          navigate(-1)
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 font-display text-base font-bold text-white active:scale-[0.98]"
      >
        <Check size={18} /> {chosen ? 'Guardar cambios' : 'Crear mi avatar'}
      </button>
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
