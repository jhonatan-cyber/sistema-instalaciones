import type {
  ProductVehicleInput,
  ProductVehicleUpdateInput,
} from "../../domain/product-vehicle"

export interface ProductVehicleResponse {
  id: string
  vehicleId: string
  productId: string
  stock: number
  createdAt: string
  updatedAt?: string
  createdBy?: string
  updatedBy?: string
  product?: {
    id: string
    name: string
    code: string
    description?: string | null
    photo?: string | null
    unit?: string | null
    brand?: string | null
    stock: number
    category?: { id: string; name: string } | null
  }
  vehicle?: {
    id: string
    name: string
    plate?: string | null
  }
  creator?: { id: string; name: string } | null
  updater?: { id: string; name: string } | null
}

export interface ProductVehicleListResponse {
  data: ProductVehicleResponse[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ListProductVehicleRepository {
  list(params: {
    vehicleId?: string
    page?: number
    limit?: number
  }): Promise<ProductVehicleListResponse>
}

export interface GetProductVehicleRepository {
  getById(id: string): Promise<ProductVehicleResponse | null>
  getByVehicleAndProduct(
    vehicleId: string,
    productId: string,
  ): Promise<ProductVehicleResponse | null>
}

export interface CreateProductVehicleRepository {
  create(input: ProductVehicleInput): Promise<ProductVehicleResponse>
}

export interface UpdateProductVehicleRepository {
  update(
    id: string,
    input: ProductVehicleUpdateInput,
  ): Promise<ProductVehicleResponse>
}

export interface DeleteProductVehicleRepository {
  delete(id: string): Promise<{ ok: boolean }>
}

export interface WithdrawProductVehicleRepository {
  withdraw(input: {
    vehicleId: string
    productId: string
    quantity: number
    reason?: string
    installationId?: string
    userId: string
  }): Promise<ProductVehicleResponse>
}
