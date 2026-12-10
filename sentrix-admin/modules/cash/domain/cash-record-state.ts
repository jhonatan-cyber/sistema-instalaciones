export type CashRecordLifecycleStatus = "open" | "closed"

export interface CashRecordStateReference {
  status?: string | null
  closedAt?: Date | string | null
}

export function resolveCashRecordLifecycleStatus(
  cashRecord: CashRecordStateReference,
): CashRecordLifecycleStatus {
  return cashRecord.closedAt || cashRecord.status === "closed" ? "closed" : "open"
}

export function isCashRecordOpen(cashRecord: CashRecordStateReference) {
  return resolveCashRecordLifecycleStatus(cashRecord) === "open"
}

export function isCashRecordClosed(cashRecord: CashRecordStateReference) {
  return resolveCashRecordLifecycleStatus(cashRecord) === "closed"
}
