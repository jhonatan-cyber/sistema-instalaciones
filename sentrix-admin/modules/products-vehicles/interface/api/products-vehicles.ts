import {
  ListProductVehiclesUseCase,
  GetProductVehicleUseCase,
  CreateProductVehicleUseCase,
  UpdateProductVehicleUseCase,
  DeleteProductVehicleUseCase,
  WithdrawProductVehicleUseCase,
} from "../../application/use-cases/product-vehicle-use-cases"
import {
  PrismaListProductVehicleRepository,
  PrismaGetProductVehicleRepository,
  PrismaCreateProductVehicleRepository,
  PrismaUpdateProductVehicleRepository,
  PrismaDeleteProductVehicleRepository,
  PrismaWithdrawProductVehicleRepository,
} from "../../infrastructure/prisma/prisma-product-vehicle-repository"

// Initialize repositories
const listRepository = new PrismaListProductVehicleRepository()
const getRepository = new PrismaGetProductVehicleRepository()
const createRepository = new PrismaCreateProductVehicleRepository()
const updateRepository = new PrismaUpdateProductVehicleRepository()
const deleteRepository = new PrismaDeleteProductVehicleRepository()
const withdrawRepository = new PrismaWithdrawProductVehicleRepository()

// Initialize use cases
const listProductVehiclesUseCase = new ListProductVehiclesUseCase(listRepository)
const getProductVehicleUseCase = new GetProductVehicleUseCase(getRepository)
const createProductVehicleUseCase = new CreateProductVehicleUseCase(
  createRepository,
)
const updateProductVehicleUseCase = new UpdateProductVehicleUseCase(
  updateRepository,
)
const deleteProductVehicleUseCase = new DeleteProductVehicleUseCase(
  deleteRepository,
)
const withdrawProductVehicleUseCase = new WithdrawProductVehicleUseCase(
  withdrawRepository,
)

export async function listProductVehiclesWithPrisma(params: {
  vehicleId?: string
  page?: number
  limit?: number
}) {
  return listProductVehiclesUseCase.execute(params)
}

export async function getProductVehicleWithPrisma(id: string) {
  return getProductVehicleUseCase.execute(id)
}

export async function createProductVehicleWithPrisma(input: unknown) {
  return createProductVehicleUseCase.execute(input)
}

export async function updateProductVehicleWithPrisma(
  id: string,
  input: unknown,
) {
  return updateProductVehicleUseCase.execute(id, input)
}

export async function deleteProductVehicleWithPrisma(id: string) {
  return deleteProductVehicleUseCase.execute(id)
}

export async function withdrawProductVehicleWithPrisma(input: {
  vehicleId: string
  productId: string
  quantity: number
  reason?: string
  installationId?: string
  userId: string
}) {
  return withdrawProductVehicleUseCase.execute(input)
}