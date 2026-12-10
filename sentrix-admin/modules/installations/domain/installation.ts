export type InstallationStatus = "pendiente" | "en-progreso" | "completada" | "cancelada"

export type InstallationAccessContext = {
  userId: string
  isAdmin: boolean
}

export type ListInstallationsFilters = InstallationAccessContext & {
  status?: InstallationStatus
  installerId?: string
}

export type CreateInstallationInput = {
  serviceType?: string
  shift?: string | null
  saleId?: string
  vehicleId?: string | null
  installerCommission?: number
  installationCost?: number
  scheduledAt: string
  timeStart?: string | null
  timeEnd?: string | null
  clientName: string
  clientPhone?: string | null
  clientCi?: string | null
  clientAddress?: string | null
  clientId?: string | null
  installationDetails?: string | null
  detalles?: string | null
  notes?: string | null
  technicalDescription?: string | null
  technicalDiagnosis?: string | null
  workToDo?: string | null
  extraChargesApplicable?: boolean
  extraChargesNote?: string | null
  locationMeta?: {
    mapsUrl?: string | null
    latitude?: number | null
    longitude?: number | null
    placeLabel?: string | null
  } | null
  installerIds?: string[]
  kits?: Array<{
    kitId: string
    name?: string | null
    description?: string | null
    components?: string | null
    features?: string | null
    warranty?: string | null
    quantity?: number
    unitPrice?: number
  }>
  id?: string
}

export type UpdateInstallationInput = {
  status?: InstallationStatus
  completedAt?: string
  notes?: string
  saleId?: string
  usedProducts?: unknown[]
  warrantyPhotoUrl?: string
  workToDo?: string
  extraChargesApplicable?: boolean
  extraChargesNote?: string
}

export class InstallationDomainError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
    this.name = "InstallationDomainError"
  }
}

export function isInstallationDomainError(error: unknown): error is InstallationDomainError {
  return error instanceof InstallationDomainError
}

export type UsedProduct = {
  productId: string
  name: string
  quantity: number
  price: number
}

export type InstallationVehicleProduct = {
  id: string
  productId: string
  vehicleId: string
  stock: number
  product: {
    id: string
    name: string
    code: string
    price: number
  }
}

const ALLOWED_INSTALLATION_STATUSES: InstallationStatus[] = [
  "pendiente",
  "en-progreso",
  "completada",
  "cancelada",
]

export function assertValidCreateInstallationInput(
  input: unknown,
): asserts input is CreateInstallationInput {
  if (!input || typeof input !== "object") {
    throw new InstallationDomainError("INVALID_INPUT", "Datos invalidos")
  }

  const data = input as Record<string, unknown>

  if (!data.scheduledAt || typeof data.scheduledAt !== "string") {
    throw new InstallationDomainError("INVALID_SCHEDULED_AT", "scheduledAt es requerido")
  }

  if (!data.clientName || typeof data.clientName !== "string") {
    throw new InstallationDomainError("INVALID_CLIENT_NAME", "clientName es requerido")
  }

  const scheduledDate = new Date(data.scheduledAt)
  if (Number.isNaN(scheduledDate.getTime())) {
    throw new InstallationDomainError("INVALID_SCHEDULED_AT", "scheduledAt invalido")
  }
}

export function parseListInstallationStatus(status: string | null | undefined): InstallationStatus | undefined {
  if (!status || status === "all") return undefined
  const normalized = status.toLowerCase() as InstallationStatus
  if (!ALLOWED_INSTALLATION_STATUSES.includes(normalized)) {
    throw new InstallationDomainError("INVALID_STATUS", "Estado invalido")
  }
  return normalized
}

export function parseUpdateInstallationInput(input: unknown): UpdateInstallationInput {
  if (!input || typeof input !== "object") {
    throw new InstallationDomainError("INVALID_INPUT", "Datos invalidos")
  }

  const data = input as Record<string, unknown>
  const parsedUsedProducts = parseUsedProductsInput(data.usedProducts)
  const status = data.status

  if (status !== undefined && typeof status !== "string") {
    throw new InstallationDomainError("INVALID_STATUS", "Estado invalido")
  }

  if (
    status !== undefined &&
    !ALLOWED_INSTALLATION_STATUSES.includes(status as InstallationStatus)
  ) {
    throw new InstallationDomainError("INVALID_STATUS", "Estado invalido")
  }

  return {
    status: status as InstallationStatus | undefined,
    completedAt: typeof data.completedAt === "string" ? data.completedAt : undefined,
    notes: typeof data.notes === "string" ? data.notes : undefined,
    saleId: typeof data.saleId === "string" ? data.saleId : undefined,
    usedProducts: parsedUsedProducts,
    warrantyPhotoUrl:
      typeof data.warrantyPhotoUrl === "string" ? data.warrantyPhotoUrl : undefined,
    workToDo:
      data.workToDo !== undefined && data.workToDo !== null
        ? String(data.workToDo)
        : undefined,
    extraChargesApplicable:
      typeof data.extraChargesApplicable === "boolean"
        ? data.extraChargesApplicable
        : undefined,
    extraChargesNote:
      data.extraChargesNote !== undefined && data.extraChargesNote !== null
        ? String(data.extraChargesNote)
        : undefined,
  }
}

export function parseUsedProductsInput(input: unknown): unknown[] | undefined {
  if (input === undefined || input === null) return undefined

  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  return Array.isArray(input) ? input : []
}

export function parseInstallationDetails(detalles: string | null): {
  usedProducts: UsedProduct[]
  warrantyPhotoUrl: string | null
  locationMeta: {
    mapsUrl?: string | null
    latitude?: number | null
    longitude?: number | null
    placeLabel?: string | null
  } | null
} {
  if (!detalles) return { usedProducts: [], warrantyPhotoUrl: null, locationMeta: null }

  try {
    const parsed = JSON.parse(detalles)

    if (parsed.usedProducts && Array.isArray(parsed.usedProducts)) {
      return {
        usedProducts: parsed.usedProducts,
        warrantyPhotoUrl: parsed.warrantyPhotoUrl || null,
        locationMeta: parsed.location || null,
      }
    }

    if (Array.isArray(parsed)) {
      return { usedProducts: parsed, warrantyPhotoUrl: null, locationMeta: null }
    }

    if (parsed.usedProducts && parsed.usedProducts.usedProducts && Array.isArray(parsed.usedProducts.usedProducts)) {
      return {
        usedProducts: parsed.usedProducts.usedProducts,
        warrantyPhotoUrl: parsed.usedProducts.warrantyPhotoUrl || null,
        locationMeta: parsed.location || null,
      }
    }

    return { usedProducts: [], warrantyPhotoUrl: null, locationMeta: parsed.location || null }
  } catch {
    return { usedProducts: [], warrantyPhotoUrl: null, locationMeta: null }
  }
}
