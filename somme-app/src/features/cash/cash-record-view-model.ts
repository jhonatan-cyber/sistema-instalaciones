import type { MobileCashRecord } from "../../types/mobile"

export function cashAmount(value: number | string | null | undefined) {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

export function getCashRecordIncome(record: MobileCashRecord) {
  return cashAmount(record.cashIncome) + cashAmount(record.qrIncome) + cashAmount(record.cardIncome) + cashAmount(record.transferIncome)
}

export function getCashRecordListBalances(record: MobileCashRecord) {
  const openingBalance = cashAmount(record.openingBalance ?? record.initialBalance)

  return {
    openingBalance,
    expectedBalance: openingBalance + getCashRecordIncome(record) - cashAmount(record.cashExpenses),
    closingBalance: cashAmount(record.closingBalance),
  }
}