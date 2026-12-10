export const DEFAULT_RESERVATION_MINUTES = 30

export function calculateAvailableStock(physicalStock: number, reservedByOthers: number) {
  return Math.max(0, physicalStock - reservedByOthers)
}

export function getReservationExpiry(now = new Date(), minutes = DEFAULT_RESERVATION_MINUTES) {
  return new Date(now.getTime() + minutes * 60_000)
}

export function canFulfillReservation(physicalStock: number, reservedByOthers: number, requested: number) {
  return requested > 0 && calculateAvailableStock(physicalStock, reservedByOthers) >= requested
}
