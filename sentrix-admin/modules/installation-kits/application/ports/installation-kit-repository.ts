import type {
  InstallationKitInput,
  InstallationKitListParams,
} from "../../domain/installation-kit"

export type { InstallationKitInput, InstallationKitListParams }

export interface InstallationKitResponse {
  id: string
  name: string
  description: string
  price: number
  components: unknown
  features: unknown
  warranty: string | null
  installationIncluded: boolean
  status: string
  createdAt: string
  updatedAt: string
}

export interface InstallationKitListResponse {
  kits: InstallationKitResponse[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export interface GetInstallationKitRepository {
  getById(id: string): Promise<InstallationKitResponse | null>
}

export interface ListInstallationKitRepository {
  list(params: InstallationKitListParams): Promise<InstallationKitListResponse>
}

export interface CreateInstallationKitRepository {
  create(input: InstallationKitInput): Promise<InstallationKitResponse>
}

export interface UpdateInstallationKitRepository {
  getById(id: string): Promise<InstallationKitResponse | null>
  update(id: string, input: InstallationKitInput): Promise<InstallationKitResponse>
}

export interface DeleteInstallationKitRepository {
  getById(id: string): Promise<InstallationKitResponse | null>
  delete(id: string): Promise<void>
}

export interface ToggleInstallationKitStatusRepository {
  toggleStatus(id: string): Promise<InstallationKitResponse>
}

export interface CountInstallationKitUsageRepository {
  countUsages(id: string): Promise<number>
}