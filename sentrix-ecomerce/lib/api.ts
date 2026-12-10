import { buildStoreApiUrl } from "./store-api-root"
import { rewriteImageUrl } from "./api-image-urls"
import type {
  Brand,
  BrandLoadResult,
  CatalogLoadResult,
  Category,
  CategoryLoadResult,
  OrderLookupResult,
  ProductDetailLoadResult,
  Product,
  StoreSettingsLoadResult,
  QuoteRequest,
  QuoteRequestCreateResult,
} from "./types"
import {
  extractCollection,
  extractRecord,
  isPlainObject,
  normalizeBrand,
  normalizeCategory,
  normalizeStoreOrder,
  toText,
} from "./api-normalizers"
import { normalizeProduct } from "./api-product-normalizer"
export { rewriteImageUrl }

// Importar la función createOrder del archivo separado
export { createOrder } from "./api-create-order"

export type { BrandLoadResult } from "./types"

// ── Contrato de cache del catálogo (segundos de revalidate) ───────────────
// Períodos centralizados: el catálogo público es dato estable que puede
// servirse desde cache ISR; los pedidos (getOrderById) son dato dinámico
// por-cliente y se excluyen de cache a propósito.
const PROMO_REVALIDATE = 0 // precios promocionales siempre frescos
const QUOTE_REVALIDATE = 0 // cotizaciones siempre con precios actuales
const SEARCH_REVALIDATE = 0 // búsquedas siempre con precios actuales
const CATALOG_REVALIDATE = 0 // catálogo sin caché de precios
const DETAIL_REVALIDATE = 0 // detalle sin caché de precios
const SETTINGS_REVALIDATE = 0 // configuración fresca
const STATIC_REVALIDATE = 0 // categorías y marcas sin caché
const ORDER_LOOKUP_CACHE = "no-store" as const // órdenes: dato dinámico por-cliente

function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

async function parseJsonResponse(response: Response) {
  try {
    return (await response.json()) as unknown
  } catch {
    return null
  }
}

function toErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }

  return "No pudimos conectar con el catálogo público."
}

export async function getSlides(): Promise<{
  ok: boolean
  slides: { url: string; alt: string }[]
}> {
  const sourceUrl = buildStoreApiUrl("/slides")
  try {
    const response = await fetch(sourceUrl, {
      next: { revalidate: PROMO_REVALIDATE },
      headers: { Accept: "application/json" },
    })
    if (!response.ok) return { ok: false, slides: [] }
    const payload = (await response.json()) as {
      data?: { url: string; alt: string }[]
    }
    const slides = (payload.data ?? []).map((slide) => ({
      url: rewriteImageUrl(slide.url) ?? slide.url,
      alt: slide.alt,
    }))
    return { ok: true, slides }
  } catch {
    return { ok: false, slides: [] }
  }
}

export async function getAds(): Promise<{
  ok: boolean
  ads: { url: string; alt: string }[]
}> {
  const sourceUrl = buildStoreApiUrl("/ads")
  console.log(`getAds: attempting to fetch from ${sourceUrl}`)
  try {
    const response = await fetch(sourceUrl, {
      next: { revalidate: PROMO_REVALIDATE },
      headers: { Accept: "application/json" },
    })
    if (!response.ok) {
      console.error(`getAds failed: ${response.status} from ${sourceUrl}`)
      return { ok: false, ads: [] }
    }
    const payload = (await response.json()) as {
      data?: { url: string; alt: string }[]
    }
    const ads = (payload.data ?? []).map((ad) => ({
      url: rewriteImageUrl(ad.url) ?? ad.url,
      alt: ad.alt,
    }))
    console.log(`getAds success: loaded ${ads.length} ads from ${sourceUrl}`)
    return { ok: true, ads }
  } catch (error) {
    console.error(`getAds error from ${sourceUrl}:`, error)
    return { ok: false, ads: [] }
  }
}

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

export async function createQuoteRequest(
  input: QuoteRequest,
): Promise<QuoteRequestCreateResult> {
  const sourceUrl = buildStoreApiUrl("/quote-requests")

  const response = await fetch(sourceUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(input),
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      (payload && typeof payload.error === "string" && payload.error) ||
        "No se pudo registrar la solicitud de cotizacion.",
    )
  }

  return payload as QuoteRequestCreateResult
}

export function getRelatedCategoryIds(
  categories: Category[],
  categoryId: string,
): string[] {
  const category = categories.find((c) => c.id === categoryId)
  if (!category) return [categoryId]

  const relatedIds = [categoryId]

  // Add direct children
  if (category.children) {
    relatedIds.push(...category.children.map((child) => child.id))
  }

  // Add categories with similar names (for cameras, etc.)
  const categoryName = category.name.toLowerCase()
  const similarCategories = categories.filter(
    (c) =>
      c.id !== categoryId &&
      !c.parentId && // Only root categories
      (c.name.toLowerCase().includes(categoryName) ||
        categoryName.includes(c.name.toLowerCase()) ||
        (c.name.toLowerCase().includes("camara") &&
          categoryName.includes("camara")) ||
        (c.name.toLowerCase().includes("cámara") &&
          categoryName.includes("cámara"))),
  )

  relatedIds.push(...similarCategories.map((c) => c.id))

  return [...new Set(relatedIds)] // Remove duplicates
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

export async function getCategories(): Promise<CategoryLoadResult> {
  const sourceUrl = buildStoreApiUrl("/categories")

  try {
    const response = await fetch(sourceUrl, {
      next: {
        revalidate: STATIC_REVALIDATE,
      },
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      return {
        ok: false,
        categories: [],
        error: `No pudimos cargar las categorías (${response.status} ${response.statusText || "Error"}).`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload: unknown = await response.json()
    const rawCategories = extractCollection(payload, [
      "categories",
      "data",
      "items",
    ])

    if (!rawCategories) {
      return {
        ok: false,
        categories: [],
        error: "La API de categorías devolvió un formato inesperado.",
        sourceUrl,
      }
    }

    const categories = rawCategories
      .map(normalizeCategory)
      .filter(
        (category): category is Category =>
          category !== null && category.active,
      )

    if (rawCategories.length > 0 && categories.length === 0) {
      return {
        ok: false,
        categories: [],
        error:
          "La API de categorías devolvió datos incompletos o sin categorías activas.",
        sourceUrl,
      }
    }

    return {
      ok: true,
      categories,
      error: null,
      sourceUrl,
    }
  } catch (error) {
    return {
      ok: false,
      categories: [],
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}

export async function getStoreSettings(): Promise<StoreSettingsLoadResult> {
  const sourceUrl = buildStoreApiUrl("/settings")
  try {
    const response = await fetch(sourceUrl, {
      next: { revalidate: SETTINGS_REVALIDATE },
      headers: { Accept: "application/json" },
    })

    if (!response.ok) {
      return {
        ok: false,
        settings: null,
        error: `No se pudo cargar la configuracion (${response.status}).`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null
    const data =
      payload &&
      typeof payload === "object" &&
      payload.data &&
      typeof payload.data === "object"
        ? (payload.data as Record<string, unknown>)
        : (payload as Record<string, unknown> | null)

    return {
      ok: true,
      settings: data
        ? {
            checkoutQrImageUrl: toText(data.checkoutQrImageUrl) ?? null,
            facebookUrl: toText(data.facebookUrl) ?? null,
            instagramUrl: toText(data.instagramUrl) ?? null,
            tiktokUrl: toText(data.tiktokUrl) ?? null,
            youtubeUrl: toText(data.youtubeUrl) ?? null,
          }
        : null,
      error: null,
      sourceUrl,
    }
  } catch (error) {
    return {
      ok: false,
      settings: null,
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}

export function getBrandNameById(brands: Brand[], brandId: string): string {
  const brand = brands.find((b) => b.id === brandId)
  return brand ? brand.name : `Marca Desconocida (${brandId})`
}

export async function getBrands(): Promise<BrandLoadResult> {
  const sourceUrl = buildStoreApiUrl("/brands")

  try {
    const response = await fetch(sourceUrl, {
      next: {
        revalidate: STATIC_REVALIDATE,
      },
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      return {
        ok: false,
        brands: [],
        error: `No pudimos cargar las marcas (${response.status} ${response.statusText || "Error"}).`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload: unknown = await response.json()
    const rawBrands = extractCollection(payload, ["brands", "data", "items"])

    if (!rawBrands) {
      return {
        ok: false,
        brands: [],
        error: "La API de marcas devolvió un formato inesperado.",
        sourceUrl,
      }
    }

    const brands = rawBrands
      .map(normalizeBrand)
      .filter((brand): brand is Brand => brand !== null && brand.active)

    if (rawBrands.length > 0 && brands.length === 0) {
      return {
        ok: false,
        brands: [],
        error:
          "La API de marcas devolvió datos incompletos o sin marcas activas.",
        sourceUrl,
      }
    }

    return {
      ok: true,
      brands,
      error: null,
      sourceUrl,
    }
  } catch (error) {
    return {
      ok: false,
      brands: [],
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}

// Función para obtener un pedido por ID o por código público (usada en las
// páginas de confirmación y seguimiento)
export async function getOrderById(
  orderId: string,
): Promise<OrderLookupResult> {
  const trimmedOrderId = orderId.trim()
  const sourceUrl = buildStoreApiUrl(
    `/orders/${encodeURIComponent(trimmedOrderId)}`,
  )

  try {
    const response = await fetch(sourceUrl, {
      // No-store deliberado: el estado de un pedido es dato dinámico por-cliente
      // (cambia tras pago/confirmación) y la página de confirmación debe verlo
      // siempre fresco; cachearlo con revalidate daría estados obsoletos.
      cache: ORDER_LOOKUP_CACHE,
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      return {
        ok: false,
        order: null,
        error: `No pudimos cargar la orden (${response.status} ${response.statusText || "Error"}).`,
        sourceUrl,
        status: response.status,
      }
    }

    const payload = await parseJsonResponse(response)
    const payloadCandidate =
      extractRecord(payload, ["order", "item", "result"]) ?? payload
    const payloadData = isPlainObject(payloadCandidate)
      ? (extractRecord(payloadCandidate.data, ["order", "item", "result"]) ??
        payloadCandidate.data)
      : null
    const order = normalizeStoreOrder(payloadData ?? payloadCandidate)

    if (!order) {
      return {
        ok: false,
        order: null,
        error: "La API de órdenes devolvió un formato inesperado.",
        sourceUrl,
      }
    }

    return {
      ok: true,
      order,
      error: null,
      sourceUrl,
      status: response.status,
    }
  } catch (error) {
    // Si el backend falla, intentar buscar en localStorage
    if (typeof window !== "undefined") {
      try {
        const toList = (value: unknown): unknown[] =>
          Array.isArray(value) ? value : []
        const unifiedOrders = toList(
          JSON.parse(localStorage.getItem("somme_local_orders") || "[]"),
        )
        const legacyOrders = toList(
          JSON.parse(localStorage.getItem("somme_orders") || "[]"),
        )
        const localOrders = [...unifiedOrders, ...legacyOrders]
        const localOrder = localOrders.find(
          (order) => isPlainObject(order) && order.id === trimmedOrderId,
        )

        if (localOrder) {
          return {
            ok: true,
            order: normalizeStoreOrder(localOrder),
            error: null,
            sourceUrl: "localStorage",
            status: 200,
          }
        }
      } catch {
        // Ignorar error de localStorage
      }
    }

    return {
      ok: false,
      order: null,
      error: toErrorMessage(error),
      sourceUrl,
    }
  }
}
