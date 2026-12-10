














const BOLIVIA_OFFSET_MS = 4 * 60 * 60 * 1000





export function startOfDayBolivia(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)

  return new Date(Date.UTC(y, m - 1, d) + BOLIVIA_OFFSET_MS)
}





export function endOfDayBolivia(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)

  return new Date(Date.UTC(y, m - 1, d + 1) + BOLIVIA_OFFSET_MS - 1)
}








export function boliviaDateRange(
  startDateStr: string,
  endDateStr: string,
): { gte: Date; lte: Date } {
  return {
    gte: startOfDayBolivia(startDateStr),
    lte: endOfDayBolivia(endDateStr),
  }
}




export function todayBoliviaRange(): { gte: Date; lte: Date } {

  const now = new Date()
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' }).format(now)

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




export function weekBoliviaRange(): { gte: Date; lte: Date } {
  const now = new Date()
  const boliviaNow = new Date(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now) + 'T12:00:00',
  )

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




export function monthBoliviaRange(): { gte: Date; lte: Date } {
  const { y, m } = getBoliviaDateParts()
  const lastDay = new Date(y, m, 0).getDate()
  return boliviaDateRange(formatYMD(y, m, 1), formatYMD(y, m, lastDay))
}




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




export function yearBoliviaRange(): { gte: Date; lte: Date } {
  const { y } = getBoliviaDateParts()
  return boliviaDateRange(formatYMD(y, 1, 1), formatYMD(y, 12, 31))
}
