import { buildStoreApiUrl } from "./store-api-root"
import {
  extractCollection,
  extractRecord,
  isPlainObject,
  normalizeBrand,
  toText,
} from "./api-normalizers"
import { normalizeProduct } from "./api-product-normalizer"
import {
  CATALOG_REVALIDATE,
  DETAIL_REVALIDATE,
  PROMO_REVALIDATE,
  QUOTE_REVALIDATE,
  SEARCH_REVALIDATE,
  STATIC_REVALIDATE,
} from "./api-cache-policy"
import {
  parseJsonResponse,
  safeDecodeURIComponent,
  toErrorMessage,
} from "./api-response-utils"
import type {
  Brand,
  CatalogLoadResult,
  Category,
  Product,
  ProductDetailLoadResult,
} from "./types"

export async function getOnSaleProducts(): Promise<CatalogLoadResult> {
  const sourceUrl = buildStoreApiUrl("/products/on-sale")

  try {
    const response = await fetch(sourceUrl, {
      next: { revalidate: PROMO_REVALIDATE },
      headers: { Accept: "application/json" },
    })

    if (!response.ok) {
      return {
        ok: false,
        products: [],
        error: `Error ${response.status}`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload: unknown = await response.json()
    const rawProducts = extractCollection(payload, [
      "products",
      "data",
      "items",
    ])
    if (!rawProducts)
      return { ok: false, products: [], error: "Formato inesperado", sourceUrl }

    const products = rawProducts
      .map(normalizeProduct)
      .filter((p): p is Product => p !== null)
    return { ok: true, products, error: null, sourceUrl }
  } catch (error) {
    return { ok: false, products: [], error: toErrorMessage(error), sourceUrl }
  }
}

export async function getQuoteProducts(): Promise<CatalogLoadResult> {
  const sourceUrl = buildStoreApiUrl("/quote-products")

  try {
    const response = await fetch(sourceUrl, {
      next: { revalidate: QUOTE_REVALIDATE },
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      return {
        ok: false,
        products: [],
        error: `No pudimos cargar los productos de cotizacion (${response.status} ${response.statusText || "Error"}).`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload: unknown = await response.json()
    const rawProducts = extractCollection(payload, [
      "products",
      "data",
      "items",
    ])

    if (!rawProducts) {
      return {
        ok: false,
        products: [],
        error: "La API de cotizacion devolvio un formato inesperado.",
        sourceUrl,
      }
    }

    const products = rawProducts
      .map(normalizeProduct)
      .filter((product): product is Product => product !== null)

    return {
      ok: true,
      products,
      error: null,
      sourceUrl,
    }
  } catch (error) {
    return {
      ok: false,
      products: [],
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}

export async function getProducts(
  options: {
    search?: string | null
    categoryId?: string | null
    subcategoryId?: string | null
    brandId?: string | null
    categories?: Category[] // Pass categories for related category logic
    limit?: number // Optional limit for pagination
  } = {},
): Promise<CatalogLoadResult> {
  const normalizedSearch = toText(options.search)
  const normalizedCategoryId = toText(options.categoryId)
  const normalizedSubcategoryId = toText(options.subcategoryId)
  const normalizedBrandId = toText(options.brandId)

  const params = new URLSearchParams()
  if (normalizedSearch) params.set("search", normalizedSearch)
  if (normalizedSubcategoryId) {
    params.set("subcategoryId", normalizedSubcategoryId)
  } else if (normalizedCategoryId) {
    params.set("categoryId", normalizedCategoryId)
  }
  if (normalizedBrandId) params.set("brandId", normalizedBrandId)
  if (options.limit) params.set("limit", options.limit.toString())

  const qs = params.toString()
  const sourceUrl = qs
    ? `${buildStoreApiUrl("/products")}?${qs}`
    : buildStoreApiUrl("/products")

  try {
    const response = await fetch(sourceUrl, {
      next: {
        revalidate:
          normalizedSearch ||
          normalizedCategoryId ||
          normalizedSubcategoryId ||
          normalizedBrandId
            ? SEARCH_REVALIDATE
            : CATALOG_REVALIDATE,
      },
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      return {
        ok: false,
        products: [],
        error: `No pudimos cargar el catálogo (${response.status} ${response.statusText || "Error"}).`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload: unknown = await response.json()
    const rawProducts = extractCollection(payload, [
      "products",
      "data",
      "items",
    ])

    if (!rawProducts) {
      return {
        ok: false,
        products: [],
        error: "La API del catálogo devolvió un formato inesperado.",
        sourceUrl,
      }
    }

    const products = rawProducts
      .map(normalizeProduct)
      .filter((product): product is Product => product !== null)

    // Fallback: If brandId filter is used, also get products by brand name
    // to catch products that might not have brandId properly set
    let finalProducts = products
    if (normalizedBrandId) {
      try {
        const allProductsUrl = buildStoreApiUrl("/products")
        const allResponse = await fetch(allProductsUrl, {
          next: { revalidate: CATALOG_REVALIDATE },
          headers: { Accept: "application/json" },
        })

        if (allResponse.ok) {
          const allPayload = await allResponse.json()
          const allRawProducts = extractCollection(allPayload, [
            "products",
            "data",
            "items",
          ])
          if (allRawProducts) {
            const allProducts = allRawProducts
              .map(normalizeProduct)
              .filter((p): p is Product => p !== null)
            // Get brand name from brands API or use a simple mapping
            const brandsResponse = await fetch(buildStoreApiUrl("/brands"), {
              next: { revalidate: STATIC_REVALIDATE },
              headers: { Accept: "application/json" },
            })

            if (brandsResponse.ok) {
              const brandsPayload = await brandsResponse.json()
              const rawBrands = extractCollection(brandsPayload, [
                "brands",
                "data",
                "items",
              ])
              if (rawBrands) {
                const brands = rawBrands
                  .map(normalizeBrand)
                  .filter((b): b is Brand => b !== null)
                const targetBrand = brands.find(
                  (b) => b.id === normalizedBrandId,
                )

                if (targetBrand) {
                  const productsByBrandId = allProducts.filter(
                    (p) => p.brandId === targetBrand.id,
                  )
                  // Combine products from brandId filter and brand name filter, removing duplicates
                  const combinedProducts = [
                    ...finalProducts,
                    ...productsByBrandId,
                  ]
                  const uniqueProducts = combinedProducts.filter(
                    (product, index, self) =>
                      index === self.findIndex((p) => p.id === product.id),
                  )
                  finalProducts = uniqueProducts
                }
              }
            }
          }
        }
      } catch (error) {
        // If fallback fails, continue with empty results
        console.warn("Fallback brand search failed:", error)
      }
    }

    if (rawProducts.length > 0 && finalProducts.length === 0) {
      return {
        ok: false,
        products: [],
        error:
          "La API del catálogo devolvió productos incompletos o inválidos.",
        sourceUrl,
      }
    }

    return {
      ok: true,
      products: finalProducts,
      error: null,
      sourceUrl,
    }
  } catch (error) {
    return {
      ok: false,
      products: [],
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}

export async function getProductById(
  productId: string,
): Promise<ProductDetailLoadResult> {
  const trimmedId = productId.trim()
  const sourceUrl = buildStoreApiUrl(
    `/products/${encodeURIComponent(trimmedId)}`,
  )

  try {
    const response = await fetch(sourceUrl, {
      next: {
        revalidate: DETAIL_REVALIDATE,
      },
      headers: {
        Accept: "application/json",
      },
    })

    if (response.ok) {
      const payload = await parseJsonResponse(response)
      const payloadCandidate =
        extractRecord(payload, ["product", "item", "result"]) ?? payload
      const payloadData = isPlainObject(payloadCandidate)
        ? (extractRecord(payloadCandidate.data, [
            "product",
            "item",
            "result",
          ]) ?? payloadCandidate.data)
        : null
      const product = normalizeProduct(payloadData ?? payloadCandidate)

      if (product) {
        return {
          ok: true,
          product,
          error: null,
          sourceUrl,
          status: response.status,
        }
      }
    }

    const catalog = await getProducts({ limit: 1000 })
    const product = catalog.products.find(
      (item) =>
        item.id === trimmedId ||
        item.id === safeDecodeURIComponent(trimmedId) ||
        item.id === trimmedId.toLowerCase(),
    )

    if (product) {
      return {
        ok: true,
        product,
        error: null,
        sourceUrl: catalog.sourceUrl,
        status: response.status,
      }
    }

    return {
      ok: false,
      product: null,
      error: response.ok
        ? "El producto no pudo normalizarse desde la API pública."
        : `No pudimos cargar el detalle del producto (${response.status} ${response.statusText || "Error"}).`,
      sourceUrl,
      status: response.status,
    }
  } catch (error) {
    const catalog = await getProducts({ limit: 1000 })
    const product = catalog.products.find(
      (item) =>
        item.id === trimmedId ||
        item.id === safeDecodeURIComponent(trimmedId) ||
        item.id === trimmedId.toLowerCase(),
    )

    if (product) {
      return {
        ok: true,
        product,
        error: null,
        sourceUrl: catalog.sourceUrl,
      }
    }

    return {
      ok: false,
      product: null,
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}
