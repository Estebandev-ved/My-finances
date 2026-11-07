import { ArrowDown, ArrowUp, Briefcase, Bus, Coffee, GraduationCap, Gamepad2, Gift, HandCoins, HeartPulse, Home, ShoppingBag, Shirt, TrendingUp, Utensils, Zap, type LucideIcon } from 'lucide-react'

/** Palabras que aparecen en el nombre de una categoría → su ícono. La primera que coincida gana. */
const RULES: [RegExp, LucideIcon][] = [
  [/comida|almuerzo|mercado|restaurante|domicilio/, Utensils],
  [/cafe|snack|antojo/, Coffee],
  [/transporte|bus|taxi|uber|gasolina|moto/, Bus],
  [/\bu\b|universidad|estudio|colegio|curso|libro/, GraduationCap],
  [/ocio|diversion|salida|juego|cine|fiesta/, Gamepad2],
  [/salud|medic|farmacia|doctor/, HeartPulse],
  [/servicio|luz|agua|internet|celular|plan/, Zap],
  [/arriendo|casa|hogar|vivienda/, Home],
  [/ropa|zapato|belleza/, Shirt],
  [/compra|tienda|regalo/, ShoppingBag],
  [/mesada/, HandCoins],
  [/sueldo|salario|nomina|pago|freelance|honorario/, Briefcase],
  [/rendimiento|inversion|interes|ahorro/, TrendingUp],
  [/premio|bono|regalo/, Gift],
]

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Ícono de una categoría; si no se reconoce, una flecha según entre o salga plata. */
export function categoryIcon(category: string, out: boolean): LucideIcon {
  const name = plain(category)
  for (const [re, icon] of RULES) if (re.test(name)) return icon
  return out ? ArrowDown : ArrowUp
}
