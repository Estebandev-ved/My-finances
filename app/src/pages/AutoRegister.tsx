import { ClipboardPaste, Share2, Smartphone } from 'lucide-react'
import { SubPage } from '../components/SubPage'

/** Cómo anotar los gastos sin escribir: leemos el mensaje que manda el banco. */
export function AutoRegisterPage() {
  return (
    <SubPage title="Anotar sin escribir">
      <p className="rise text-sm text-muted">Tu banco ya te avisa de cada compra por mensaje. Myfinance lo lee, entiende el monto y el comercio, y te propone el movimiento listo para guardar.</p>

      <Way icon={<ClipboardPaste size={20} />} title="En iPhone y Android: copiar y pegar">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Abre el mensaje (SMS, correo o la app de tu banco o billetera).</li>
          <li>Mantén presionado el texto y toca <b>Copiar</b>.</li>
          <li>Abre Myfinance y toca <b>Pegar</b> en la tarjeta del inicio.</li>
          <li>Revisa y guarda. La próxima vez, ese comercio ya viene con su categoría.</li>
        </ol>
        <p className="mt-2 text-[11px] text-muted">Si el celular pregunta si permites pegar, di que sí. Es solo para leer lo que copiaste en ese momento.</p>
      </Way>

      <Way icon={<Share2 size={20} />} title="Solo en Android: compartir directo">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Instala Myfinance en tu pantalla de inicio (desde el aviso del inicio).</li>
          <li>En el mensaje del banco, toca <b>Compartir</b>.</li>
          <li>Elige <b>Myfinance</b>: se abre el movimiento ya lleno.</li>
        </ol>
      </Way>

      <Way icon={<Smartphone size={20} />} title="Funciona con estos bancos y billeteras">
        <p>Bancolombia, Nequi, Daviplata, Davivienda, Nu, BBVA, Banco de Bogotá, Itaú, Lulo, RappiPay, Movii y más. Si el tuyo no lo reconoce, avísame y lo agregamos.</p>
      </Way>

      <p className="rise text-center text-[11px] text-muted">Lo que copias solo se lee en tu teléfono; no se envía a ningún lado.</p>
    </SubPage>
  )
}

function Way({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="rise rounded-2xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <span className="text-brand-soft">{icon}</span> {title}
      </h2>
      <div className="mt-2 text-sm leading-snug text-ink/90">{children}</div>
    </section>
  )
}
