import { useEffect, useState } from 'react'

/** Hora actual en milisegundos. Vive aparte para que el resto del código la pida por aquí y se pueda cambiar en pruebas. */
export const nowMs = () => Date.now()

/** Fecha AAAA-MM-DD en hora de Colombia (UTC-5, sin horario de verano). Con toISOString a secas, desde las 7 p. m. daría el día siguiente. */
export const bogotaIso = (ms: number) => new Date(ms - 5 * 3_600_000).toISOString().slice(0, 10)

/** Hoy como AAAA-MM-DD (para el mínimo o máximo de un campo de fecha). */
export const todayIso = () => bogotaIso(nowMs())

/**
 * La hora actual como estado: se actualiza sola cada minuto y al volver a abrir la app, así lo que depende de "hoy"
 * (el mes en curso, los días que faltan para el pago) se corrige solo si la app queda abierta pasada la medianoche.
 */
export function useNow(everyMs = 60_000): number {
  const [now, setNow] = useState(nowMs)
  useEffect(() => {
    const tick = () => setNow(nowMs())
    const timer = window.setInterval(tick, everyMs)
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [everyMs])
  return now
}
