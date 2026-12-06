import type { MobileExpense } from "../../types/mobile"

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Servicios",
  "Alquiler",
  "Salarios",
  "Suministros",
  "Mantenimiento",
  "Transporte",
  "Marketing",
  "Tecnología",
  "Otros",
] as const

const BOLIVIA_TIME_ZONE = "America/La_Paz"

function getBoliviaDateKey(value: string | Date): string | null {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat("sv-SE", {
    day: "2-digit",
    month: "2-digit",
    timeZone: BOLIVIA_TIME_ZONE,
    year: "numeric",
  }).format(date)
}

export function getExpenseDateFields(value?: string, now: Date = new Date()): { date: string; time: string } {
  const date = value ? new Date(value) : now
  if (Number.isNaN(date.getTime())) {
    return getExpenseDateFields(undefined, now)
  }

  return {
    date: getBoliviaDateKey(date) ?? "",
    time: new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      minute: "2-digit",
      timeZone: BOLIVIA_TIME_ZONE,
    }).format(date),
  }
}

export function buildExpenseDateTime(date: string, time: string): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time.trim())
  if (!dateMatch || !timeMatch) return null

  const [, yearText, monthText, dayText] = dateMatch
  const [, hourText, minuteText] = timeMatch
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const calendarDate = new Date(Date.UTC(year, month - 1, day))

  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    return null
  }

  return `${date.trim()}T${time.trim()}:00`
}

export function parseExpenseAmount(value: string): number | null {
  const amount = Number(value.trim().replace(",", "."))
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

export function getExpenseCategoryOptions(categories: string[], selectedCategory?: string): string[] {
  const options: string[] = [...DEFAULT_EXPENSE_CATEGORIES]
  const knownCategories = new Set(options.map((category) => category.toLocaleLowerCase()))

  for (const category of [...categories, selectedCategory ?? ""].map((value) => value.trim()).filter(Boolean)) {
    const key = category.toLocaleLowerCase()
    if (knownCategories.has(key)) continue
    knownCategories.add(key)
    options.push(category)
  }

  return options
}

export function calculateExpenseStats(expenses: MobileExpense[]) {
  const totals = expenses.reduce(
    (stats, expense) => {
      const amount = Number(expense.amount)

      return {
        count: stats.count + 1,
        totalAmount: stats.totalAmount + (Number.isFinite(amount) ? amount : 0),
      }
    },
    { count: 0, totalAmount: 0 },
  )

  return totals
}

export function matchesExpenseDateRange(
  expenseDate: string,
  startDate: string | null,
  endDate: string | null,
): boolean {
  if (!startDate && !endDate) return true

  const expenseDateKey = getBoliviaDateKey(expenseDate)
  if (!expenseDateKey) return false

  return (!startDate || expenseDateKey >= startDate) && (!endDate || expenseDateKey <= endDate)
}

export function formatExpenseDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Fecha no disponible"

  return new Intl.DateTimeFormat("es-BO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: BOLIVIA_TIME_ZONE,
  }).format(date)
}