# Estilo de Myfinance y Tití

Tití es la mascota (mono tití cabeciblanco, de Colombia). Componente: `app/src/components/Titi.tsx`.
Todo lo nuevo (personajes, íconos, escenas) sigue estas reglas para que se vea de la misma familia.

## Forma
- Plano y redondeado: sin degradados, sin sombras difusas, sin contorno negro grueso.
- Cuerpos hechos de círculos y elipses; esquinas siempre redondeadas.
- Una sombra suave en el piso (elipse al 12 % de opacidad) y nada más.
- Los gestos van en la cara y en los brazos; el resto del cuerpo no cambia.

## Paleta
| Uso | Color |
| --- | --- |
| Pelo de Tití | `#7A5B4A` |
| Cara y manos | `#EBCDAA` |
| Cresta blanca | `#F6F1E7` |
| Bufanda y detalles dorados | `#E3B341` |
| Mejillas | `#F28B7A` |
| Líneas de la cara | `#16201F` |
| Verde de la app | `#258374` (marca), `#5FD3A5` (ingreso) |

## Ánimos de Tití (y cuándo se usa cada uno)
| Ánimo | Cuándo |
| --- | --- |
| `neutral` | Inicio y mensajes de todos los días |
| `happy` | Anotas un movimiento o cumples algo |
| `worried` | Ciclo apretado, gasto grande, racha en peligro (sin regañar: acompaña) |
| `celebrate` | Ruta completa, meta lograda, hitos de racha |
| `thinking` | Cargando, el Coach analiza |
| `sleeping` | De noche, o si lleva días sin entrar |
| `surprised` | Errores, sin conexión, cosas nuevas |

## Movimiento
- En reposo: parpadea (cada ~4 s), mueve la cola y respira. Dormido suelta "z".
- Todo se apaga con `prefers-reduced-motion` (clases `.titi-*` en `index.css`).

## Tono
- Nunca regaña ni muestra números que desanimen. Si algo va mal, Tití acompaña y propone un paso pequeño.

## Elenco (por definir tras aprobar a Tití)
- Tití: guía principal (Inicio, ruta diaria, Coach, splash).
- Un guardián tranquilo (ahorro y metas), uno para Negocios y uno para deudas y presupuesto.
- Como máximo 4 o 5 personajes.
