import type {
  CreateInstallationInput,
  InstallationAccessContext,
  InstallationVehicleProduct,
  ListInstallationsFilters,
  UpdateInstallationInput,
} from "../../domain/installation"

export interface InstallationResponse {
  id: string
  saleId: string | null
  sale: {
    id: string
    date: string
    total: number
    paymentMethod: string
    status: string
    items: Array<unknown>
  } | null
  clientId: string | null
  client: unknown
  clientName: string
  clientPhone: string | null
  clientAddress: string | null
  installers: Array<unknown>
  vehicle: unknown
  vehicleId: string | null
  installerCommission: number
  installationCost: number
  serviceType: string | null
  shift: string | null
  status: string
  scheduledAt: string
  timeStart: string | null
  timeEnd: string | null
  assignedAt: string
  completedAt: string | null
  completedBy: unknown
  startedAt: string | null
  startedBy: unknown
  installationDetails: string | null
  detalles: string | null
  notes: string | null
  technicalDescription: string | null
  technicalDiagnosis: string | null
  workToDo: string | null
  extraChargesApplicable: boolean
  extraChargesNote: string | null
  kits: Array<unknown>
  usedProducts: Array<unknown>
  warrantyPhotoUrl: string | null
  locationMeta: {
    mapsUrl?: string | null
    latitude?: number | null
    longitude?: number | null
    placeLabel?: string | null
  } | null
  createdAt: string
  updatedAt: string
}

export interface ListInstallationsRepository {
  list(filters: ListInstallationsFilters): Promise<InstallationResponse[]>
}

export interface GetInstallationRepository {
  getById(id: string, filters: ListInstallationsFilters): Promise<InstallationResponse | null>
}

export interface UpdateInstallationRepository {
  update(id: string, input: UpdateInstallationInput, userId: string): Promise<InstallationResponse>
}

export interface DeleteInstallationRepository {
  delete(id: string): Promise<void>
}

export interface CreateInstallationRepository {
  create(input: CreateInstallationInput, userId: string): Promise<InstallationResponse>
  createWithExisting(
    id: string,
    input: Partial<CreateInstallationInput>,
    userId: string,
  ): Promise<InstallationResponse>
}

export interface InstallationVehicleProductsRepository {
  listVehicleProductsForInstallation(
    id: string,
    context: InstallationAccessContext,
  ): Promise<InstallationVehicleProduct[]>
}
