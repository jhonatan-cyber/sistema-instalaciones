export function getNextCashDateRangeSelection(
  startDate: string | null,
  endDate: string | null,
  selectedDate: string,
) {
  if (!startDate || endDate || selectedDate < startDate) {
    return { startDate: selectedDate, endDate: null }
  }

  return { startDate, endDate: selectedDate }
}