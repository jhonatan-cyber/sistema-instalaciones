import { getCustomerPriceMultiplier } from "@/lib/server/product-pricing";
import { withProductPrices } from "@/lib/product-pricing";
// Products Interface
// Centralized exports for product API use cases.

import {
  PrismaProductQueryRepository,
  PrismaCreateProductRepository,
  PrismaUpdateProductRepository,
} from "../../infrastructure/prisma/prisma-product-repository";
import { ProductMetricsRepository } from "../../infrastructure/query/product-metrics-repository"
import {
  ListProductsUseCase,
  GetProductUseCase,
  CreateProductUseCase,
  UpdateProductUseCase,
  DeleteProductUseCase,
  GetProductHistoryUseCase,
  GetProductStatsUseCase,
  ListProductsForExportUseCase,
} from "../../application/use-cases/product-use-cases"

const queryRepository = new PrismaProductQueryRepository()
const createRepository = new PrismaCreateProductRepository()
const updateRepository = new PrismaUpdateProductRepository()

const listProductsUseCase = new ListProductsUseCase(queryRepository)
const getProductUseCase = new GetProductUseCase(queryRepository)
const createProductUseCase = new CreateProductUseCase(createRepository)
const updateProductUseCase = new UpdateProductUseCase(updateRepository)
const deleteProductUseCase = new DeleteProductUseCase(updateRepository)
const getProductHistoryUseCase = new GetProductHistoryUseCase(queryRepository)
const listProductsForExportUseCase = new ListProductsForExportUseCase(queryRepository)
const getProductStatsUseCase = new GetProductStatsUseCase(new ProductMetricsRepository())

export async function listProductsWithPrisma(params: {
  search?: string
  categoryId?: string
  subcategoryId?: string
  supplierId?: string
  brandId?: string
  branchId?: string
  lowStock?: boolean
  page?: number
  limit?: number
  grouped?: boolean
}) {
  const multiplierPromise = getCustomerPriceMultiplier()
  const hasNumericSearchTerm = params.search?.trim().split(/\s+/).some((term) =>
    term && Number.isFinite(Number(term.replace(",", "."))),
  ) ?? false
  const resultPromise = hasNumericSearchTerm
    ? multiplierPromise.then((multiplier) =>
        listProductsUseCase.execute({ ...params, customerPriceMultiplier: multiplier }),
      )
    : listProductsUseCase.execute(params)
  const [result, multiplier] = await Promise.all([resultPromise, multiplierPromise])
  return {
    ...result,
    data: result.data.map((product) => withProductPrices(product, multiplier)),
  };
}

export async function getProductWithPrisma(id: string, branchId?: string) {
  const [product, multiplier] = await Promise.all([
    getProductUseCase.execute(id, branchId),
    getCustomerPriceMultiplier(),
  ]);
  return product ? withProductPrices(product, multiplier) : null;
}

export async function createProductWithPrisma(input: unknown) {
  const product = await createProductUseCase.execute(input);
  return withProductPrices(product, await getCustomerPriceMultiplier());
}

export async function updateProductWithPrisma(
  id: string,
  input: unknown,
  userId?: string,
) {
  const product = await updateProductUseCase.execute(id, input, userId);
  return withProductPrices(product, await getCustomerPriceMultiplier());
}

export async function deleteProductWithPrisma(id: string) {
  return deleteProductUseCase.execute(id)
}

export async function getProductHistoryWithPrisma(id: string, limit?: number) {
  return getProductHistoryUseCase.execute(id, limit)
}

export async function getProductRegistrationHistoryWithPrisma(
  id: string,
  catalogProductId?: string | null,
) {
  return queryRepository.getRegistrationHistory(id, catalogProductId)
}

export async function listProductsForExportWithPrisma(params: {
  search?: string
  categoryId?: string | null
  supplierId?: string | null
  branchId?: string | null
}) {
  return listProductsForExportUseCase.execute(params)
}

export async function getProductStatsWithMetrics(filters?: Parameters<typeof getProductStatsUseCase.execute>[0]) {
  return getProductStatsUseCase.execute(filters)
}
