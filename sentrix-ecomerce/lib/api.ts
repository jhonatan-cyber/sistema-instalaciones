import { buildStoreApiUrl } from "./store-api-root"
import { rewriteImageUrl } from "./api-image-urls"
import type {
  Brand,
  BrandLoadResult,
  Category,
  OrderLookupResult,
  StoreSettingsLoadResult,
  QuoteRequest,
  QuoteRequestCreateResult,
} from "./types"
import {
  ORDER_LOOKUP_CACHE,
  PROMO_REVALIDATE,
  SETTINGS_REVALIDATE,
  STATIC_REVALIDATE,
} from "./api-cache-policy"
import { parseJsonResponse, toErrorMessage } from "./api-response-utils"
export { getCategories } from "./api-category-endpoints"
import {
  extractCollection,
  extractRecord,
  isPlainObject,
  normalizeBrand,
  normalizeStoreOrder,
  toText,
} from "./api-normalizers"
export {
  getOnSaleProducts,
  getProductById,
  getProducts,
  getQuoteProducts,
} from "./api-product-endpoints"
export { rewriteImageUrl }

// Importar la función createOrder del archivo separado
export { createOrder } from "./api-create-order"

export type { BrandLoadResult } from "./types"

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
