export interface Lesson {
  id: string
  title: string
  minutes: number
  body: string[]
  quiz: { q: string; options: string[]; answer: number; why: string }
}

/** Micro-lecciones de 2 minutos. Son educación financiera general, no asesoría de inversión. */
export const LESSONS: Lesson[] = [
  {
    id: 'paga-primero',
    title: 'Págate primero a ti',
    minutes: 2,
    body: [
      'Casi todos ahorramos "lo que sobre"… y casi nunca sobra. Lo que funciona es al revés: apenas te llega la plata, apartas una parte y vives con el resto.',
      'Empieza con algo que no duela: 5% o 10% de lo que recibes. Súbelo de a poquito. Lo importante es el hábito, no el monto.',
      'En Myfinance puedes crear un bolsillo de ahorro y repartir ahí lo que te llega, el mismo día.',
    ],
    quiz: { q: '¿Cuándo es mejor apartar tu ahorro?', options: ['Al final del mes, con lo que sobre', 'Apenas recibes la plata', 'Cuando tenga una meta grande'], answer: 1, why: 'Si lo apartas primero, el ahorro no depende de la fuerza de voluntad a fin de mes.' },
  },
  {
    id: 'hormiga',
    title: 'Los gastos hormiga',
    minutes: 2,
    body: [
      'Un tinto, un snack, un domicilio "porque sí". Cada uno parece nada, pero sumados pueden ser una parte grande de tu mes.',
      'No se trata de dejar de disfrutar: se trata de que lo decidas tú y no el impulso. Anótalos todos una semana y mira el total, casi siempre sorprende.',
    ],
    quiz: { q: '¿Qué hace que un gasto sea "hormiga"?', options: ['Es ilegal', 'Es chiquito pero se repite mucho', 'Solo ocurre a fin de mes'], answer: 1, why: 'Lo pequeño y frecuente suma más de lo que se siente.' },
  },
  {
    id: 'imprevistos',
    title: 'Tu fondo de imprevistos',
    minutes: 2,
    body: [
      'Se daña el celular, te enfermas, se acaba un contrato. Sin colchón, la salida suele ser endeudarte, y caro.',
      'La meta ideal es tener guardado entre 3 y 6 meses de tus gastos básicos. Si eso suena lejos, empieza con el gasto de una semana y luego un mes.',
      'Guárdalo aparte de lo que gastas a diario, en una cuenta o bolsillo que no tengas a un toque.',
    ],
    quiz: { q: '¿Para qué sirve un fondo de imprevistos?', options: ['Para comprar cosas en promoción', 'Para cubrir emergencias sin endeudarte', 'Para invertir en lo que está de moda'], answer: 1, why: 'Evita que una emergencia te obligue a pedir plata prestada.' },
  },
  {
    id: 'ingreso-variable',
    title: 'Presupuesto con ingreso variable',
    minutes: 2,
    body: [
      'Si tu plata llega irregular (rebusque, propinas, ventas), un presupuesto fijo mensual se rompe rápido.',
      'Mejor úsalo por porcentajes: cada vez que te entre plata, repártela igual. Por ejemplo: la mitad para lo necesario, tres décimas para gustos y el resto para ahorrar o pagar deudas.',
      'Así, en semanas buenas ahorras más y en semanas flojas no te desordenas.',
    ],
    quiz: { q: 'Con ingreso irregular, ¿qué ayuda más?', options: ['Repartir en porcentajes cada vez que entra plata', 'Esperar a fin de mes para decidir', 'No presupuestar'], answer: 0, why: 'Los porcentajes se adaptan a lo que entre, sea mucho o poco.' },
  },
  {
    id: 'interes-compuesto',
    title: 'El interés compuesto',
    minutes: 2,
    body: [
      'El interés compuesto es ganar intereses sobre tus intereses. Con el tiempo, la bola de nieve crece sola.',
      'Ejemplo: si guardas $100.000 cada mes durante 5 años en algo que rinde 10% efectivo anual, habrás puesto $6 millones y tendrías unos $7,6 millones.',
      'Lo más poderoso no es el monto sino empezar temprano: cada año extra pesa más que el anterior.',
    ],
    quiz: { q: '¿Qué es lo que más ayuda al interés compuesto?', options: ['Empezar temprano y ser constante', 'Esperar a tener mucha plata', 'Sacar la plata cada mes'], answer: 0, why: 'El tiempo es el ingrediente que más multiplica el resultado.' },
  },
  {
    id: 'tasa-ea',
    title: 'Cuánto cuesta un crédito',
    minutes: 2,
    body: [
      'Antes de pedir plata prestada mira la tasa efectiva anual (E.A.), no solo la cuota. Una cuota baja con un plazo larguísimo puede salir carísima.',
      'Las tarjetas y los créditos digitales rápidos suelen ser de la plata más cara. Existe un tope legal (la tasa de usura), pero aun por debajo de ese tope el crédito puede pesar mucho.',
      'Pregunta siempre el costo total: intereses, seguros y comisiones.',
    ],
    quiz: { q: '¿Qué debes mirar antes de aceptar un crédito?', options: ['Solo el valor de la cuota', 'La tasa E.A. y el costo total', 'Que lo aprueben rápido'], answer: 1, why: 'La cuota sola no te dice cuánto vas a pagar en total.' },
  },
  {
    id: 'deudas',
    title: 'Cómo salir de deudas',
    minutes: 2,
    body: [
      'Haz una lista con cada deuda, su tasa y su cuota. Paga el mínimo en todas y todo lo extra a la que cobre la tasa más alta (método avalancha).',
      'Si necesitas motivación, también sirve empezar por la más pequeña para ver resultados rápido (bola de nieve).',
      'Pagar solo el mínimo de una tarjeta es la forma más cara de deber.',
    ],
    quiz: { q: 'En el método avalancha, ¿a cuál deuda le pagas extra?', options: ['A la más pequeña', 'A la de mayor tasa de interés', 'A la más antigua'], answer: 1, why: 'Atacar la tasa más alta te ahorra más intereses.' },
  },
  {
    id: 'historial',
    title: 'Tu historial crediticio',
    minutes: 2,
    body: [
      'Las centrales de riesgo guardan cómo pagas tus deudas. Pagar a tiempo te abre puertas a mejores tasas; la mora las cierra.',
      'No necesitas deber mucho para tener buen historial: un producto pequeño pagado a tiempo es suficiente para empezar.',
      'Puedes consultar tu reporte y corregir errores si los hay.',
    ],
    quiz: { q: '¿Qué mejora tu historial crediticio?', options: ['Pagar a tiempo', 'Cambiar de banco seguido', 'Pagar solo el mínimo tarde'], answer: 0, why: 'El pago puntual es lo que más pesa en tu reporte.' },
  },
  {
    id: 'plata-rapida',
    title: 'Ojo con la plata rápida',
    minutes: 2,
    body: [
      'Si alguien en redes te promete ganancias altas, seguras y rápidas, desconfía: no existe rentabilidad alta sin riesgo.',
      'Antes de entregar plata, revisa que la entidad esté vigilada por la Superintendencia Financiera, y desconfía de quien te presiona para decidir ya.',
      'Los préstamos "gota a gota" y las pirámides son de los peores negocios: te cobran carísimo o terminas perdiendo lo invertido.',
    ],
    quiz: { q: 'Te ofrecen "duplicar tu plata en un mes sin riesgo". ¿Qué haces?', options: ['Invierto todo, es una oportunidad', 'Desconfío y verifico la entidad', 'Se lo recomiendo a mis amigos'], answer: 1, why: 'Rentabilidad alta y segura a la vez es la señal clásica de estafa.' },
  },
  {
    id: 'presupuesto-simple',
    title: 'Un presupuesto que sí se usa',
    minutes: 2,
    body: [
      'Un presupuesto no es una cárcel: es un plan de a dónde quieres que vaya tu plata antes de que se vaya sola.',
      'Una guía fácil es la regla 50/30/20: la mitad para lo necesario (arriendo, comida, transporte), 30% para gustos y 20% para ahorrar o pagar deudas. Si no te cuadra, ajústala a tu realidad.',
      'Lo clave es revisar: un presupuesto que no miras no sirve. Con los bolsillos de Myfinance ves cuánto te queda en cada cosa.',
    ],
    quiz: { q: 'En la regla 50/30/20, ¿qué va en el 20%?', options: ['Los gustos', 'El ahorro y el pago de deudas', 'El arriendo'], answer: 1, why: 'El 20% es para tu futuro: ahorrar y bajar deudas.' },
  },
  {
    id: 'fondo-emergencia',
    title: 'El colchón para imprevistos',
    minutes: 2,
    body: [
      'Un fondo de emergencia es plata apartada para lo que no se planea: una urgencia médica, un daño del celular, quedarte sin ingresos unas semanas.',
      'Una meta común es juntar de 3 a 6 meses de tus gastos básicos. Si hoy eso suena lejano, empieza con el valor de una semana y sube de a poco.',
      'Guárdalo aparte de tu plata del día a día, en una cuenta donde puedas sacarlo rápido pero que no tengas a la mano para gastarlo.',
    ],
    quiz: { q: '¿Para qué sirve el fondo de emergencia?', options: ['Para las vacaciones', 'Para imprevistos sin endeudarte', 'Para invertir en lo que está de moda'], answer: 1, why: 'Evita que un imprevisto te lleve a pedir plata prestada cara.' },
  },
  {
    id: 'necesidad-deseo',
    title: 'Necesidad o deseo',
    minutes: 2,
    body: [
      'Antes de una compra, hazte una pregunta: ¿es algo que necesito o algo que quiero? Los deseos no son malos, pero conviene darles un lugar en el presupuesto.',
      'Un truco: espera 24 horas antes de comprar algo que no planeabas. Muchas veces las ganas se pasan y te ahorras la plata.',
    ],
    quiz: { q: '¿Qué ayuda a frenar una compra impulsiva?', options: ['Comprar rápido antes de que se acabe', 'Esperar 24 horas y volver a pensarlo', 'Pagar con tarjeta para no sentirlo'], answer: 1, why: 'El tiempo baja el impulso y deja decidir con calma.' },
  },
  {
    id: 'tarjeta-credito',
    title: 'La tarjeta de crédito, con cuidado',
    minutes: 2,
    body: [
      'Una tarjeta de crédito no es plata tuya: es plata prestada por el banco. Si pagas el total antes de la fecha límite, normalmente no pagas intereses.',
      'Si pagas solo el mínimo, el resto sigue generando intereses y la deuda crece. Es la forma más cara de usarla.',
      'Una buena regla: usa la tarjeta solo para lo que ya tendrías con qué pagar, y paga siempre el total.',
    ],
    quiz: { q: 'Si pagas solo el mínimo de tu tarjeta, ¿qué pasa?', options: ['Se acaba la deuda', 'El resto genera intereses y la deuda puede crecer', 'El banco te lo perdona'], answer: 1, why: 'Lo que no pagas sigue cobrando intereses cada mes.' },
  },
  {
    id: 'cdt-ahorro',
    title: 'Dónde guardar lo ahorrado',
    minutes: 2,
    body: [
      'Guardar la plata debajo del colchón hace que la inflación la vaya comiendo. Hay opciones vigiladas que pagan algo por tenerla ahí.',
      'Las cuentas de ahorro y los CDT son comunes: en el CDT dejas la plata un plazo fijo y a cambio pagan más. Pregunta siempre la tasa efectiva anual (E.A.) y si puedes retirar antes.',
      'Compara entre entidades vigiladas por la Superintendencia Financiera. Esto es educación general, no una recomendación de dónde poner tu plata.',
    ],
    quiz: { q: '¿Qué es un CDT?', options: ['Un préstamo del banco', 'Plata que dejas un plazo fijo a cambio de una tasa', 'Una tarjeta de débito'], answer: 1, why: 'Dejas la plata por un tiempo definido y a cambio recibes un rendimiento.' },
  },
  {
    id: 'inflacion',
    title: 'La inflación y tu plata',
    minutes: 2,
    body: [
      'La inflación es que, con el tiempo, las cosas cuestan más. Con los mismos $100.000 hoy compras más que dentro de unos años.',
      'Por eso ahorrar sin ganar nada de rendimiento hace que tu plata valga menos poco a poco. Es una razón más para guardar en lugares que paguen algo.',
    ],
    quiz: { q: 'Si hay inflación, ¿qué pasa con $100.000 guardados sin rendimiento?', options: ['Compran lo mismo siempre', 'Compran cada vez menos', 'Compran más'], answer: 1, why: 'Los precios suben, así que la misma plata alcanza para menos.' },
  },
  {
    id: 'meta-smart',
    title: 'Metas que sí se cumplen',
    minutes: 2,
    body: [
      'Una meta clara se cumple más que un deseo vago. En vez de "quiero ahorrar", di "quiero juntar $600.000 para mi viaje en 6 meses".',
      'Divídela: $600.000 en 6 meses son $100.000 al mes, o unos $3.300 al día. Visto así, se siente posible.',
      'Ponle nombre y fecha en Metas de Myfinance, y celebra cuando llegues a la mitad.',
    ],
    quiz: { q: '¿Qué hace más probable cumplir una meta?', options: ['Que sea clara, con monto y fecha', 'Que sea muy grande', 'No ponerle fecha para no presionarte'], answer: 0, why: 'Con monto y fecha sabes cuánto apartar y cuándo.' },
  },
  {
    id: 'ingreso-extra',
    title: 'Un ingreso extra, paso a paso',
    minutes: 2,
    body: [
      'Más ingresos también ayudan a que la plata alcance. Empieza con lo que ya sabes hacer: clases, ventas pequeñas, diseño, domicilios, repostería.',
      'Prueba en pequeño antes de invertir mucho: vende a conocidos primero y mira si le gusta a la gente.',
      'Anota lo que entra y lo que gastas en ese negocio por separado, así sabes si de verdad te deja ganancia.',
    ],
    quiz: { q: '¿Qué conviene antes de invertir mucho en una idea de negocio?', options: ['Probarla en pequeño', 'Pedir un préstamo grande', 'No llevar cuentas'], answer: 0, why: 'Probar en pequeño reduce el riesgo de perder lo invertido.' },
  },
  {
    id: 'cuentas-claras',
    title: 'Plata prestada entre amigos',
    minutes: 2,
    body: [
      'Prestar o pedir prestado entre amigos o pareja es normal, pero puede dañar la relación si no hay claridad.',
      'Dilo claro: cuánto es, para cuándo se devuelve y cómo. Si lo anotas, ninguno depende de la memoria.',
      'Presta solo lo que podrías perder sin que te afecte. Y si prestas tu tarjeta, ese gasto es deuda tuya con el banco aunque lo haya hecho otra persona.',
    ],
    quiz: { q: 'Si prestas tu tarjeta de crédito, ¿quién debe al banco?', options: ['La persona que compró', 'Tú, que eres el titular', 'Nadie'], answer: 1, why: 'El titular responde ante el banco, por eso conviene anotarlo como préstamo.' },
  },
  {
    id: 'suscripciones',
    title: 'Las suscripciones silenciosas',
    minutes: 2,
    body: [
      'Streaming, apps, gimnasio, música… cada suscripción se cobra sola cada mes y es fácil olvidarla.',
      'Una vez al mes revisa tus cobros: si hace semanas que no usas algo, cancélalo. Siempre puedes volver.',
    ],
    quiz: { q: '¿Qué conviene hacer con las suscripciones?', options: ['Revisarlas cada mes y cancelar las que no usas', 'Dejarlas, total son pequeñas', 'Suscribirte a más para aprovechar'], answer: 0, why: 'Lo pequeño que se repite suma al año.' },
  },
  {
    id: 'cuotas-compras',
    title: 'Comprar en cuotas',
    minutes: 2,
    body: [
      'Pagar en cuotas hace que algo caro se sienta barato, pero casi siempre pagas más al final por los intereses.',
      'Antes de aceptar, pregunta el valor total que vas a pagar y compáralo con el precio de contado. Y cuenta tus cuotas actuales: si ya pesan mucho, otra puede apretarte.',
    ],
    quiz: { q: '¿Qué debes preguntar antes de comprar en cuotas?', options: ['Solo el valor de la cuota', 'El total que pagarás con intereses', 'Si hay descuento en el color'], answer: 1, why: 'El valor de la cuota esconde el costo total de la compra.' },
  },
  {
    id: 'seguridad-digital',
    title: 'Cuida tu plata de los estafadores',
    minutes: 2,
    body: [
      'Ningún banco te pide por mensaje o llamada tu clave, tu código por SMS ni tu token. Si alguien lo pide, es un fraude.',
      'Desconfía de enlaces en mensajes que dicen ser de tu banco y entra siempre a la app oficial. Activa los avisos de transacción para enterarte al instante si algo raro pasa.',
    ],
    quiz: { q: 'Te llega un mensaje del "banco" pidiendo tu código por SMS. ¿Qué haces?', options: ['Se lo envío para validar', 'No lo comparto y llamo al banco por su línea oficial', 'Hago clic en el enlace para revisar'], answer: 1, why: 'Los bancos nunca piden tus claves ni códigos por mensaje.' },
  },
  {
    id: 'impuestos-basico',
    title: 'Lo básico de la declaración de renta',
    minutes: 2,
    body: [
      'En Colombia solo declaran renta quienes superan ciertos topes de ingresos, patrimonio o consumos con tarjeta. Los topes cambian cada año: revísalos en la página de la DIAN.',
      'Aunque todavía no declares, guardar tus soportes (ingresos, extractos) te ahorra dolores de cabeza si algún día te toca.',
      'Esto es información general, no asesoría tributaria: si tienes dudas, consulta un contador.',
    ],
    quiz: { q: '¿Dónde confirmas si te toca declarar renta este año?', options: ['En un grupo de WhatsApp', 'En la página de la DIAN', 'No hace falta confirmar'], answer: 1, why: 'La DIAN publica los topes oficiales de cada año.' },
  },
  {
    id: 'ahorro-automatico',
    title: 'Que el ahorro se haga solo',
    minutes: 2,
    body: [
      'El ahorro que depende de acordarte casi nunca ocurre. Lo que funciona es automatizarlo: el mismo día que te llega la plata, aparta una parte.',
      'En Myfinance, al anotar un ingreso te propone cuánto mandar a tus metas. Aceptar esa sugerencia es el hábito más fácil de mantener.',
    ],
    quiz: { q: '¿Cuándo es más fácil ahorrar de forma constante?', options: ['Cuando me acuerde', 'El mismo día que recibo la plata', 'A fin de año'], answer: 1, why: 'Lo que ya apartaste no está disponible para gastarlo sin pensar.' },
  },
  {
    id: 'valor-del-tiempo',
    title: 'Empezar pronto pesa más que ahorrar mucho',
    minutes: 2,
    body: [
      'Con interés compuesto, el tiempo trabaja a tu favor: los intereses también generan intereses. Quien empieza joven con poco suele terminar con más que quien empieza tarde con mucho.',
      'No necesitas una gran cantidad para empezar: lo importante es empezar y no parar.',
    ],
    quiz: { q: '¿Qué pesa más en el interés compuesto?', options: ['Empezar pronto y mantenerlo', 'Esperar a tener mucha plata', 'Cambiar de plan cada mes'], answer: 0, why: 'El tiempo hace que los intereses se sumen una y otra vez.' },
  },
  {
    id: 'revisar-semana',
    title: 'Tu revisión de 5 minutos',
    minutes: 2,
    body: [
      'Una vez por semana, dedica 5 minutos a mirar tu plata: cuánto gastaste, en qué y cómo vas con tus metas.',
      'No es para regañarte: es para decidir con datos. Si un gasto te sorprendió, ahí está la pista de qué ajustar. Y celebra lo que sí hiciste bien.',
    ],
    quiz: { q: '¿Para qué sirve la revisión semanal?', options: ['Para regañarte', 'Para decidir con datos y ajustar', 'Para no volver a gastar'], answer: 1, why: 'Ver tus números sin culpa te ayuda a corregir a tiempo.' },
  },
  {
    id: 'sesgo-anclaje',
    title: 'El truco del precio "antes"',
    minutes: 2,
    body: [
      'Tu cerebro se agarra del primer número que ve y juzga todo lo demás contra ese número. Es el efecto anclaje: un precio tachado de $400.000 hace que $250.000 parezca una ganga, aunque el producto valga $150.000.',
      'Antes de comprar, pregúntate: ¿cuánto pagaría si no hubiera visto el precio de antes? Y compara con otra tienda o con lo que te cuesta en horas de tu tiempo.',
      'Sentirse tentado por un descuento es normal. Lo que ayuda es dejarlo enfriar un par de días en el Enfriador.',
    ],
    quiz: { q: 'Ves unas zapatillas de $400.000 tachado y ahora a $250.000. ¿Qué te conviene preguntarte?', options: ['¡Qué ahorro, las compro!', '¿Cuánto pagaría si no hubiera visto el precio de antes?', '¿Cuánto falta para que se acabe la oferta?'], answer: 1, why: 'Quitar el ancla te deja ver el valor real para ti.' },
  },
  {
    id: 'sesgo-fomo',
    title: 'FOMO: el miedo a quedarte por fuera',
    minutes: 2,
    body: [
      'FOMO es la ansiedad de perderte algo que todos parecen tener o hacer: la salida, el último celular, la inversión de moda. Las redes lo hacen ver peor de lo que es, porque solo muestran lo mejor de los demás.',
      'Una señal de FOMO: sientes afán y no puedes explicar por qué lo quieres. Pregúntate si lo querrías igual si nadie se enterara.',
      'Cuando algo es bueno hoy, casi siempre sigue siendo bueno en tres días. Si la urgencia es lo único que lo hace atractivo, mejor espera.',
    ],
    quiz: { q: 'Sientes mucho afán por comprar algo que "todos" tienen. ¿Qué haces?', options: ['Compro ya, antes de que se acabe', 'Lo dejo enfriar unos días y vuelvo a decidir', 'Lo compro a cuotas para no sentirlo'], answer: 1, why: 'El afán baja con el tiempo; si el deseo sigue, será una compra más sana.' },
  },
  {
    id: 'sesgo-presente',
    title: 'Tu "yo de hoy" contra tu "yo del futuro"',
    minutes: 2,
    body: [
      'El sesgo del presente hace que una recompensa pequeña ahora le gane a una mejor más adelante. Por eso cuesta tanto ahorrar: el placer de hoy se siente real, el del futuro se siente lejano.',
      'Un truco: ponle cara a tu yo del futuro. Una meta con nombre y fecha ("Viaje a Santa Marta, diciembre") pesa más que "ahorrar por si acaso".',
      'Otro: haz lo bueno fácil y lo impulsivo difícil. Aparta la plata el mismo día que llega y, si te dan ganas de algo, anótalo en el Enfriador antes de pagar.',
    ],
    quiz: { q: '¿Qué ayuda más contra el sesgo del presente?', options: ['Confiar en la fuerza de voluntad', 'Ponerle nombre y fecha a la meta y apartar primero', 'No pensar en el futuro'], answer: 1, why: 'Hacer concreto y automático lo del futuro le quita fuerza a la tentación de hoy.' },
  },
]
