export type SaleWizardValidationInput = {
  branchId: string
  clientName: string
  selectedProductCount: number
  total: number
}

export function getSaleWizardStepError(step: number, input: SaleWizardValidationInput): string | null {
  if (!input.branchId.trim() || input.branchId === "none") {
    return "Selecciona una sucursal válida para la venta."
  }
  if (!input.clientName.trim()) return "Ingresa el nombre del cliente."
  if (step === 0) return null

  if (input.selectedProductCount < 1) return "Agrega al menos un producto a la venta."
  if (!Number.isFinite(input.total) || input.total <= 0) {
    return "Cada producto debe tener un precio válido para registrar la venta."
  }

  return null
}