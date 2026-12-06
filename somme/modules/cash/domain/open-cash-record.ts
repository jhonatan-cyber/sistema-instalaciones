import { CashDomainError } from "./errors"

export interface OpenCashRecordReference {
  id: string
}

export function assertOpenCashRecordExists(
  cashRecord: OpenCashRecordReference | null | undefined,
  branchId?: string | null,
) {
  if (cashRecord) {
    return cashRecord
  }

  throw new CashDomainError(
    branchId && branchId !== "none"
      ? "No se puede realizar la venta. No hay una caja abierta para esta sucursal."
      : "No se puede realizar la venta. No hay ninguna caja abierta en el sistema.",
  )
}
