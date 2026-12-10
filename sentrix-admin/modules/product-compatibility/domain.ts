export class ProductCompatibilityInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ProductCompatibilityInputError"
  }
}

export function normalizeCompatibleProductIds(
  productId: string,
  value: unknown,
): string[] {
  if (!Array.isArray(value) || value.length > 100) {
    throw new ProductCompatibilityInputError("Selecciona hasta 100 productos compatibles.")
  }

  const ids = value.map((id) => typeof id === "string" ? id.trim() : "")
  if (ids.some((id) => !id)) {
    throw new ProductCompatibilityInputError("Cada producto compatible debe tener un identificador válido.")
  }

  const uniqueIds = [...new Set(ids)]
  if (uniqueIds.includes(productId)) {
    throw new ProductCompatibilityInputError("Un producto no puede ser compatible consigo mismo.")
  }

  return uniqueIds
}

export function createCanonicalCompatibilityPairs(productId: string, compatibleProductIds: string[]) {
  return compatibleProductIds.map((compatibleProductId) =>
    productId < compatibleProductId
      ? { productId, compatibleProductId }
      : { productId: compatibleProductId, compatibleProductId: productId },
  )
}