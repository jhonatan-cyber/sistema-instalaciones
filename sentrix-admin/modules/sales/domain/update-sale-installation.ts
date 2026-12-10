import { SalesDomainError } from "./errors"

const ALLOWED_INSTALLATION_STATUSES = [
  "pendiente",
  "finalizada",
  "sin_instalacion",
] as const

export type SaleInstallationStatus = (typeof ALLOWED_INSTALLATION_STATUSES)[number]

export function assertValidSaleInstallationStatus(status?: string | null) {
  if (
    !status ||
    !ALLOWED_INSTALLATION_STATUSES.includes(status as SaleInstallationStatus)
  ) {
    throw new SalesDomainError("Estado de instalaci\u00f3n inv\u00e1lido")
  }
}

export function buildSaleInstallationStatusUpdate(
  status: SaleInstallationStatus,
  now: Date = new Date(),
) {
  return {
    installationStatus: status,
    installationCompletedAt: status === "finalizada" ? now : null,
  }
}

export function shouldCreateInstallationCommission(input: {
  nextStatus: SaleInstallationStatus
  installerId?: string | null
  installerCommission: number
  existingInstallationCommission: boolean
}) {
  return (
    input.nextStatus === "finalizada" &&
    Boolean(input.installerId) &&
    input.installerCommission > 0 &&
    !input.existingInstallationCommission
  )
}
