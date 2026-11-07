/** Frases cortas para las pantallas de carga: se aprende sin querer. */
export const TIPS = [
  'Un tinto de $3.500 al día son más de $1,2 millones al año.',
  'Apártate el ahorro apenas te llegue la plata, no con lo que sobre.',
  'Empieza tu fondo de imprevistos con el gasto de una semana.',
  'Anotar un gasto toma 10 segundos. Olvidarlo cuesta mucho más.',
  '$100.000 al mes durante 5 años, al 10% E.A., se vuelven unos $7,6 millones.',
  'Antes de pedir un crédito, mira la tasa E.A. y no solo la cuota.',
  'Pagar solo el mínimo de la tarjeta es la forma más cara de deber.',
  'Si alguien te promete ganancias altas, seguras y rápidas, desconfía.',
  'Con ingresos variables, reparte por porcentajes cada vez que te entre plata.',
  'Tu historial crediticio mejora pagando a tiempo, incluso poco.',
  'Los gastos hormiga no se sienten, pero se acumulan.',
  'Una meta con nombre se cumple más que un "quiero ahorrar".',
  'Revisa tus suscripciones cada tanto: casi todos pagamos alguna que no usamos.',
  'Atacar primero la deuda de mayor tasa te ahorra más intereses.',
  'La constancia le gana al monto: ahorrar poquito siempre vale más que mucho una vez.',
]

export const tipAt = (i: number) => TIPS[((i % TIPS.length) + TIPS.length) % TIPS.length]
