import { useState } from 'react'
import { Sheet } from './Sheet'

type Tab = 'privacidad' | 'terminos'

const PRIVACY: { h: string; p: string[] }[] = [
  {
    h: 'Quién soy',
    p: ['Myfinance es una app en piloto. Nosotros, el equipo de Myfinance, somos los responsables de tus datos. Si tienes una duda o quieres ejercer un derecho, escríbenos desde Más → Ayuda → "Reportar un problema".'],
  },
  {
    h: 'Qué datos tenemos',
    p: [
      'En tu teléfono: tus movimientos, cuentas, metas, préstamos, notas y lugares. Eso vive en tu dispositivo.',
      'En la nube, un respaldo privado que solo tú puedes leer (ni nosotros lo vemos), tu nombre y tu correo.',
      'Al aceptar los términos, unas cifras resumen (tu ahorro del mes, el avance de tus metas, tu nivel, tu racha, la ocupación de tu avatar y cuánto tiempo y a qué horas usas la app). Puedes ver el detalle exacto en Ajustes → "Ver exactamente qué comparto".',
    ],
  },
  {
    h: 'Para qué los usamos',
    p: [
      'Para que la app funcione, te respalde y te mande los recordatorios que pediste.',
      'Para saber, con cifras del grupo, si la app ayuda a ahorrar y a mejorar los hábitos.',
      'Hacia afuera (por ejemplo, con aliados que apoyen la educación financiera) solo salen estadísticas anónimas y juntas de al menos 5 personas. Nunca tu nombre, tu correo ni tus movimientos. No vendemos tus datos.',
      'Si dejas una reseña, solo la leemos nosotros. Aparece en la web pública únicamente si tú marcas la casilla de permiso, con el nombre que escribas; la revisamos y la podemos quitar si hace falta. La puedes borrar cuando quieras en Más → Mi reseña.',
      'Las preguntas rápidas de un toque que contestas dentro de la app se guardan con tu cuenta, solo las vemos nosotros y contestarlas es opcional. En la web solo mostramos resultados sumados de al menos 5 personas, nunca tus respuestas.',
    ],
  },
  {
    h: 'Tus derechos',
    p: [
      'Puedes conocer, corregir y borrar tus datos, y retirar tu permiso cuando quieras (Ley 1581 de 2012 de Colombia).',
      'En Ajustes puedes apagar los correos, descargar un archivo con todos tus datos, borrar tu respaldo en la nube o eliminar tu cuenta completa. Como las cifras resumen son la base para darte consejos a tu medida, retirar ese permiso equivale a dejar de usar la app (se borra tu cuenta y lo compartido).',
    ],
  },
  {
    h: 'Lo que nunca hacemos',
    p: ['Nunca te pedimos la clave de tu banco ni tu frase semilla de cripto. Myfinance no mueve tu plata real: solo te ayuda a anotarla y entenderla.'],
  },
  {
    h: 'Servicios que usamos',
    p: ['Guardamos tu cuenta y tu respaldo con Firebase (Google) y enviamos correos con Brevo. Si activas el Coach con IA, solo se envía lo mínimo para darte el consejo.'],
  },
]

const TERMS: { h: string; p: string[] }[] = [
  {
    h: 'Qué es Myfinance',
    p: ['Una herramienta para organizar tu plata y aprender de finanzas personales. Los consejos del Coach son educativos: no son asesoría de inversión, legal ni tributaria.'],
  },
  {
    h: 'Aceptar para usar la app',
    p: ['Para usar Myfinance debes aceptar estos términos y la política de privacidad. La app existe para darte mejores consejos a partir de tus datos y para medir si de verdad ayuda a ahorrar, así que aceptar incluye sumar tus cifras resumen al grupo (nunca cada gasto, nota ni lugar). Si no aceptas, no podrás usarla. Si luego quieres retirar tu permiso, eliminas tu cuenta desde Ajustes.'],
  },
  {
    h: 'Tu cuenta',
    p: ['Eres responsable de tu contraseña y de que lo que anotas sea cierto. Debes tener 18 años o más. Puedes eliminar tu cuenta cuando quieras desde Ajustes.',
      'Los cupos son pocos. Si pasas 30 días sin abrir la app, te avisamos por correo a los 7, 14, 21 y 27 días. Abrir la app una sola vez basta para conservar tu cupo. Si no vuelves, tu cuenta se desactiva y el cupo pasa a otra persona. No borramos tus datos y puedes volver cuando haya un cupo libre.',
    ],
  },
  {
    h: 'El piloto',
    p: ['Mientras dura el piloto la app es gratis. Quienes entran entre los primeros cupos, con la insignia de Fundador/a, la usan gratis de por vida, incluido el plan de pago más completo que ofrezcamos más adelante, mientras sigan usándola (ver "Tu cuenta"). Más adelante habrá un plan Gratis y planes de pago con funciones extra; te avisaremos antes de cobrar cualquier plan. El sello de por vida que regalamos por correo a quien lleva racha asegura tu cuenta y el plan Gratis, y no incluye los planes de pago. La app está en construcción: puede tener errores o cambiar. Te recomendamos bajar de vez en cuando tu respaldo en archivo.'],
  },
  {
    h: 'Uso respetuoso',
    p: ['No uses la app para engañar a otras personas, ni intentes entrar a cuentas ajenas ni dañar el servicio. Si pasa, podemos suspender el acceso.'],
  },
  {
    h: 'Cripto y blockchain',
    p: ['Todo lo de cripto es opcional y por ahora funciona en una red de prueba, con plata de mentiras. Nosotros nunca guardamos tus llaves ni tus fondos.'],
  },
  {
    h: 'Cambios',
    p: ['Si estas reglas cambian de forma importante, te avisaremos en la app antes de que apliquen.'],
  },
]

/** Política de privacidad y términos, en lenguaje cercano. Se abre desde el login, el consentimiento y Ajustes. */
export function LegalSheet({ onClose, start = 'privacidad' }: { onClose: () => void; start?: Tab }) {
  const [tab, setTab] = useState<Tab>(start)
  const sections = tab === 'privacidad' ? PRIVACY : TERMS

  return (
    <Sheet title="Tus datos y las reglas" onClose={onClose}>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-elevated p-1">
        {(['privacidad', 'terminos'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-xl py-2 text-sm font-semibold ${tab === t ? 'bg-brand text-white' : 'text-muted'}`}>
            {t === 'privacidad' ? 'Privacidad' : 'Términos'}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-4">
        {sections.map((s) => (
          <section key={s.h}>
            <h3 className="font-display text-sm font-bold">{s.h}</h3>
            {s.p.map((t) => (
              <p key={t} className="mt-1 text-xs leading-relaxed text-muted">
                {t}
              </p>
            ))}
          </section>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Versión de noviembre de 2026.</p>
    </Sheet>
  )
}

/** Enlace pequeño para poner bajo los formularios. */
export function LegalLink({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`underline underline-offset-2 ${className}`}>
        Privacidad y términos
      </button>
      {open && <LegalSheet onClose={() => setOpen(false)} />}
    </>
  )
}
