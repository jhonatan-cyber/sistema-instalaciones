export function formatDate(value: string) {
  const date = new Date(`${getDateKey(value)}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("es-BO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)
}

export function formatCurrency(value: number | string | null | undefined) {
  const amount = Number(value)
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function getStatusLabel(status: "activa" | "vencida" | "vendida") {
  if (status === "activa") return "Activa"
  if (status === "vencida") return "Vencida"
  return "Vendida"
}

export function getDateKey(value: string) {
  return value.slice(0, 10)
}

export function todayInBolivia() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/La_Paz",
  }).format(new Date())
}
