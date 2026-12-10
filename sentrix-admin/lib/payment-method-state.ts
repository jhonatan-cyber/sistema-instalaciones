import { getPaymentColor } from "@/lib/format-utils"






export const PAYMENT_HIDDEN_COLOR = "#d1d5db"


export const PAYMENT_HIDDEN_OPACITY = 0.6


export function hasHiddenMethods(hidden: Set<string>): boolean {
  return hidden.size > 0
}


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


export function getVisiblePaymentMethods<T extends { method: string }>(
  methods: T[],
  hidden: Set<string>,
): T[] {
  if (hidden.size === 0) return methods
  return methods.filter((item) => !hidden.has(item.method))
}


export function getPaymentBarColor(method: string, isHidden: boolean): string {
  return isHidden ? PAYMENT_HIDDEN_COLOR : getPaymentColor(method)
}


export function getPaymentBarOpacity(isHidden: boolean): number {
  return isHidden ? PAYMENT_HIDDEN_OPACITY : 1
}


export function getHiddenPaymentAmount<T extends { method: string; total?: number }>(
  methods: T[],
  hidden: Set<string>,
): number {
  return methods
    .filter((item) => hidden.has(item.method))
    .reduce((sum, item) => sum + (item.total || 0), 0)
}





export function getHiddenPaymentPercentage(
  methods: { method: string; total?: number }[],
  hidden: Set<string>,
  totalAmount: number,
): number {
  if (totalAmount <= 0) return 0
  return (getHiddenPaymentAmount(methods, hidden) / totalAmount) * 100
}
