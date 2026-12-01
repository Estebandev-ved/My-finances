import { useSyncExternalStore } from 'react'

export interface ReleaseItem {
  /** Clave del icono (ver ICONS en WhatsNew.tsx) */
  icon: string
  title: string
  body: string
  /** Ruta de la app donde se prueba */
  to?: string
}

export interface Release {
  /** Identificador único, el más nuevo va primero en la lista */
  id: string
  /** AAAA-MM-DD (hora de Colombia) */
  date: string
  title: string
  intro: string
  items: ReleaseItem[]
}

/**
 * Novedades de Myfinance, de la más nueva a la más vieja.
 * IMPORTANTE: cada vez que se publique algo, agrega aquí una entrada nueva ARRIBA: así a la gente
 * le sale el aviso "¡Novedades!" explicándole qué cambió.
 */
export const RELEASES: Release[] = [
  {
    id: '2026-11-20-banca-clara',
    date: '2026-11-20',
    title: 'Myfinance con look más profesional',
    intro: 'Mismas funciones y mismos personajes, con una cara más clara y seria.',
    items: [
      { icon: 'sparkles', title: 'Nuevo estilo azul', body: 'Colores azules, tarjetas limpias con sombra suave y letra más sobria. La app ahora abre en modo claro; si prefieres el oscuro, cámbialo en Ajustes.', to: '/mas/ajustes' },
      { icon: 'world', title: 'Mundo y escenas renovados', body: 'El cielo de tu mundo, las pantallas de carga y las gráficas siguen la misma paleta, con contornos más finos.', to: '/mas/mundo' },
    ],
  },
  {
    id: '2026-11-20-regalo-regreso',
    date: '2026-11-20',
    title: 'Un regalo por volver',
    intro: 'Si pasas varios días sin entrar, Tití te espera con monedas.',
    items: [
      { icon: 'coins', title: 'Monedas por volver', body: 'Si abres la app después de 7 días o más sin entrar, te aparece un regalo de 50 monedas de Tití en el Inicio. Sirven en el clóset de tu avatar y no valen plata real.', to: '/' },
    ],
  },
  {
    id: '2026-11-17-mapa-misiones',
    date: '2026-11-17',
    title: 'Nueva cara y un Mapa de misiones',
    intro: 'Tarjetas más suaves, un botón central para anotar gastos y misiones diarias que rotan.',
    items: [
      { icon: 'sparkles', title: 'Look más limpio', body: 'Tarjetas suaves, sin bordes gruesos, y una barra inferior nueva con un botón grande en maíz para anotar tu gasto.' },
      { icon: 'world', title: 'Mapa', body: 'Tu semana es un camino: cada día que completas tus 3 misiones se enciende una parada. Tus metas de plata siguen en Bolsillos.', to: '/mapa' },
      { icon: 'swords', title: 'Misiones que cambian cada día', body: 'Anota tu día y dos misiones más: duelo relámpago de precios, predecir tu gasto, mirar cómo vas o una lección.', to: '/mapa' },
      { icon: 'trophy', title: 'Jefe del domingo', body: 'Completa las misiones 5 de los 7 días y reclama monedas de Tití extra. No valen plata real.' },
    ],
  },
  {
    id: '2026-11-17-imagen-nueva',
    date: '2026-11-17',
    title: 'Myfinance estrena imagen y un clóset enorme',
    intro: 'Nuevos colores, nueva letra, un Tití más expresivo y más de cien cosas para vestir a tu avatar.',
    items: [
      { icon: 'sparkles', title: 'Imagen propia', body: 'Papel y tinta: azul noche, azul ultramar y amarillo maíz, con letra nueva en los títulos y un ícono nuevo con la cara de Tití.' },
      { icon: 'paw', title: 'Personajes con más carácter', body: 'Tití, Granizo, Brownie, Don Prestón y Cerdito Meta tienen un dibujo nuevo, más vivo y expresivo.' },
      { icon: 'avatar', title: 'Clóset del avatar', body: 'Ropa ancha tipo oversize, gorras, gafas, aretes, relojes, cadenas, peinados y fondos. Pruébate lo que quieras antes de pagar.', to: '/mas/avatar' },
      { icon: 'trophy', title: 'Lo especial cuesta monedas', body: 'Lo básico es gratis y lo más especial se compra con las monedas de Tití que ganas en la ruta diaria, el baúl y resistiendo antojos. No valen plata real. Hay ediciones limitadas hasta el 6 de enero.' },
      { icon: 'sparkles', title: 'Marcas de mentiritas', body: 'Prendas y relojes con nombres de chiste y dibujos propios. Son una parodia: no tienen relación con ninguna marca real.' },
    ],
  },
  {
    id: '2026-11-17-ingresos-3-anos',
    date: '2026-11-17',
    title: 'Tus ingresos y tus próximos 3 años',
    intro: 'En el Inicio, una tarjeta nueva mira cómo han cambiado tus ingresos y te muestra qué pasaría en 3 años con lo que ganas hoy.',
    items: [
      { icon: 'target', title: 'Antes y ahora', body: 'Compara lo que ganabas al mes en tus primeros meses con lo de los últimos, y te dice si tu ingreso subió, bajó o se mantiene.' },
      { icon: 'target', title: 'Tus próximos 3 años', body: 'Cuánto entraría si sigues ganando lo de hoy, cuánto si tu ingreso sigue creciendo a tu ritmo, y cuánto sumarías apartando el 10, 20 o 30 % cada mes.' },
      { icon: 'target', title: 'Lo que antes te tomaba', body: 'Si tu ingreso sube mucho, te cuenta cuánto tiempo te tomaba antes ganar lo que ganaste esta semana o este mes. Es una simulación en pesos de hoy, no una promesa ni una recomendación de inversión.' },
    ],
  },
  {
    id: '2026-11-16-dolar-hoy',
    date: '2026-11-16',
    title: 'Dólar hoy en el Inicio',
    intro: 'Una línea tranquila con el dólar del día y, si la abres, qué significa para ti según tu colchón.',
    items: [
      { icon: 'target', title: 'Dólar hoy', body: 'Ves el dólar y si subió o bajó frente a ayer. Toca la línea para ver una idea sencilla según tu colchón y lo que tienes libre. Es solo educativo: no es una recomendación de inversión.', to: '/mas/mercado' },
      { icon: 'target', title: 'Noticias en palabras sencillas', body: 'Dentro de la tarjeta verás hasta 2 titulares recientes escritos por el equipo, con qué significan para ti, un enlace a la fuente y "Explícamelo en 1 minuto", que te lleva a una lección corta (y te da XP al completarla).', to: '/mas/logros' },
      { icon: 'target', title: 'Tú decides si la ves', body: 'Puedes ocultarla con "No mostrar más" y volver a activarla en Ajustes, junto al precio del USDT.' },
    ],
  },
  {
    id: '2026-11-15-inicio-visual',
    date: '2026-11-15',
    title: 'El Inicio se ve mejor',
    intro: 'Rediseñamos el Inicio para que todo se entienda al abrir la app: el saldo gigante, Tití al lado y las secciones con sus propios íconos.',
    items: [
      { icon: 'target', title: 'Saldo más grande y Tití al lado', body: 'El patrimonio total ahora se lee grandísimo y Tití aparece a la derecha con el ánimo del momento (duerme de noche, celebra si anotaste, se preocupa si la racha corre peligro).' },
      { icon: 'target', title: 'Secciones más claras', body: 'Mi mes y Últimos movimientos arrancan con un íconito, para ubicarte más rápido. Los avisos de Para ti aparecen en cascada suave.' },
      { icon: 'target', title: 'Atajos con chip de color', body: 'Mesada, Ventas, Préstamos y Metas ahora traen un cuadrito de color detrás del ícono, para que el dedo apunte al botón.' },
    ],
  },
  {
    id: '2026-11-08-ventas-ingreso',
    date: '2026-11-08',
    title: 'Tus ingresos del negocio cuentan como ventas',
    intro: 'Si anotas un ingreso con la categoría de tu negocio, ya aparece en sus ventas.',
    items: [
      { icon: 'target', title: 'Ingreso con categoría del negocio', body: 'Al anotar un ingreso, elige la categoría de ventas de tu negocio (por ejemplo Granizados). Se suma a las ventas y a la ganancia en Negocios. Los ingresos que ya anotaste con esa categoría también cuentan.', to: '/negocios' },
    ],
  },
  {
    id: '2026-11-08-aceptar-error',
    date: '2026-11-08',
    title: 'Aceptar los términos ya no se queda trabado',
    intro: 'Arreglamos el botón de aceptar, y si algo falla ahora te dice la causa. Además, los textos son más cortos y hablamos como equipo.',
    items: [
      { icon: 'target', title: 'Mensajes claros', body: 'Si no hay internet o el servidor no responde, la app te lo dice con palabras sencillas en vez de un error genérico.' },
    ],
  },
  {
    id: '2026-11-08-terminos-admin',
    date: '2026-11-08',
    title: 'Términos para usar la app y más administradores',
    intro: 'Myfinance te da mejores consejos con tus datos, así que aceptar los términos es necesario para usarla.',
    items: [
      { icon: 'target', title: 'Aceptar para usar', body: 'Al entrar aceptas los términos: se suman tus cifras resumen (nunca cada gasto ni nota) y con eso te damos consejos a tu medida. Si quieres retirar tu permiso, puedes eliminar tu cuenta en Ajustes.', to: '/mas/ajustes' },
    ],
  },
  {
    id: '2026-11-14-ventas-del-dia',
    date: '2026-11-14',
    title: 'Ventas del día, sin anotar una por una',
    intro: 'En Negocios ya no tienes que anotar cada granizado: pones el total del día y listo.',
    items: [
      { icon: 'target', title: 'Anotar ventas del día', body: 'Un botón en cada negocio: eliges hoy, ayer o antier, escribes cuánto vendiste en total y a qué cuenta entró. Es una sola venta.', to: '/negocios' },
      { icon: 'target', title: 'Aviso en la tarde', body: 'Desde las 6 p. m., si tu negocio está en marcha y hoy no has anotado ventas, el Inicio te pregunta "¿cuánto vendiste hoy?" y te lleva a anotarlo en un toque.', to: '/negocios' },
      { icon: 'target', title: 'Sin números rojos que asustan', body: 'Si compraste insumos pero aún no anotas ventas, ya no sale una ganancia negativa: te avisamos que faltan las ventas. Y si todavía no recuperas lo invertido, te dice cuánto falta.', to: '/negocios' },
    ],
  },
  {
    id: '2026-11-13-resistencia',
    date: '2026-11-13',
    title: 'Premios por tu cabeza fría',
    intro: 'Dejar pasar un antojo ahora también cuenta: Tití lo celebra contigo.',
    items: [
      { icon: 'target', title: 'XP y monedas por resistir', body: 'Cada antojo que dejas pasar en el Enfriador te da 25 XP y 3 monedas de Tití (sin valor real). Tití se pone contento y celebra cuando llevas días seguidos.', to: '/mas/enfriador' },
      { icon: 'target', title: '¿Fue un antojo?', body: 'Al anotar un gasto desde $50.000, te ofrecemos pensarlo en el Enfriador antes de gastar. Ya llevamos el precio y la nota.', to: '/nuevo' },
      { icon: 'target', title: 'Tres lecciones nuevas', body: 'El efecto anclaje, el FOMO y el sesgo del presente: por qué compramos de más y cómo frenarlo.', to: '/mas/logros' },
      { icon: 'target', title: 'Emoción en tus movimientos', body: 'Si anotaste cómo te sentías, ves el emoji junto al gasto en Movimientos.', to: '/movimientos' },
    ],
  },
  {
    id: '2026-11-12-radar',
    date: '2026-11-12',
    title: 'Radar de gastos emocionales',
    intro: 'Descubre en qué momentos gastas más: cuando estás estresado, aburrido, celebrando…',
    items: [
      { icon: 'target', title: '¿Cómo te sentías?', body: 'Al anotar un gasto puedes tocar cómo te sentías. Es opcional y solo lo ves tú.', to: '/nuevo' },
      { icon: 'target', title: 'Tu radar', body: 'Con 5 gastos así, el Coach te muestra qué emoción pesa más, si se repite un día de la semana y cuándo cada gasto te sale más caro. Sin regaños: solo para conocerte.', to: '/mas/coach' },
    ],
  },
  {
    id: '2026-11-11-enfriador',
    date: '2026-11-11',
    title: 'Enfriador de compras',
    intro: 'Antes de comprar algo por impulso, anótalo y piénsalo con calma unos días.',
    items: [
      { icon: 'target', title: 'Congela el antojo', body: 'Anota qué quieres, cuánto cuesta y cómo te sientes. Se congela 48 o 72 horas y, cuando pasa el tiempo, Tití te pregunta si todavía lo quieres. No es un gasto y no mueve tu plata.', to: '/mas/enfriador' },
      { icon: 'target', title: 'Cuántas horas de tu tiempo cuesta', body: 'Si cuentas cuánto te entra en "Mi ingreso", la app te dice a cuántas horas de trabajo o estudio equivale lo que quieres comprar.', to: '/mas/ingresos' },
      { icon: 'target', title: 'Si lo dejas pasar', body: 'Puedes apartar ese valor en una de tus metas (una reserva en la app: tu plata sigue en tu cuenta) y ver cuánto no salió y tu racha de resistencia.', to: '/mas/enfriador' },
    ],
  },
  {
    id: '2026-11-10-preguntas',
    date: '2026-11-10',
    title: 'Preguntas rápidas de un toque',
    intro: 'De vez en cuando Tití te hará una pregunta corta para saber cómo te va con la app.',
    items: [
      { icon: 'target', title: 'Contesta con un toque', body: 'Sí, más o menos o no. Sin escribir y sin obligación: si no quieres, tocas "Ahora no". Tus respuestas nos ayudan a mejorar Myfinance.', to: '/' },
    ],
  },
  {
    id: '2026-11-09-deudas',
    date: '2026-11-09',
    title: 'Cuánto apartar para tus deudas',
    intro: 'La app ahora te dice cuánto sacar para pagar tus cuotas, y lo que te queda libre después.',
    items: [
      { icon: 'target', title: 'Para tus deudas', body: 'En "Mi mes" ves cuánto toca pagar de deudas en tu periodo (mes, quincena o semana), cuánto llevas y cuánto falta. Debajo, lo que te queda libre después de pagarlas.', to: '/' },
      { icon: 'target', title: 'Un "por día" más real', body: 'El "puedes gastar por día" del próximo pago ya descuenta lo que falta por pagar de deudas. Para que funcione, pon la cuota y el día de pago de cada deuda en Patrimonio.', to: '/mas/patrimonio' },
    ],
  },
  {
    id: '2026-11-08-cupos',
    date: '2026-11-08',
    title: 'Cupos que se cuidan',
    intro: 'Los cupos de Myfinance son pocos. Esta es la regla, para que nadie se sorprenda.',
    items: [
      { icon: 'target', title: 'Abre la app y conservas tu cupo', body: 'Si pasas 30 días sin abrir la app, te avisamos por correo a los 7, 14, 21 y 27 días. Abrirla una sola vez basta para conservar tu cupo.', to: '/mas/ajustes' },
      { icon: 'target', title: 'Tus datos siempre están a salvo', body: 'Si no vuelves, tu cuenta se desactiva y el cupo pasa a otra persona. No borramos tus datos y puedes volver cuando haya un cupo libre. Está en los términos de uso.', to: '/mas/ajustes' },
      { icon: 'target', title: 'Correos más bonitos', body: 'Tus resúmenes, alertas y recordatorios ahora llegan con gráficos y con Tití.', to: '/' },
    ],
  },
  {
    id: '2026-11-09-uso',
    date: '2026-11-09',
    title: 'Entender cómo se usa la app',
    intro: 'Un cambio pequeño y opcional para mejorar Myfinance con quienes ya comparten sus hábitos.',
    items: [
      { icon: 'target', title: 'Tiempo de uso (opcional)', body: 'Si compartes tus hábitos, ahora también sumamos cuánto tiempo y a qué horas usas la app, sin saber qué ves ni tus montos. Puedes apagarlo en Ajustes y se borra de tu teléfono.', to: '/ajustes' },
    ],
  },
  {
    id: '2026-11-08-amigos',
    date: '2026-11-08',
    title: 'Invita a un amigo y una app más cuidada',
    intro: 'Pequeños cambios para que Myfinance sea más fácil de compartir y más estable.',
    items: [
      { icon: 'target', title: 'Invitar a un amigo', body: 'En Logros, "Invitar a un amigo" comparte tu nivel y tu racha (sin montos) junto con la web para descargar la app.', to: '/mas/logros' },
      { icon: 'target', title: 'Mejor con teclado', body: 'Las ventanas ahora mantienen el foco dentro de ellas, para que moverse con el teclado no se escape al fondo.' },
      { icon: 'target', title: 'Más estable', body: 'Si algo se rompe, ahora nos enteramos antes, sin guardar nombres, correos ni montos.' },
    ],
  },
  {
    id: '2026-11-08-titi',
    date: '2026-11-08',
    title: 'Conoce a Tití',
    intro: 'Tití, un mono tití de Colombia, es ahora tu guía en la app.',
    items: [
      { icon: 'target', title: 'Un nuevo guía con ánimo propio', body: 'Tití se alegra cuando anotas, se preocupa contigo si el ciclo está apretado, duerme de noche y celebra cuando completas tu ruta.', to: '/' },
      { icon: 'target', title: 'Sin regaños', body: 'Cuando algo va mal, Tití te acompaña y propone un paso pequeño. Las monedas ahora se llaman monedas de Tití.', to: '/' },
    ],
  },
  {
    id: '2026-11-07-periodo',
    date: '2026-11-07',
    title: 'Tú eliges cómo contar tu mes',
    intro: 'En el Inicio ahora puedes ver tus ingresos y gastos por mes, por quincena o de pago a pago.',
    items: [
      { icon: 'target', title: 'Mes, Quincena o Mi pago', body: 'Elige en "Mi mes": todo el mes, por quincenas (del 1 al 15 y del 16 al fin de mes) o de pago a pago. El Coach usa lo mismo que escojas.', to: '/' },
    ],
  },
  {
    id: '2026-11-07-cuentas-claras',
    date: '2026-11-07',
    title: 'Tus cuentas, sin mezclar',
    intro: 'Lo personal y lo del negocio ahora se miran por separado, y el Inicio sigue tu ciclo de pago.',
    items: [
      { icon: 'target', title: 'Mi mes, mi quincena o mi semana', body: 'Ingresos y gastos del Inicio ahora cuentan solo tu plata personal y siguen cada cuánto te pagan, igual que el Coach.', to: '/' },
      { icon: 'target', title: 'El negocio, aparte', body: 'Si tienes movimientos del negocio, los ves en una línea propia en vez de mezclarse con tus gastos.', to: '/negocios' },
    ],
  },
  {
    id: '2026-11-07-pulido',
    date: '2026-11-07',
    title: 'Detalles más limpios',
    intro: 'Pulimos el Inicio: colores, textos y tarjetas más parejos.',
    items: [
      { icon: 'target', title: 'Textos más claros', body: 'Ahora dice cuánto entró de más frente a lo que salió, y el Coach muestra tu nivel en vez de un número.', to: '/' },
      { icon: 'target', title: 'Todo más parejo', body: 'El saldo sin tonos rojos, el saludo en una línea y los movimientos sin el nombre repetido.', to: '/' },
    ],
  },
  {
    id: '2026-11-07-inicio',
    date: '2026-11-07',
    title: 'Un Inicio más ordenado',
    intro: 'Lo de hoy primero, un solo aviso a la vez y todo en su lugar.',
    items: [
      { icon: 'target', title: 'Tus 3 desafíos de hoy', body: 'Ahora son tres tarjetas grandes justo debajo de tu saldo. Tócalas para hacerlas y míralas llenarse.', to: '/' },
      { icon: 'target', title: 'Un aviso a la vez', body: 'Dejamos de apilar tarjetas: te mostramos solo el aviso más importante y los demás esperan su turno.', to: '/' },
      { icon: 'target', title: 'Tu mes, en un solo lugar', body: 'Ingresos, gastos, lo que te sobra y tu reparto quedan juntos. La gráfica de tu saldo ahora se abre con "Ver evolución".', to: '/' },
    ],
  },
  {
    id: '2026-11-06-escudos',
    date: '2026-11-06',
    title: 'Escudos, fiesta y liga semanal',
    intro: 'Tu racha ahora tiene red de seguridad y la ruta diaria se siente más como un juego.',
    items: [
      { icon: 'target', title: 'Escudo de racha', body: 'Cada 7 días seguidos ganas un escudo (guardas hasta 2). Si un día se te pasa anotar, el escudo cubre ese día y tu racha sigue.', to: '/mas/logros' },
      { icon: 'target', title: 'Fiesta al completar tu ruta', body: 'Al terminar los tres pasos de hoy, Rufo celebra y ganas tus monedas.', to: '/' },
      { icon: 'target', title: '16 lecciones nuevas', body: 'Presupuesto, fondo de emergencia, tarjeta de crédito, CDT, inflación, estafas y más. Ahora hay 25 lecciones de 2 minutos.', to: '/mas/logros' },
      { icon: 'target', title: 'Liga semanal', body: 'Con un toque creas una liga de 7 días con tus amigos: gana quien complete más días su ruta diaria.', to: '/mas/retos' },
    ],
  },
  {
    id: '2026-11-06-ruta',
    date: '2026-11-06',
    title: 'Tu ruta de hoy',
    intro: 'Tres pasos cortos cada día para que la app te guíe, como un juego.',
    items: [
      { icon: 'target', title: 'Tres pasos y un botón', body: 'Anota tu día, mira cómo vas y aprende algo nuevo. Un solo botón "Continuar" te lleva al siguiente paso y, al terminar, ganas monedas de Rufo y XP.', to: '/' },
      { icon: 'target', title: 'Hoy no gasté', body: 'Si hoy no gastaste nada, tócalo y tu racha sigue viva. Ya no tienes que inventar un movimiento.', to: '/' },
    ],
  },
  {
    id: '2026-11-06-resenas-auto',
    date: '2026-11-06',
    title: 'Tu reseña aparece al instante',
    intro: 'Si dejas 4 o 5 estrellas y marcas la casilla, tu opinión sale enseguida en nuestra web.',
    items: [
      { icon: 'target', title: 'Sin esperas', body: 'Las reseñas con permiso y 4 o 5 estrellas se muestran al momento. Las revisamos después y puedes borrar la tuya cuando quieras.', to: '/mas/resena' },
    ],
  },
  {
    id: '2026-11-06-resenas',
    date: '2026-11-06',
    title: 'Cuéntanos cómo te ha parecido',
    intro: 'Ahora puedes dejar tu reseña de Myfinance, y si quieres, aparece en nuestra web.',
    items: [
      { icon: 'target', title: 'Tu reseña', body: 'Estrellas y unas palabras. Solo se publica en la web si marcas la casilla y después de que la revisemos. La puedes cambiar o borrar cuando quieras.', to: '/mas/resena' },
    ],
  },
  {
    id: '2026-11-03-gasto-grande',
    date: '2026-11-03',
    title: 'Un gasto grande no arruina nada',
    intro: 'Si un día gastas más de lo normal, la app te acompaña en vez de regañarte.',
    items: [
      { icon: 'target', title: 'Mensaje y plan por día', body: 'Al anotar un gasto grande te decimos cuánto te queda por día para cerrar el ciclo bien. Puedes marcarlo como "de una sola vez" para que no cuente en tus avisos.', to: '/nuevo' },
      { icon: 'target', title: 'Inicio más amable', body: 'Ya no dice "Te pasaste". Ahora te muestra cuánto ha salido de más, y sin contar el gasto único si lo marcaste.', to: '/' },
    ],
  },
  {
    id: '2026-11-02-prestamo-tarjeta',
    date: '2026-11-02',
    title: 'Presta tu tarjeta sin enredos',
    intro: 'Si alguien paga con tu tarjeta de crédito, ahora queda como préstamo y no como gasto tuyo.',
    items: [
      { icon: 'target', title: 'Préstamo con tarjeta', body: 'En Nuevo préstamo elige "Tarjeta" en vez de una cuenta: lo que debes en la tarjeta sube solo, no se descuenta de tus cuentas y queda como plata que te deben.', to: '/ahorro' },
    ],
  },
  {
    id: '2026-11-02-mas',
    date: '2026-11-02',
    title: 'Más, más ordenado',
    intro: 'Rehicimos el menú Más para que todo esté en su lugar y se vea limpio.',
    items: [
      { icon: 'target', title: 'Cuatro grupos claros', body: 'Mi plata, Entender y crecer, Jugar y compartir, y La app. Todas las opciones se ven iguales y los textos se leen completos.', to: '/mas' },
      { icon: 'target', title: 'Coach a la mano', body: 'El Coach queda destacado arriba, debajo de tu perfil. Lo técnico quedó en "Avanzado".', to: '/mas/coach' },
    ],
  },
  {
    id: '2026-11-02-quincena',
    date: '2026-11-02',
    title: 'Bolsillos por quincena y saldo que cuadra',
    intro: 'Dos arreglos para que tus cuentas y tus topes se parezcan a cómo te llega la plata.',
    items: [
      { icon: 'target', title: 'Bolsillos por quincena', body: 'Al crear o editar un bolsillo de gasto elige "Cada quincena": el tope se reinicia el día 1 y el 16. Tus bolsillos de siempre siguen mensuales.', to: '/mas/presupuesto' },
      { icon: 'target', title: 'Subir el saldo a mano ahora pregunta', body: 'Si subes el saldo de una cuenta, la app te pregunta si esa plata te entró. Si sí, queda como ingreso y cuenta en tus ingresos del mes.', to: '/ahorro' },
    ],
  },
  {
    id: '2026-11-02-mundo',
    date: '2026-11-02',
    title: 'Tu mundo, más vivo y con premios',
    intro: 'Ahora ganas objetos con misiones, abres un baúl cada día y tu mundo se ve más bonito.',
    items: [
      { icon: 'target', title: 'Misiones con "Reclamar"', body: 'Cada objeto es una misión con su barrita de avance. Al cumplirla tocas "Reclamar" y aparece en tu mundo. Completa una serie y te llega un premio especial.', to: '/mas/mundo' },
      { icon: 'target', title: 'Baúl del día', body: 'Anota algo hoy, toca el baúl 3 veces y gana monedas de Rufo. Cada 7.º baúl es dorado. Las monedas son solo de la app y sirven para decorar.', to: '/mas/mundo' },
      { icon: 'target', title: 'Foto y visitas', body: 'Comparte una foto de tu mundo (sin montos). Si quieres, tus amigos de retos pueden visitarlo y dejarte una flor o una estrella. Lo activas y lo apagas cuando quieras.', to: '/mas/mundo' },
      { icon: 'target', title: 'Un mundo con vida', body: 'Tu brasero crece con la racha, llegan vecinos según lo que haces, hay decoración en Navidad, 20 de julio y quincena, y el cielo se ve más bonito. Puedes mover objetos y cambiar el techo.', to: '/mas/mundo' },
    ],
  },
  {
    id: '2026-11-02-coach',
    date: '2026-11-02',
    title: 'Un coach más justo y amable',
    intro: 'Ahora el coach calcula mejor con tu plata real y te habla con calma.',
    items: [
      { icon: 'target', title: 'Cuentas más justas', body: 'Un gasto único como el arriendo ya no se multiplica en la proyección, y si tu sueldo aún no llega completo no te hace ver en rojo.', to: '/mas/coach' },
      { icon: 'target', title: 'Primero lo bueno', body: 'Los consejos abren con tus logros, avisan de una sola cosa fuerte a la vez y con pocos datos no te ponen nota.', to: '/mas/coach' },
    ],
  },
  {
    id: '2026-11-02-colores',
    date: '2026-11-02',
    title: 'Colores nuevos, más calmados',
    intro: 'Cambiamos la paleta a grafito con verde azulado para que la app se sienta tranquila y para todo el mundo.',
    items: [
      { icon: 'target', title: 'Look más neutro', body: 'Botones, pestañas y gráficas ahora van en verde azulado; los ingresos en menta y los gastos en terracota suave, siempre con su signo para distinguirlos.', to: '/' },
    ],
  },
  {
    id: '2026-11-02-deudas',
    date: '2026-11-02',
    title: 'Deudas con cerdito y tarjeta de crédito',
    intro: 'Ahora ves cómo tu deuda va bajando y puedes elegir con qué tarjeta pagaste.',
    items: [
      { icon: 'target', title: 'Cerdito de deudas', body: 'En Patrimonio → Mis deudas, el cerdito te muestra cuánto llevas pagado. Con "Pagar o abonar" baja la deuda y la cuenta que elijas, y queda anotado en Movimientos.', to: '/mas/patrimonio' },
      { icon: 'wallet', title: 'Gastos con tarjeta de crédito', body: 'Al anotar un gasto, toca tu tarjeta (la agregas como deuda en Patrimonio): el gasto se suma solo a lo que debes y tu saldo no baja hasta que pagues la tarjeta. Te avisamos si te pasas del cupo.', to: '/nuevo?tipo=expense' },
    ],
  },
  {
    id: '2026-11-01-android',
    date: '2026-11-01',
    title: 'Mejor en tu celular Android',
    intro: 'Si usas la app de Android (APK), ahora trae más atajos.',
    items: [
      { icon: 'wallet', title: 'Widget con Rufo y tu racha', body: 'Agrega el widget de Myfinance: Rufo está contento si hoy ya anotaste y triste si te falta, con la llama de tu racha. Anota un ingreso o un gasto con un toque. Vincúlalo en Ajustes → Widget de Rufo.', to: '/mas/ajustes' },
      { icon: 'target', title: 'Atajos en el ícono', body: 'Mantén presionado el ícono de Myfinance para anotar un ingreso, un gasto o ver tu semana al instante.' },
      { icon: 'fix', title: 'Aviso de versión nueva', body: 'Cuando haya una versión nueva de la app de Android, te lo avisamos en el Inicio con el botón para descargarla.' },
    ],
  },
  {
    id: '2026-11-01-detalles',
    date: '2026-11-01',
    title: 'Pequeños detalles que importan',
    intro: 'Cositas que te hacen la vida más fácil.',
    items: [
      { icon: 'wallet', title: 'Abonos', body: 'Si te pagan una parte de un fiado o de un préstamo, anótala: queda lo que falta y cada abono sale en Movimientos.', to: '/negocios' },
      { icon: 'fix', title: 'Deshacer', body: 'Si borras un movimiento, un fiado o un préstamo por error, tienes unos segundos para recuperarlo.', to: '/movimientos' },
      { icon: 'chart', title: 'Mercado guiado', body: 'Las gráficas se ven al entrar y arriba te decimos en qué punto estás según tu colchón y lo que tienes libre.', to: '/mas/mercado' },
      { icon: 'target', title: 'Cierre de mes', body: 'Los primeros días del mes te contamos cómo cerraste el anterior frente al otro.', to: '/' },
      { icon: 'fix', title: 'Letra más grande y avisos', body: 'Puedes agrandar la letra en Ajustes. También avisamos si no hay internet o si tu respaldo lleva días sin actualizarse, y los ajustes de saldo quedan anotados.', to: '/mas/ajustes' },
    ],
  },
  {
    id: '2026-11-01-rastro',
    date: '2026-11-01',
    title: 'Todo deja rastro',
    intro: 'Lo que prestas y lo que fías ahora aparece en Movimientos, para que nada se pierda.',
    items: [
      { icon: 'wallet', title: 'Préstamos en Movimientos', body: 'Cuando prestas plata, te la devuelven o borras un préstamo, queda anotado con la persona y la cuenta. No cuenta como gasto ni ingreso.', to: '/movimientos' },
      { icon: 'target', title: 'Fiados con historial', body: 'Anotar o borrar un fiado también queda en Movimientos. Cuando lo cobras, sigue entrando como venta.', to: '/movimientos' },
    ],
  },
  {
    id: '2026-11-01-iconos',
    date: '2026-11-01',
    title: 'Íconos nuevos en toda la app',
    intro: 'Cambiamos los emojis por íconos dibujados, que se ven igual en todos los celulares.',
    items: [
      { icon: 'target', title: 'Logros, rachas y encuestas', body: 'Insignias, racha, medallas, encuesta y mensajes ahora usan íconos del mismo estilo de la app.', to: '/mas/logros' },
      { icon: 'fix', title: 'App de Android', body: 'Si instalas el APK desde nuestra página, las mejoras te llegan solas: no tienes que volver a descargarlo.' },
    ],
  },
  {
    id: '2026-11-01-pulido',
    date: '2026-11-01',
    title: 'Más fácil de ver y de tocar',
    intro: 'Pulimos el aspecto en todas las pantallas.',
    items: [
      { icon: 'target', title: 'Pestaña activa más clara', body: 'En la barra de abajo, la pantalla donde estás se marca con una píldora de color.' },
      { icon: 'wallet', title: 'Títulos y botones', body: 'Todos los títulos de sección llevan la misma marca roja y los botones redondos son más grandes para tocarlos mejor.' },
      { icon: 'chart', title: 'Íconos en recurrentes', body: 'Tus pagos recurrentes también muestran el ícono de su categoría.', to: '/mas/recurrentes' },
    ],
  },
  {
    id: '2026-11-01-orden',
    date: '2026-11-01',
    title: 'Un Inicio más claro',
    intro: 'Pusimos lo importante arriba y le dimos más vida a tus movimientos.',
    items: [
      { icon: 'wallet', title: 'Inicio ordenado', body: 'Primero tu saldo, tu próximo pago y lo del mes; los avisos de instalar la app o activar notificaciones se fueron al final.', to: '/' },
      { icon: 'chart', title: 'Te sobran o te pasaste', body: 'Debajo de tus ingresos y gastos del mes ves de una cuánto te sobra o cuánto te pasaste.', to: '/' },
      { icon: 'target', title: 'Íconos por categoría', body: 'Cada movimiento muestra el ícono de su categoría, y en Movimientos ves cuánto gastaste cada día.', to: '/movimientos' },
    ],
  },
  {
    id: '2026-11-01-mercado-vivo',
    date: '2026-11-01',
    title: 'Mercado en vivo',
    intro: 'Ahora el Mercado se ve como una plataforma de trading: gráficas y precios en tiempo real. Aquí solo se mira y se aprende; para comprar te llevamos a otra app.',
    items: [
      { icon: 'chart', title: 'Gráficas y precios en vivo', body: 'Bitcoin, Ethereum, Solana, acciones como Apple o Nvidia y el dólar contra el peso. También puedes ver otro símbolo. Las dibuja TradingView; solo se cargan si tú lo activas.', to: '/mas/mercado' },
      { icon: 'wallet', title: 'Botón Comprar', body: 'Myfinance no compra ni vende. El botón te lleva a una app hecha para eso (Binance, Trii, Hapi, eToro…) según lo que estés mirando.', to: '/mas/mercado' },
    ],
  },
  {
    id: '2026-11-01-fecha',
    date: '2026-11-01',
    title: 'Cambia la fecha de un movimiento',
    intro: '¿Te llegó la plata el 31 pero es para la mesada del mes siguiente? Ahora lo puedes corregir.',
    items: [
      { icon: 'fix', title: 'Fecha editable', body: 'Al editar un movimiento (o crear uno) puedes elegir el día. Así cuenta en el ciclo y el mes que te corresponde.', to: '/movimientos' },
    ],
  },
  {
    id: '2026-10-31-mercado',
    date: '2026-10-31',
    title: 'Mercado: aprende antes de invertir',
    intro: 'Una sección para ir pensando en invertir con cabeza. Myfinance no compra ni vende nada y no toca tu plata.',
    items: [
      { icon: 'trend', title: 'Lista de seguimiento', body: 'Anota las acciones que te llaman la atención con el precio que ves en tu comisionista y mira cuándo lo actualizaste por última vez.', to: '/mas/mercado' },
      { icon: 'target', title: 'Antes de comprar, revisa tus números', body: 'Dices cuánto piensas poner y comparo con tu fondo de imprevistos, tus ingresos y lo que te queda libre. No es una recomendación: es tu propia plata hablando.', to: '/mas/mercado' },
      { icon: 'wallet', title: 'Comprar en tu comisionista', body: 'Atajos a Trii, Tyba, Hapi y eToro. Ahí abres tu cuenta y compras; recuerda confirmar que estén vigilados por la Superfinanciera.', to: '/mas/mercado' },
      { icon: 'fix', title: 'Arreglos y accesibilidad', body: 'Textos más grandes y botones más fáciles de tocar, y varios arreglos al guardar movimientos, metas, recurrentes e inventario.' },
    ],
  },
  {
    id: '2026-10-30-perfil',
    date: '2026-10-30',
    title: 'Mi perfil: tus números en un solo lugar',
    intro: 'Ahora en «Más» tienes tu perfil con todas tus estadísticas.',
    items: [
      { icon: 'avatar', title: 'Mi perfil', body: 'Tu nivel, tu racha, cuánto ahorras, en qué gastas más y cómo van tus metas, todo junto. Se calcula en tu teléfono.', to: '/mas/perfil' },
    ],
  },
  {
    id: '2026-10-30-ilustraciones',
    date: '2026-10-30',
    title: 'Más dibujos, más vida',
    intro: 'Renovamos las pantallas de carga y las vacías: ahora cuentan una historia con Rufo y su pandilla.',
    items: [
      { icon: 'sparkles', title: 'Una entrada con mundo', body: 'Al abrir la app, Rufo recorre las etapas de tu mundo (de la banca a la torre) mientras se llenan cinco monedas.' },
      { icon: 'sparkles', title: 'Cargas con personajes', body: 'Cuando guardas o cargas datos, las monedas caen en Cerdito Meta. Cada pantalla de espera tiene su personaje.' },
      { icon: 'target', title: 'Pantallas vacías que te guían', body: 'Si aún no hay nada (movimientos, retos, ideas…), un personaje te dice qué va a pasar ahí y te lleva a hacerlo.', to: '/movimientos' },
      { icon: 'trophy', title: 'Sello al guardar', body: 'Al terminar un movimiento aparece un sello con un chulo que se dibuja y confeti. Si tienes activado "reducir movimiento" en tu celular, todo queda quieto.' },
    ],
  },
  {
    id: '2026-10-30-monedas',
    date: '2026-10-30',
    title: 'Regalo para fundadores: 2 monedas gratis',
    intro: 'Por haber llegado primero, a cada fundador le regalamos monedas cripto. No cuesta nada: solo hay que desbloquearlas.',
    items: [
      { icon: 'coins', title: 'Desbloquea tus 2 monedas', body: 'Si eres fundador, entra a Mi cripto y toca "Desbloquear mis 2 monedas". Es una preorden gratis: no pagas ni compras nada.', to: '/mas/cripto' },
      { icon: 'wallet', title: 'Dinos a qué billetera mandarlas', body: 'En la preorden pegas la dirección pública de tu billetera de Solana (la de Phantom, por ejemplo). Si aún no tienes, te mostramos cómo crearla gratis. Nunca te pedimos tu frase semilla ni tus llaves. Cuando te las enviemos, te lo mostramos ahí mismo.', to: '/mas/cripto' },
    ],
  },
  {
    id: '2026-10-30-metas',
    date: '2026-10-30',
    title: 'Tus metas, con asistente',
    intro: 'Cuéntale a la app de qué trata cada meta y te acompaña hasta que la logres.',
    items: [
      { icon: 'target', title: 'Dime de qué trata tu meta', body: 'Tecnología, un gusto, inversión, viaje, estudio… Según el tema te doy un consejo corto para comprar mejor o apartar con cabeza.', to: '/mas/metas' },
      { icon: 'sparkles', title: 'Cuando te llega plata, apartamos poquito', body: 'Al anotar un ingreso te propongo cuánto apartar para cada meta (hasta el 20 %, sin ahogarte). Desmarcas las que no quieras y listo.', to: '/nuevo?tipo=income' },
      { icon: 'bell', title: 'Link de la compra y recordatorio', body: 'Guarda el link del producto. Cuando completes la meta te aviso en Pendientes y te llevo directo a comprarlo. Marca "Ya la compré" para que deje de avisarte.', to: '/mas/metas' },
    ],
  },
  {
    id: '2026-10-29-compartir',
    date: '2026-10-29',
    title: 'Comparte tus comprobantes con Myfinance',
    intro: 'Pagaste o te pagaron: ahora el comprobante se convierte en movimiento sin que tengas que teclearlo todo.',
    items: [
      { icon: 'sparkles', title: 'Compartir desde Nequi, el banco o la galería', body: 'En Android, con la app instalada, toca Compartir en el comprobante y elige Myfinance. Se abre el movimiento con el monto y a quién ya llenos, y la imagen queda guardada como recibo.', to: '/nuevo' },
      { icon: 'sparkles', title: 'Subir captura', body: 'En iPhone, o si prefieres, usa el botón "Subir captura" al registrar un movimiento. La lectura se hace en tu teléfono: la imagen no se sube a ningún servidor.', to: '/nuevo' },
      { icon: 'fix', title: 'Entiende mejor los comprobantes', body: 'Ahora reconoce los de Nequi (¿Cuánto? ¿Para quién?) y las transferencias de los bancos con "Valor" y "Beneficiario".' },
    ],
  },
  {
    id: '2026-10-29-rapido',
    date: '2026-10-29',
    title: 'Anotar es más rápido y tu respaldo es más grande',
    intro: 'Dos mejoras para que la app te estorbe menos y te cuide más.',
    items: [
      { icon: 'sparkles', title: 'Gasto casi de un toque', body: 'Al registrar un movimiento, la categoría y la cuenta que más usas ya vienen elegidas y primero en la lista. Casi siempre basta con el monto y Guardar.', to: '/nuevo' },
      { icon: 'fix', title: 'Respaldo en la nube sin límite chico', body: 'Si llevas muchos movimientos, tu respaldo ya no se queda sin espacio: ahora cabe mucho más y se sigue sincronizando entre tus dispositivos.' },
    ],
  },
  {
    id: '2026-10-29-confianza',
    date: '2026-10-29',
    title: 'Tus datos, tus reglas',
    intro: 'Queremos que tengas claro qué pasa con tu información y que siempre puedas decidir.',
    items: [
      { icon: 'fix', title: 'Privacidad y términos en palabras claras', body: 'Explicamos qué guardamos, para qué y cuáles son tus derechos. Los encuentras al pie de Ajustes y en la pantalla de entrada.', to: '/mas/ajustes' },
      { icon: 'fix', title: 'Eliminar mi cuenta', body: 'Si algún día te quieres ir, puedes borrar tu cuenta y todo lo que hay en la nube y en tu teléfono. Está al final de Ajustes y se confirma antes de borrar.', to: '/mas/ajustes' },
      { icon: 'target', title: 'Tus primeros pasos', body: 'En el Inicio ahora ves un camino corto de tres pasos (saldo, primer gasto y primera meta) para sacarle jugo a la app desde el primer día.' },
    ],
  },
  {
    id: '2026-10-28-cadena',
    date: '2026-10-28',
    title: 'Tu historial, con sello de verdad',
    intro: 'Tres novedades opcionales que usan tecnología de blockchain sin que tengas que saber de eso. La plata real nunca se toca.',
    items: [
      { icon: 'sparkles', title: 'Verificar mi historial', body: 'Cada movimiento deja una huella encadenada. Comprueba que nadie tocó lo que anotaste y descarga tu certificado. Tus montos y notas no salen del teléfono: solo se sella una huella de cada día.', to: '/mas/historial' },
      { icon: 'sparkles', title: 'Mi cripto (modo prueba)', body: 'Pega tu dirección pública y ve tu saldo. Puedes practicar un envío en una red de prueba, con plata de mentiras. Nunca te pedimos tu frase semilla.', to: '/mas/cripto' },
      { icon: 'trophy', title: 'Insignias en cadena', body: 'Si quieres, tus logros quedan como insignias digitales que no se venden ni se pasan a nadie. No son plata y no tienen costo.', to: '/mas/insignias' },
    ],
  },
  {
    id: '2026-10-28-mundo',
    date: '2026-10-28',
    title: 'Mi mundo: tu plata, convertida en juego',
    intro: 'Tu patrimonio ahora se ve y se siente. Tienes un mundo dibujado que crece a medida que tu plata crece.',
    items: [
      { icon: 'world', title: 'Un mundo que crece contigo', body: 'Empiezas con una banca en un parque. A medida que tu patrimonio sube pasas a una carpa, un cuartico, una casa con jardín, una casa con carro, un edificio y, en la cima, una torre con cúpula dorada y fuegos artificiales. Cambia de día a noche, con humo, fogata y ventanas que se encienden.', to: '/mas/mundo' },
      { icon: 'sparkles', title: 'Cosas que se desbloquean con tus hábitos', body: 'No todo depende de cuánta plata tengas. Un jardín de flores por 7 días de racha, un cerdito por apartar ahorro, un paraguas por tu fondo de imprevistos, una bandera por llegar al nivel 5 y globos por cumplir una meta.', to: '/mas/mundo' },
      { icon: 'trophy', title: 'Fiesta al subir de etapa', body: 'Cuando tu mundo pasa a la siguiente etapa, te lo celebramos con confeti.' },
      { icon: 'target', title: 'Siempre sabes qué sigue', body: 'Te mostramos cuánto te falta para la siguiente etapa y qué vas a desbloquear. En el inicio tienes una ventanita a tu mundo.' },
      { icon: 'fix', title: 'Tu patrimonio es solo tuyo', body: 'El mundo se calcula en tu teléfono con tu plata, tus cosas y tus deudas. No se comparte con nadie.' },
    ],
  },
  {
    id: '2026-10-27-look',
    date: '2026-10-27',
    title: 'Un look con más carácter y un menú ordenado',
    intro: 'Myfinance ahora se parece más a sus personajes: papel, tinta y mucho color. Y el menú Más ya no es una lista interminable.',
    items: [
      { icon: 'sparkles', title: 'Tarjetas con personalidad', body: 'Cada tipo de tarjeta tiene su forma: contorno de tinta con sombra para lo importante, tiquete para lo que tiene fecha, barra de color para consejos y avisos, y cifras grandes con esquinas distintas. Así sabes qué es cada cosa de un vistazo.' },
      { icon: 'paw', title: 'Más, ordenado con personajes', body: 'Lo esencial (Coach, Presupuesto, Mi ingreso, Metas, Logros y Mi semana) va arriba en tarjetas grandes con sus personajes. Lo demás está en secciones: Herramientas, Comunidad y La app.', to: '/mas' },
      { icon: 'fix', title: 'Lo avanzado, escondido hasta que lo necesites', body: 'Inventario, Patrimonio y Categorías ahora están en "Avanzado", que se abre con un toque. Menos ruido para quien apenas empieza.' },
      { icon: 'bell', title: 'Un inicio menos cargado', body: 'Ya no te preguntamos todo a la vez: una sola encuesta por vez, y el resumen de la semana aparece de domingo a martes, cuando de verdad lo miras.' },
    ],
  },
  {
    id: '2026-10-27-escuchar',
    date: '2026-10-27',
    title: 'Construimos Myfinance contigo',
    intro: 'Queremos oírte. Ahora puedes contarnos qué falla, proponer lo que quieres y ver que te respondemos.',
    items: [
      { icon: 'bug', title: 'Contarnos un problema', body: 'Si algo falla, se trabó o no se entiende, cuéntanoslo en un minuto. Se adjuntan datos técnicos (versión, tipo de celular y los últimos errores), nunca tus movimientos ni tus montos. Puedes ver exactamente qué se envía antes de mandarlo.', to: '/mas/ayuda' },
      { icon: 'reply', title: 'Te respondemos', body: 'Lo que reportes lo leemos y, si hace falta, te respondemos. La respuesta te aparece en Ayuda y comentarios, y un aviso en el inicio.', to: '/mas/ayuda' },
      { icon: 'bulb', title: 'Buzón de ideas', body: 'Propón lo que te gustaría que tuviera Myfinance y vota las ideas de los demás. Lo más votado es lo que construimos primero, y ves en qué estado va cada una.', to: '/mas/ideas' },
      { icon: 'thumbs', title: '¿Te sirvió esto?', body: 'En el Coach, Mi ingreso, el Simulador, las lecciones y el juego hay dos pulgares. Un toque nos dice qué funciones valen la pena y cuáles hay que mejorar.' },
      { icon: 'pulse', title: 'Una pregunta al mes', body: 'Una vez al mes te preguntamos qué tan probable es que recomiendes la app a un amigo, con un espacio opcional para decirnos por qué. Son 10 segundos y nos ayuda a mejorar.' },
      { icon: 'fix', title: 'Si la app se rompe', body: 'Si una pantalla falla, ya no se queda en blanco: te mostramos un aviso con un botón para enviar el reporte en un toque.' },
    ],
  },
  {
    id: '2026-10-27-ingresos',
    date: '2026-10-27',
    title: 'Myfinance se adapta a cómo te entra la plata',
    intro: 'Cada persona recibe distinto: sueldo, mesada, rebusque, negocio. Ahora la app se arma a tu manera, no al revés.',
    items: [
      { icon: 'wallet', title: 'Cómo te entra la plata', body: 'Cuéntanos de dónde viene (sueldo, mesada, rebusque, negocio, proyectos o apoyo; puedes combinar), cada cuánto llega y cuánto más o menos. Todo lo demás se ajusta a eso.', to: '/mas/ingresos' },
      { icon: 'calendar', title: 'Tu ciclo de pago, no el mes de calendario', body: 'Si te pagan por quincena o por semana, tus cuentas, tu Coach y tus topes cuentan desde tu día de pago, que es como de verdad te rinde la plata.', to: '/mas/ingresos' },
      { icon: 'clock', title: 'Cuánto falta para tu próximo pago', body: 'En el inicio ves cuántos días faltan y cuánto puedes gastar por día para llegar bien. El día de pago te avisa que repartas.' },
      { icon: 'trend', title: 'Ingreso base y colchón', body: 'Si lo que te entra cambia, te mostramos tu base segura (lo mínimo que casi siempre llega), tu promedio y cuántos meses de colchón te conviene tener.', to: '/mas/ingresos' },
      { icon: 'piggy', title: 'Reparte cada ingreso', body: 'Elige tu reparto (50·30·20, 60·20·20, 40·20·40 o 70·20·10) y mira cuánto va para necesidades, gustos y ahorro. Con un toque apartas el ahorro.', to: '/mas/ingresos' },
      { icon: 'chart', title: 'De dónde ha venido tu plata', body: 'Un resumen de tus fuentes de ingreso de los últimos 90 días, con el porcentaje de cada una.', to: '/mas/ingresos' },
      { icon: 'sparkles', title: 'Coach a tu medida', body: 'Si tu ingreso es variable, el Coach te recuerda apartar el ahorro apenas te llegue. Si vives de mesada, te dice cuánto puedes gastar por día para que te dure.', to: '/mas/coach' },
      { icon: 'fix', title: 'Novedades con iconos y fechas corregidas', body: 'Cambiamos los emojis de estas novedades por iconos y arreglamos las fechas.' },
    ],
  },
  {
    id: '2026-10-29-sensaciones',
    date: '2026-10-27',
    title: 'Más vida, más herramientas',
    intro: 'Myfinance ahora se siente más viva y trae herramientas nuevas para entender y mejorar tu plata.',
    items: [
      { icon: 'film', title: 'Tu semana en 5 datos', body: 'Un resumen deslizable de tu semana: cuánto gastaste, en qué, tu día más caro y tu racha. Con botón para compartir.', to: '/resumen' },
      { icon: 'target', title: 'Adivina tu gasto', body: 'Un mini juego semanal: adivina cuánto gastaste en tu categoría principal y mira qué tan bien conoces tu plata. Gana XP.', to: '/mas/juego' },
      { icon: 'calculator', title: 'Simulador de metas', body: 'Pon cuánto necesitas y cuánto aportas por semana: te decimos en cuánto tiempo llegas y qué pasa si aportas un poco más.', to: '/mas/simulador' },
      { icon: 'repeat', title: 'Suscripciones olvidadas', body: 'En el Coach detectamos los gastos que se repiten cada mes (streaming, gimnasio…) y cuánto te cuestan al año.', to: '/mas/coach' },
      { icon: 'users', title: 'Compárate con el grupo', body: 'En el Coach ves cómo va tu ahorro frente al promedio del grupo. Son cifras anónimas, nunca de una persona.', to: '/mas/coach' },
      { icon: 'theme', title: 'Modo claro y automático', body: 'Elige oscuro, claro o que siga el de tu celular en Ajustes → Apariencia.', to: '/mas/ajustes' },
      { icon: 'vibrate', title: 'Vibración y sonidos', body: 'Vibra suave al guardar y al ganar insignias. Los sonidos son opcionales y vienen apagados.', to: '/mas/ajustes' },
      { icon: 'paw', title: 'Rufo reacciona', body: 'Tu mascota te habla según cómo vas: te celebra, te avisa si tu racha corre peligro y te anima.' },
      { icon: 'hourglass', title: 'Pantallas de carga con personajes', body: 'Mientras carga algo, Rufo, Cerdito Meta y Don Prestón te dejan un consejo para aprender sin querer.' },
      { icon: 'bell', title: 'Racha en el ícono', body: 'Si instalaste la app, el ícono muestra un punto cuando tu racha corre peligro. Mantén presionado el ícono (Android) para atajos rápidos.' },
    ],
  },
  {
    id: '2026-10-28-v2',
    date: '2026-10-27',
    title: 'Myfinance 2.0: la app que te enseña a manejar tu plata',
    intro: 'Pasamos de una app para anotar gastos a un ecosistema para mejorar tus hábitos con tu parche.',
    items: [
      { icon: 'sparkles', title: 'Coach', body: 'Consejos con tus propios números: cuánto te queda, en qué se te va la plata y qué puedes recortar.', to: '/mas/coach' },
      { icon: 'avatar', title: 'Tu avatar', body: 'Crea tu personaje según tu profesión. Se anima con la salud de tu plata y crece con tu nivel.', to: '/mas/avatar' },
      { icon: 'trophy', title: 'Logros', body: 'Sube de nivel, mantén tu racha, gana insignias, cumple retos de la semana y aprende con lecciones de 2 minutos.', to: '/mas/logros' },
      { icon: 'swords', title: 'Retos con amigos', body: 'Compite por días anotando, racha o % de ahorro. Solo se comparte un número, nunca tus montos.', to: '/mas/retos' },
      { icon: 'coins', title: 'La plata en movimiento', body: 'Al mover plata entre cuentas o anotar un ingreso o gasto, ves cómo viajan las monedas y cambian tus saldos.' },
      { icon: 'paste', title: 'Anotar sin escribir', body: 'Copia el mensaje de tu banco y toca Pegar: el movimiento sale listo para guardar.', to: '/mas/rapido' },
      { icon: 'star', title: 'Fundadores', body: 'Quienes entraron al piloto tienen Myfinance gratis de por vida y una insignia especial.' },
    ],
  },
]

const KEY = 'myfinance:changelog-seen'
const listeners = new Set<() => void>()

const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** La novedad más reciente que la persona ya vio (null si nunca). */
let seen = read()

export const latestRelease = () => RELEASES[0]

export function markChangelogSeen() {
  seen = RELEASES[0].id
  try {
    localStorage.setItem(KEY, seen)
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

/** Las novedades que la persona aún no ha visto, de la más nueva a la más vieja. */
export const unseenReleases = (): Release[] => {
  const i = RELEASES.findIndex((r) => r.id === seen)
  return i === -1 ? RELEASES : RELEASES.slice(0, i)
}

export const hasSeenAny = () => seen !== null

export const useSeenChangelog = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => seen,
  )
