import type { MobileInstallationVehicleProduct } from "../../lib/mobile-modules-api"
import type { MobileModuleRecord } from "./module-view-model"
import {
  getClientName,
  getInstallationDateKey,
  getSource,
  getString,
  normalizeInstallationStatus,
  type InstallationDisplayStatus,
} from "./installations-view-model"

export function getMobileInstallationDateCounts(
  records: MobileModuleRecord[],
): Map<string, number> {
  const counts = new Map<string, number>()
  for (const record of records) {
    const source = getSource(record)
    const key = getInstallationDateKey(
      source.scheduledAt ?? source.installationScheduledAt ?? source.date,
    )
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}

export function getMobileInstallationsForDate(
  records: MobileModuleRecord[],
  selectedDateKey: string | null,
): MobileModuleRecord[] {
  if (!selectedDateKey) return records
  return records.filter((record) => {
    const source = getSource(record)
    return (
      getInstallationDateKey(
        source.scheduledAt ?? source.installationScheduledAt ?? source.date,
      ) === selectedDateKey
    )
  })
}

export function getMobileInstallationStatusStats(
  records: MobileModuleRecord[],
): Record<InstallationDisplayStatus, number> {
  return records.reduce<Record<InstallationDisplayStatus, number>>(
    (summary, record) => {
      const source = getSource(record)
      summary[
        normalizeInstallationStatus(
          getString(source.installationStatus ?? source.status),
        )
      ] += 1
      return summary
    },
    {
      pendiente: 0,
      programada: 0,
      "en-progreso": 0,
      completada: 0,
      cancelada: 0,
      sin_instalacion: 0,
    },
  )
}

export function getAvailableVehicleProducts(
  products: MobileInstallationVehicleProduct[],
): MobileInstallationVehicleProduct[] {
  return products.filter((product) => product.stock > 0)
}

export function buildMobileUsedProducts(
  products: MobileInstallationVehicleProduct[],
  quantities: Record<string, number>,
) {
  return products.flatMap((vehicleProduct) => {
    const quantity = quantities[vehicleProduct.productId] ?? 0
    return quantity > 0
      ? [
          {
            productId: vehicleProduct.productId,
            name: vehicleProduct.product.name,
            code: vehicleProduct.product.code,
            quantity,
            price: 0,
          },
        ]
      : []
  })
}

export function getMobileInstallationCompletionError(input: {
  record: MobileModuleRecord
  usedProductCount: number
  notes: string
  hasToken: boolean
}): string | null {
  const source = getSource(input.record)
  const isTechnicalVisit = source.serviceType === "technical_visit"

  if (!isTechnicalVisit && input.usedProductCount === 0) {
    return "Selecciona al menos un producto utilizado."
  }
  if (isTechnicalVisit && !input.notes.trim()) {
    return "Las notas son obligatorias para finalizar una visita técnica."
  }
  if (!input.hasToken) {
    return "Inicia sesión nuevamente para finalizar la instalación."
  }

  return null
}

export function getMobileInstallationClientName(record: MobileModuleRecord) {
  return getClientName(getSource(record))
}