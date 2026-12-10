




const PAYMENT_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  qr: "QR",
  credito: "Crédito",
  cheque: "Cheque",
  mixto: "Mixto",
}





export const PAYMENT_COLORS: Record<string, string> = {
  efectivo: "#10b981",
  qr: "#3b82f6",
  tarjeta: "#8b5cf6",
  transferencia: "#f59e0b",
  credito: "#ec4899",
  cheque: "#14b8a6",
  mixto: "#64748b",
}




export function getPaymentColor(method: string): string {
  return PAYMENT_COLORS[method.toLowerCase()] || "#94a3b8"
}

export function formatPaymentLabel(method: string): string {
  return PAYMENT_LABELS[method.toLowerCase()] || method
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-BO', {
    style: 'currency',
    currency: 'BOB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}






export function formatDate(date: string | Date): string {
  let d: Date;

  if (typeof date === 'string') {


    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (match) {


      d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
    } else {
      d = new Date(date)
    }
  } else {
    d = date
  }

  return new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/La_Paz',
  }).format(d)
}




export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/La_Paz',
  }).format(d)
}




export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/La_Paz',
  }).format(d)
}




export function formatNumber(num: number): string {
  return new Intl.NumberFormat('es-BO').format(num)
}




export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffDays > 7) {
    return formatDate(d)
  } else if (diffDays > 0) {
    return `hace ${diffDays} ${diffDays === 1 ? 'día' : 'días'}`
  } else if (diffHours > 0) {
    return `hace ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`
  } else if (diffMins > 0) {
    return `hace ${diffMins} ${diffMins === 1 ? 'minuto' : 'minutos'}`
  } else {
    return 'hace un momento'
  }
}




export function getStockColor(stock: number, minimumStock: number): string {
  const percentage = (stock / minimumStock) * 100

  if (percentage <= 50) return 'destructive'
  if (percentage <= 100) return 'warning'
  return 'success'
}





export function toLocalDateStr(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}







export function parseLocalDate(dateInput: string | Date): Date {
  if (dateInput instanceof Date) return dateInput
  const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  return new Date(dateInput)
}











export function localDateRangeFilter(
  startDateStr: string,
  endDateStr: string,
): { gte: Date; lte: Date } {
  const BOLIVIA_OFFSET_HOURS = 4

  const [sy, sm, sd] = startDateStr.split('-').map(Number)
  const gte = new Date(Date.UTC(sy, sm - 1, sd, BOLIVIA_OFFSET_HOURS, 0, 0, 0))

  const [ey, em, ed] = endDateStr.split('-').map(Number)

  const lte = new Date(Date.UTC(ey, em - 1, ed + 1, BOLIVIA_OFFSET_HOURS, 0, 0, 0) - 1)

  return { gte, lte }
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}







export function capitalize(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}







export function capitalizeWords(text: string | null | undefined): string {
  if (!text) return ""
  if (typeof text !== "string") return String(text)
  return text
    .split(' ')
    .map(word => capitalize(word))
    .join(' ')
}







export function capitalizeFirst(text: string | null | undefined): string {
  if (!text) return ""
  if (typeof text !== "string") return String(text)
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}
