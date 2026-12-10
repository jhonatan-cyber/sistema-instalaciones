import { getPaymentColor } from "@/lib/format-utils"

// Estado visible/oculto de los métodos de pago en los gráficos (dashboard y
// reporte de ventas). Fuente de verdad única para el toggle de la leyenda,
// el filtrado del dataset y el color de las barras.

/** Color de un método oculto (atenuado) en los gráficos. */
export const PAYMENT_HIDDEN_COLOR = "#d1d5db"

/** Opacidad de la barra/segmento de un método oculto. */
export const PAYMENT_HIDDEN_OPACITY = 0.6

/** true si hay al menos un método oculto. */
export function hasHiddenMethods(hidden: Set<string>): boolean {
  return hidden.size > 0
}

/** Toggle de un método en un Set de ocultos (inmutable, para setState). */
export function toggleHiddenMethod(
  hidden: Set<string>,
  method: string,
): Set<string> {
  const next = new Set(hidden)
  if (next.has(method)) {
    next.delete(method)
  } else {
    next.add(method)
  }
  return next
}

/** Filtra los métodos visibles, excluyendo los ocultos (sin copiar si no hay). */
export function getVisiblePaymentMethods<T extends { method: string }>(
  methods: T[],
  hidden: Set<string>,
): T[] {
  if (hidden.size === 0) return methods
  return methods.filter((item) => !hidden.has(item.method))
}

/** Color de la barra de un método: atenuado si está oculto, su color si no. */
export function getPaymentBarColor(method: string, isHidden: boolean): string {
  return isHidden ? PAYMENT_HIDDEN_COLOR : getPaymentColor(method)
}

/** Opacidad de la barra según el estado (atenuado cuando está oculto). */
export function getPaymentBarOpacity(isHidden: boolean): number {
  return isHidden ? PAYMENT_HIDDEN_OPACITY : 1
}

/** Suma de los montos de los métodos ocultos. */
export function getHiddenPaymentAmount<T extends { method: string; total?: number }>(
  methods: T[],
  hidden: Set<string>,
): number {
  return methods
    .filter((item) => hidden.has(item.method))
    .reduce((sum, item) => sum + (item.total || 0), 0)
}

/**
 * Porcentaje del total que representan los métodos ocultos (0 si no hay
 * total o si no hay ocultos).
 */
export function getHiddenPaymentPercentage(
  methods: { method: string; total?: number }[],
  hidden: Set<string>,
  totalAmount: number,
): number {
  if (totalAmount <= 0) return 0
  return (getHiddenPaymentAmount(methods, hidden) / totalAmount) * 100
}
