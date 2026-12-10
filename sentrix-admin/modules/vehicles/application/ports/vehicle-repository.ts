import type { VehicleInput } from "../../domain/vehicle"

export interface VehicleResponse {
  id: string
  placa: string
  marca: string | null
  modelo: string | null
  anio: number | null
  color: string | null
  descripcion: string | null
  activo: boolean
  createdAt: string
  updatedAt?: string
  operators: Array<{
    id: string
    ci: string
    firstName: string
    lastName: string
    email: string
    phone: string | null
  }>
}

export interface CreateVehicleRepository {
  create(input: VehicleInput, operatorIds?: string[]): Promise<VehicleResponse>
}

export interface UpdateVehicleRepository {
  update(id: string, input: Partial<VehicleInput>, operatorIds?: string[]): Promise<VehicleResponse>
}

export interface DeleteVehicleRepository {
  delete(id: string): Promise<void>
}

export interface VehicleQueryRepository {
  list(): Promise<VehicleResponse[]>
  getById(id: string): Promise<VehicleResponse | null>
}

export interface VehicleReportItem {
  id: string
  productId: string
  productName: string
  productCode: string
  quantity?: number
  quantityAdded?: number
  stockBefore?: number
  stockAfter?: number
  suppliedBy?: string
  suppliedByName?: string
  suppliedAt?: string
  withdrawnBy?: string
  withdrawnByName?: string
  withdrawnAt?: string
  installationCode?: string | null
  vehicleId: string
  vehiclePlaca: string
  reason: string | null
}

export interface VehicleReportsResponse {
  withdrawals: VehicleReportItem[]
  supplies: VehicleReportItem[]
}

export interface ToggleVehicleStatusRepository {
  toggleStatus(id: string, active: boolean): Promise<VehicleResponse>
}

export interface UpdateVehicleOperatorsRepository {
  updateOperators(id: string, operatorIds: string[]): Promise<VehicleResponse>
}

export interface VehicleReportsRepository {
  getReports(id: string): Promise<VehicleReportsResponse>
}
