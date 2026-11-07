import { useEffect } from 'react'
import { celebrate } from '../lib/celebrate'
import { nowMs } from '../lib/clock'
import { auth } from '../lib/firebase'
import { useGame } from '../lib/game'
import { syncWidget, widgetCode, widgetPayload } from '../lib/widgetLink'
import { useWorld } from '../lib/world'

const LEVEL_KEY = 'myfinance:seen-level'
const BADGES_KEY = 'myfinance:seen-badges'

/** Vigila el progreso y lanza la fiesta cuando se sube de nivel o se gana una insignia. La primera vez solo toma nota. */
export function GameEffects() {
  const game = useGame()
  const world = useWorld()
  const stageId = world?.stage.id
  const stageName = world?.stage.name

  // El ícono de la app muestra un punto cuando la racha corre peligro (apps instaladas que lo permiten)
  const risk = game?.streakAtRisk
  useEffect(() => {
    if (risk === undefined) return
    try {
      if (risk) void navigator.setAppBadge?.(1)
      else void navigator.clearAppBadge?.()
    } catch {
      /* el navegador no lo permite */
    }
  }, [risk])

  // Si la persona vinculó el widget del APK, se le sube la racha (sin montos) cada vez que cambia
  const streak = game?.streak
  const logged = game?.loggedToday
  useEffect(() => {
    const uid = auth.currentUser?.uid
    if (streak === undefined || logged === undefined || !uid || !widgetCode()) return
    void syncWidget(uid, widgetPayload({ streak, loggedToday: logged }, nowMs())).catch(() => undefined)
  }, [streak, logged])

  // Cuando el mundo sube de etapa hay fiesta (la primera vez solo toma nota)
  useEffect(() => {
    if (stageId === undefined) return
    let seen: string | null = null
    try {
      seen = localStorage.getItem('myfinance:world-stage')
      localStorage.setItem('myfinance:world-stage', String(stageId))
    } catch {
      return
    }
    if (seen !== null && stageId > Number(seen)) window.setTimeout(() => celebrate({ title: '¡Tu mundo creció!', subtitle: stageName ?? '', level: game?.level ?? 1 }), 3800)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId])

  useEffect(() => {
    if (!game) return
    let seenLevel: string | null = null
    let seenBadges: string | null = null
    try {
      seenLevel = localStorage.getItem(LEVEL_KEY)
      seenBadges = localStorage.getItem(BADGES_KEY)
    } catch {
      return
    }
    const earned = game.badges.filter((b) => b.earned)
    try {
      localStorage.setItem(LEVEL_KEY, String(game.level))
      localStorage.setItem(BADGES_KEY, JSON.stringify(earned.map((b) => b.id)))
    } catch {
      /* sin almacenamiento */
    }
    if (seenLevel === null || seenBadges === null) return

    let prev: string[] = []
    try {
      prev = JSON.parse(seenBadges) as string[]
    } catch {
      /* se toma como vacío */
    }
    const fresh = earned.filter((b) => !prev.includes(b.id))
    const level = game.level
    // Un rato después, para no pisar la animación del movimiento que acaba de guardarse
    if (level > Number(seenLevel)) window.setTimeout(() => celebrate({ title: `¡Nivel ${level}!`, subtitle: game.levelName, level }), 3800)
    else if (fresh.length) window.setTimeout(() => celebrate({ title: '¡Insignia nueva!', subtitle: fresh[0].title, level }), 3800)
  }, [game])

  return null
}
