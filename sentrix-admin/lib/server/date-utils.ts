/**
 * Utilidades de fechas para consultas Prisma en zona horaria Bolivia (UTC-4).
 *
 * Bolivia no tiene cambio de horario de verano → siempre UTC-4.
 *
 * Problema: PostgreSQL/Prisma almacena TIMESTAMP en UTC. Si el usuario selecciona
 * "2026-08-04", las ventas guardadas entre 20:00 y 23:59 del 03/08 (UTC)
 * equivalen a 00:00-03:59 del 04/08 hora local. Sin compensar la zona, esas
 * ventas quedan excluidas del filtro del día correcto.
 *
 * Solución: convertir "YYYY-MM-DD" a UTC teniendo en cuenta el offset local:
 *   - Inicio del día Bolivia ("2026-08-04") → 2026-08-04T04:00:00Z
 *   - Fin del día Bolivia   ("2026-08-04") → 2026-08-05T03:59:59.999Z
 */

const BOLIVIA_OFFSET_MS = 4 * 60 * 60 * 1000 // UTC-4 en milisegundos

/**
 * Convierte "YYYY-MM-DD" al inicio del día en hora Bolivia expresado en UTC.
 * Ejemplo: "2026-08-04" → new Date("2026-08-04T04:00:00.000Z")
 */
export function startOfDayBolivia(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  // Medianoche UTC del día, luego sumar el offset Bolivia para llegar a medianoche local
  return new Date(Date.UTC(y, m - 1, d) + BOLIVIA_OFFSET_MS)
}

/**
 * Convierte "YYYY-MM-DD" al fin del día en hora Bolivia expresado en UTC.
 * Ejemplo: "2026-08-04" → new Date("2026-08-05T03:59:59.999Z")
 */
export function endOfDayBolivia(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  // Medianoche UTC del día siguiente, más el offset Bolivia, menos 1ms
  return new Date(Date.UTC(y, m - 1, d + 1) + BOLIVIA_OFFSET_MS - 1)
}

/**
 * Genera un objeto { gte, lte } para usar directamente en filtros de Prisma,
 * ajustado a la zona horaria de Bolivia (UTC-4).
 *
 * @param startDateStr - Fecha de inicio en formato "YYYY-MM-DD"
 * @param endDateStr   - Fecha de fin en formato "YYYY-MM-DD"
 */
export function boliviaDateRange(
  startDateStr: string,
  endDateStr: string,
): { gte: Date; lte: Date } {
  return {
    gte: startOfDayBolivia(startDateStr),
    lte: endOfDayBolivia(endDateStr),
  }
}

/**
 * "today" en hora Bolivia: devuelve { gte, lte } para el día actual local.
 */
export function todayBoliviaRange(): { gte: Date; lte: Date } {
  // Obtener la fecha actual en Bolivia usando Intl
  const now = new Date()
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' }).format(now)
  // sv-SE produce "YYYY-MM-DD"
  return boliviaDateRange(parts, parts)
}

function getBoliviaDateParts(date: Date = new Date()): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' }).format(date)
  const [y, m, d] = parts.split('-').map(Number)
  return { y, m, d }
}

function formatYMD(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/**
 * Semana actual calendario (lunes a domingo) en hora Bolivia.
 */
export function weekBoliviaRange(): { gte: Date; lte: Date } {
  const now = new Date()
  const boliviaNow = new Date(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now) + 'T12:00:00',
  )
  // Obtener día de semana (0=domingo, 1=lunes...)
  const day = boliviaNow.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(boliviaNow)
  monday.setDate(boliviaNow.getDate() + diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const { y: y1, m: m1, d: d1 } = getBoliviaDateParts(monday)
  const { y: y2, m: m2, d: d2 } = getBoliviaDateParts(sunday)
  return boliviaDateRange(formatYMD(y1, m1, d1), formatYMD(y2, m2, d2))
}

/**
 * Mes actual calendario (1 al último día) en hora Bolivia.
 */
export function monthBoliviaRange(): { gte: Date; lte: Date } {
  const { y, m } = getBoliviaDateParts()
  const lastDay = new Date(y, m, 0).getDate()
  return boliviaDateRange(formatYMD(y, m, 1), formatYMD(y, m, lastDay))
}

/**
 * Mes calendario anterior completo en hora Bolivia.
 */
export function previousMonthBoliviaRange(): { gte: Date; lte: Date } {
  const { y, m } = getBoliviaDateParts()
  const previousYear = m === 1 ? y - 1 : y
  const previousMonth = m === 1 ? 12 : m - 1
  const lastDay = new Date(previousYear, previousMonth, 0).getDate()

  return boliviaDateRange(
    formatYMD(previousYear, previousMonth, 1),
    formatYMD(previousYear, previousMonth, lastDay),
  )
}

/**
 * Año actual calendario (1 ene al 31 dic) en hora Bolivia.
 */
export function yearBoliviaRange(): { gte: Date; lte: Date } {
  const { y } = getBoliviaDateParts()
  return boliviaDateRange(formatYMD(y, 1, 1), formatYMD(y, 12, 31))
}
