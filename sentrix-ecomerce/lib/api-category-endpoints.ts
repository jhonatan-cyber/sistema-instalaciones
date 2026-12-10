import { buildStoreApiUrl } from "./store-api-root"
import { extractCollection, normalizeCategory } from "./api-normalizers"
import { STATIC_REVALIDATE } from "./api-cache-policy"
import { toErrorMessage } from "./api-response-utils"
import type { Category, CategoryLoadResult } from "./types"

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
