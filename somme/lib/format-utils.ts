// Utilidades de formateo para el sistema ERP

/**
 * Formatea un número como moneda boliviana (BOB)
 */
const PAYMENT_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  qr: "QR",
  credito: "Crédito",
  cheque: "Cheque",
  mixto: "Mixto",
}

/**
 * Colores consistentes por método de pago (compartidos entre reporte de
 * ventas, dashboard y cualquier gráfico de métodos).
 */
export const PAYMENT_COLORS: Record<string, string> = {
  efectivo: "#10b981",
  qr: "#3b82f6",
  tarjeta: "#8b5cf6",
  transferencia: "#f59e0b",
  credito: "#ec4899",
  cheque: "#14b8a6",
  mixto: "#64748b",
}

/**
 * Color de un método de pago, con fallback gris neutro para desconocidos.
 */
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

/**
 * Formatea una fecha en formato corto (DD/MM/YYYY).
 * Extrae año/mes/día directamente del string YYYY-MM-DD para evitar que la
 * conversión UTC → local (UTC-4) retroceda el día mostrado.
 */
export function formatDate(date: string | Date): string {
  let d: Date;

  if (typeof date === 'string') {
    // Solo las fechas sin hora representan un día calendario. Los timestamps
    // ISO deben conservar su instante para que Intl aplique America/La_Paz.
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (match) {
      // El mediodía UTC conserva el mismo día en Bolivia y evita depender de
      // la zona horaria del servidor o del navegador.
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

/**
 * Formatea una fecha con hora (DD/MM/YYYY HH:MM)
 */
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

/**
 * Formatea solo la hora (HH:MM)
 */
export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/La_Paz',
  }).format(d)
}

/**
 * Formatea un número con separadores de miles
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('es-BO').format(num)
}

/**
 * Formatea una fecha relativa (hace X días, hace X horas)
 */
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

/**
 * Obtiene el color según el porcentaje de stock
 */
export function getStockColor(stock: number, minimumStock: number): string {
  const percentage = (stock / minimumStock) * 100
  
  if (percentage <= 50) return 'destructive'
  if (percentage <= 100) return 'warning'
  return 'success'
}

/**
 * Convierte una fecha a string YYYY-MM-DD usando la zona horaria local
 * (evita el problema de UTC que puede retroceder un día en zonas UTC-)
 */
export function toLocalDateStr(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/**
 * Convierte un string "YYYY-MM-DD" (o Date) a un objeto Date local sin desfase UTC.
 * Úsalo en formularios y tablas cuando necesites un objeto Date a partir de una
 * fecha de la base de datos, para evitar que la conversión UTC → UTC-4 retroceda
 * el día mostrado o el valor inicial del DatePicker.
 */
export function parseLocalDate(dateInput: string | Date): Date {
  if (dateInput instanceof Date) return dateInput
  const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  return new Date(dateInput)
}

/**
 * Genera los extremos UTC correctos para filtrar un rango de fechas en Bolivia (UTC-4).
 *
 * Dado que Prisma / PostgreSQL almacena las fechas en UTC, para incluir
 * correctamente todos los registros del día calendario boliviano:
 *   - start ("2026-08-04") → 2026-08-04T04:00:00.000Z  (medianoche Bolivia)
 *   - end   ("2026-08-04") → 2026-08-05T03:59:59.999Z  (fin del día Bolivia)
 *
 * La zona horaria de Bolivia es UTC-4 (sin cambio de horario de verano).
 */
export function localDateRangeFilter(
  startDateStr: string,
  endDateStr: string,
): { gte: Date; lte: Date } {
  const BOLIVIA_OFFSET_HOURS = 4 // UTC-4

  const [sy, sm, sd] = startDateStr.split('-').map(Number)
  const gte = new Date(Date.UTC(sy, sm - 1, sd, BOLIVIA_OFFSET_HOURS, 0, 0, 0))

  const [ey, em, ed] = endDateStr.split('-').map(Number)
  // Fin del día boliviano = medianoche del día siguiente en UTC - 1ms
  const lte = new Date(Date.UTC(ey, em - 1, ed + 1, BOLIVIA_OFFSET_HOURS, 0, 0, 0) - 1)

  return { gte, lte }
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

/**
 * Capitaliza la primera letra de una palabra o frase
 * @param text - Texto a capitalizar
 * @returns Texto con la primera letra en mayúscula
 * @example capitalize("hola mundo") => "Hola mundo"
 */
export function capitalize(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}

/**
 * Capitaliza la primera letra de cada palabra (formato título)
 * @param text - Texto a capitalizar
 * @returns Texto con la primera letra de cada palabra en mayúscula
 * @example capitalizeWords("hola mundo") => "Hola Mundo"
 */
export function capitalizeWords(text: string | null | undefined): string {
  if (!text) return ""
  if (typeof text !== "string") return String(text)
  return text
    .split(' ')
    .map(word => capitalize(word))
    .join(' ')
}

/**
 * Capitaliza solo la primera letra de una frase, dejando el resto en minúsculas
 * @param text - Texto a capitalizar
 * @returns Texto con solo la primera letra en mayúscula
 * @example capitalizeFirst("HOLA MUNDO") => "Hola mundo"
 */
export function capitalizeFirst(text: string | null | undefined): string {
  if (!text) return ""
  if (typeof text !== "string") return String(text)
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}
