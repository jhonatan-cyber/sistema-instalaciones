import { logger } from "@/lib/server/logger";
import OpenAI from "openai"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import {
  consolidateDuplicateParentCategories,
  ensureCanonicalSubcategory,
  resolveCanonicalParentCategory,
} from "@/modules/categories/infrastructure/services/CategoryCanonicalizationService"
import {
  normalizeCategoryDescription,
  shouldUpdateCategoryDescription,
} from "@/modules/categories/domain/services/CategoryDomainService"
import { normalizeProductPhotos } from "@/modules/products-catalog/domain/services/CatalogSyncService"
import { previewDuplicateProductCatalogs, consolidateDuplicateProductCatalogs } from "@/modules/products-catalog/infrastructure/deduplication/DeduplicationService"
import { importBrandImages } from "@/modules/ai/infrastructure/services/BrandImageImportService"
import { importProductImages } from "@/modules/ai/infrastructure/services/ProductImageImportService"
import { suggestProductImages } from "@/modules/ai/infrastructure/services/ProductImageSuggestionService"
import { AiDomainError } from "../../domain/ai"
import type { AiRepository } from "../../application/ports/ai-repository"

const aiClient = new OpenAI({
  baseURL: process.env.AI_BASE_URL || "https://api.openai.com/v1",
  apiKey: process.env.AI_API_KEY,
  timeout: 120_000,
  maxRetries: 3,
  defaultHeaders: {
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:8000",
    "X-Title": "Somme",
  },
})

const MODEL = process.env.AI_MODEL ?? "gpt-4o-mini"
const BATCH_SIZE = Number(process.env.AI_CLASSIFY_BATCH_SIZE ?? 8)
const ALLOW_AI_SUBCATEGORY_CREATION = process.env.AI_ALLOW_AUTO_SUBCATEGORY_CREATE === "true"
const ENABLE_AI_CATEGORY_CANONICALIZATION = process.env.AI_ENABLE_CATEGORY_CANONICALIZATION === "true"
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const nullableStringSchema = z.preprocess((value) => {
  if (value === "null" || value === "") return null
  return value
}, z.string().nullable())

const classificationResultSchema = z.object({
  productId: z.string().min(1),
  categoryId: z.string().min(1),
  categoryName: z.string().min(1),
  categoryDescription: z.string().trim().min(8).max(260).nullable().optional(),
  subcategoryId: nullableStringSchema,
  subcategoryName: nullableStringSchema,
  subcategoryDescription: nullableStringSchema.optional(),
  isNewSubcategory: z.boolean().default(false),
  brandId: nullableStringSchema.optional(),
  brandName: nullableStringSchema.optional(),
  isNewBrand: z.boolean().default(false),
  confidence: z.coerce.number().min(0).max(1),
  reason: z.string().trim().min(1).max(160),
})

const classificationResponseSchema = z.object({
  results: z.array(classificationResultSchema),
})

type ClassificationResult = z.infer<typeof classificationResultSchema>

interface EnrichedClassification extends ClassificationResult {
  productId: string
  productName: string
  currentCategory: string | null
  currentSubcategory: string | null
  currentBrand: string | null
  categoryId: string
  subcategoryId: string | null
  brandId: string | null
}

type ImageCandidate = {
  imageUrl: string
  sourcePage?: string | null
  sourceDomain?: string | null
  query?: string | null
  title?: string | null
  trustScore?: number | null
  qualityScore?: number | null
  relevanceScore?: number | null
  totalScore?: number | null
}

async function classifyBatch(
  products: { id: string; name: string; code: string; brand: string | null; model: string | null }[],
  categoriesContext: string,
  brandsContext: string,
  attempt = 1,
): Promise<ClassificationResult[]> {
  const prompt = `Eres un experto clasificador de productos para una empresa de SEGURIDAD ELECTRONICA, TECNOLOGIA y TELECOMUNICACIONES en Bolivia.

CONTEXTO DEL NEGOCIO:
- Venden camaras de seguridad, DVR/NVR, alarmas, cercas electricas, control de acceso, redes, cables, accesorios electricos, audio, iluminacion, energia solar, etc.
- Marcas comunes del rubro: Hikvision, Dahua, EZVIZ, TP-Link, Ubiquiti, Intelbras, Paradox, Energizer, Steren, etc.

CATEGORIAS DISPONIBLES EN EL SISTEMA:
${categoriesContext}

MARCAS REGISTRADAS EN EL SISTEMA:
${brandsContext}

PRODUCTOS A CLASIFICAR:
${JSON.stringify(products)}

REGLAS:
- Responde solo JSON valido.
- Usa categoryId y subcategoryId existentes, o NEW cuando corresponda.
- Usa brandId existente, NEW o null.

{"results":[{"productId":"id","categoryId":"id","categoryName":"nombre","subcategoryId":"id|NEW","subcategoryName":"nombre","isNewSubcategory":false,"brandId":"id|NEW|null","brandName":"nombre|null","isNewBrand":false,"confidence":0.95,"reason":"razon corta"}]}`

  let completion: OpenAI.Chat.Completions.ChatCompletion
  try {
    completion = await aiClient.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: "Responde SOLO con JSON valido, sin markdown ni texto extra.",
        },
        {
          role: "user",
          content: `${prompt}\n\nDevuelve solo JSON.`,
        },
      ],
      temperature: 0.05,
    })
  } catch (error) {
    const apiError = error as { status?: number; message?: string } | null
    if ((apiError?.status === 429 || apiError?.message?.includes("429")) && attempt < 5) {
      await sleep(10000 * attempt)
      return classifyBatch(products, categoriesContext, brandsContext, attempt + 1)
    }
    throw error
  }

  const raw = completion.choices[0]?.message?.content ?? "{}"
  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    if (attempt < 3) {
      await sleep(1500 * attempt)
      return classifyBatch(products, categoriesContext, brandsContext, attempt + 1)
    }
    return []
  }

  try {
    const parsed = classificationResponseSchema.safeParse(JSON.parse(jsonMatch[0]))
    if (parsed.success) return parsed.data.results
    if (attempt < 3) {
      await sleep(1500 * attempt)
      return classifyBatch(products, categoriesContext, brandsContext, attempt + 1)
    }
    return []
  } catch {
    if (attempt < 3) {
      await sleep(1500 * attempt)
      return classifyBatch(products, categoriesContext, brandsContext, attempt + 1)
    }
    return []
  }
}

function getImageCount(photo: string | null, photos: string[]) {
  const normalized = normalizeProductPhotos(photo, photos)
  return normalized.photos.length
}

async function resolveBrandId(item: ClassificationResult, newBrandMap: Map<string, string>) {
  if (item.brandId !== "NEW") {
    return item.brandId ?? null
  }
  const brandName = item.brandName?.trim()
  if (!brandName) return null
  const key = brandName.toLowerCase()
  const cached = newBrandMap.get(key)
  if (cached) return cached
  const brand = await prisma.brand.upsert({
    where: { name: brandName },
    create: { name: brandName, active: true },
    update: { active: true },
    select: { id: true },
  })
  newBrandMap.set(key, brand.id)
  return brand.id
}

async function cleanupEmptyCategories() {
  let deletedCategories = 0
  const subcategories = await prisma.category.findMany({
    where: { parentId: { not: null } },
    select: { id: true },
  })
  for (const sub of subcategories) {
    try {
      const [productCount, catalogCount] = await Promise.all([
        prisma.product.count({ where: { categoryId: sub.id } }),
        prisma.productCatalog.count({ where: { categoryId: sub.id } }),
      ])
      if (productCount === 0 && catalogCount === 0) {
        await prisma.category.delete({ where: { id: sub.id } })
        deletedCategories++
      }
    } catch {}
  }
  const parents = await prisma.category.findMany({
    where: { parentId: null },
    select: { id: true },
  })
  for (const parent of parents) {
    try {
      const [productCount, catalogCount, childrenCount] = await Promise.all([
        prisma.product.count({ where: { categoryId: parent.id } }),
        prisma.productCatalog.count({ where: { categoryId: parent.id } }),
        prisma.category.count({ where: { parentId: parent.id } }),
      ])
      if (productCount === 0 && catalogCount === 0 && childrenCount === 0) {
        await prisma.category.delete({ where: { id: parent.id } })
        deletedCategories++
      }
    } catch {}
  }
  return deletedCategories
}

export class InfrastructureAiRepository implements AiRepository {
  async classifyProducts(input: { catalogIds?: string[]; forceReclassify?: boolean }) {
    const { catalogIds, forceReclassify = false } = input
    let excludeIds: string[] = []
    if (!forceReclassify) {
      const classified = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM product_catalogs WHERE ai_classified_at IS NOT NULL
      `
      excludeIds = classified.map((r) => r.id)
    }

    const baseCatalogWhere: Prisma.ProductCatalogWhereInput = catalogIds?.length
      ? { id: { in: catalogIds } }
      : {}
    const totalCandidateCatalogs = await prisma.productCatalog.count({ where: baseCatalogWhere })
    const catalogWhere: Prisma.ProductCatalogWhereInput = { ...baseCatalogWhere }
    if (excludeIds.length > 0 && catalogIds?.length) {
      catalogWhere.id = { in: catalogIds, notIn: excludeIds }
    } else if (excludeIds.length > 0) {
      catalogWhere.id = { notIn: excludeIds }
    }

    const catalogs = await prisma.productCatalog.findMany({
      where: catalogWhere,
      select: {
        id: true,
        name: true,
        code: true,
        model: true,
        brandText: true,
        brand: { select: { name: true } },
        category: {
          select: {
            id: true,
            name: true,
            parentId: true,
            parent: { select: { name: true } },
          },
        },
        sourceProducts: {
          orderBy: { createdAt: "asc" },
          take: 1,
          select: {
            category: { select: { name: true } },
            parent: { select: { name: true } },
            parentId: true,
          },
        },
      },
      orderBy: { name: "asc" },
    })

    if (catalogs.length === 0) {
      throw new Error("No hay productos para clasificar")
    }

    const categories = await prisma.category.findMany({
      where: { parentId: null, active: true },
      select: {
        id: true,
        name: true,
        description: true,
        children: {
          where: { active: true },
          select: { id: true, name: true, description: true },
        },
      },
      orderBy: { name: "asc" },
    })

    const brands = await prisma.brand.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    })

    const brandIndexMap = new Map<string, string>()
    const brandsContext = brands.length > 0
      ? brands.map((b, bi) => {
          const bKey = `b${bi}`
          brandIndexMap.set(bKey, b.id)
          return `${bKey}:${b.name}`
        }).join(", ")
      : "No hay marcas registradas"

    const catIndexMap = new Map<string, string>()
    const subcatIndexMap = new Map<string, string>()
    const categoriesContext = categories.map((c, ci) => {
      const cKey = `c${ci}`
      catIndexMap.set(cKey, c.id)
      const subs = c.children.length > 0
        ? `[${c.children.map((s, si) => {
            const sKey = `s${ci}_${si}`
            subcatIndexMap.set(sKey, s.id)
            return `${sKey}:${s.name}`
          }).join(",")}]`
        : "[]"
      return `${cKey}:${c.name} sub:${subs}`
    }).join("\n")

    const uniqueCatalogsMap = new Map<string, typeof catalogs[0]>()
    const catalogGroupMap = new Map<string, string[]>()
    for (const c of catalogs) {
      const normalizedName = c.name.trim().toLowerCase()
      if (!uniqueCatalogsMap.has(normalizedName)) {
        uniqueCatalogsMap.set(normalizedName, c)
        catalogGroupMap.set(normalizedName, [c.id])
      } else {
        catalogGroupMap.get(normalizedName)!.push(c.id)
      }
    }

    const uniqueCatalogs = Array.from(uniqueCatalogsMap.values())
    const productsForAI = uniqueCatalogs.map((c) => ({
      id: c.name.trim().toLowerCase(),
      name: c.name,
      code: c.code ?? "",
      brand: c.brand?.name ?? c.brandText ?? null,
      model: c.model ?? null,
    }))

    const allResults: EnrichedClassification[] = []
    const catalogById = new Map(catalogs.map((catalog) => [catalog.id, catalog]))
    let invalidResults = 0

    for (let i = 0; i < productsForAI.length; i += BATCH_SIZE) {
      const batch = productsForAI.slice(i, i + BATCH_SIZE)
      try {
        const batchResults = await classifyBatch(batch, categoriesContext, brandsContext)
        for (const r of batchResults) {
          const normalizedName = r.productId
          const actualIds = catalogGroupMap.get(normalizedName) ?? []
          const resolvedCategoryId = catIndexMap.get(r.categoryId)
          const resolvedSubcategoryId = r.subcategoryId === "NEW"
            ? "NEW"
            : (subcatIndexMap.get(r.subcategoryId ?? "") ?? null)
          const resolvedBrandId = r.brandId === "NEW" || r.brandId === null
            ? r.brandId
            : (brandIndexMap.get(r.brandId ?? "") ?? null)

          if (!resolvedCategoryId || (r.subcategoryId !== "NEW" && !resolvedSubcategoryId)) {
            invalidResults += Math.max(actualIds.length, 1)
            continue
          }

          for (const realId of actualIds) {
            const catalog = catalogById.get(realId)
            const currentCatalogCategory = catalog?.category
            const currentCategory = catalog?.sourceProducts?.[0]?.parent?.name
              ?? currentCatalogCategory?.parent?.name
              ?? currentCatalogCategory?.name
              ?? null
            const currentSubcategory = catalog?.sourceProducts?.[0]?.parentId
              ? (catalog?.sourceProducts?.[0]?.category?.name ?? null)
              : (currentCatalogCategory?.parentId ? currentCatalogCategory.name : null)

            allResults.push({
              ...r,
              productId: realId,
              productName: catalog?.name ?? r.productId,
              currentCategory,
              currentSubcategory,
              currentBrand: catalog?.brand?.name ?? catalog?.brandText ?? null,
              categoryId: resolvedCategoryId,
              subcategoryId: resolvedSubcategoryId,
              brandId: resolvedBrandId,
            })
          }
        }
      } catch {}
      if (i + BATCH_SIZE < productsForAI.length) await sleep(5000)
    }

    const duplicateCandidates = await previewDuplicateProductCatalogs(prisma)
    return {
      results: allResults,
      total: allResults.length,
      totalCatalogs: catalogs.length,
      duplicateCandidates,
      invalidResults,
      skipped: Math.max(0, totalCandidateCatalogs - catalogs.length),
    }
  }

  async applyClassifications(input: {
    classifications: unknown[]
    approvedDuplicateGroupKeys?: string[]
  }) {
    const classifications = input.classifications as ClassificationResult[]
    const newSubcatMap = new Map<string, string>()
    const newBrandMap = new Map<string, string>()
    let applied = 0
    let errors = 0

    for (const item of classifications) {
      try {
        const canonicalParent = await resolveCanonicalParentCategory(prisma, item.categoryId)
        let resolvedSubcategoryId: string | null = item.subcategoryId
        if (item.subcategoryId === "NEW" && item.subcategoryName) {
          if (ALLOW_AI_SUBCATEGORY_CREATION) {
            const key = `${canonicalParent.id}|${item.subcategoryName.trim().toLowerCase()}`
            const cachedSubcategoryId = newSubcatMap.get(key)
            if (cachedSubcategoryId) {
              resolvedSubcategoryId = cachedSubcategoryId
            } else {
              const subcategory = await ensureCanonicalSubcategory(
                prisma,
                canonicalParent.id,
                item.subcategoryName,
                item.subcategoryDescription,
              )
              newSubcatMap.set(key, subcategory.id)
              resolvedSubcategoryId = subcategory.id
            }
          } else {
            // En modo estricto, nunca crear subcategorias automaticamente.
            resolvedSubcategoryId = null
          }
        }

        const resolvedBrandId = await resolveBrandId(item, newBrandMap)
        const categoryDescription = shouldUpdateCategoryDescription(
          canonicalParent.description,
          item.categoryDescription,
          canonicalParent.name,
        )
          ? normalizeCategoryDescription(item.categoryDescription)
          : null

        const operations = [
          ...(categoryDescription
            ? [
                prisma.category.update({
                  where: { id: canonicalParent.id },
                  data: { description: categoryDescription },
                }),
              ]
            : []),
          prisma.productCatalog.update({
            where: { id: item.productId },
            data: {
              categoryId: resolvedSubcategoryId ?? canonicalParent.id,
              ...(resolvedBrandId !== null && { brandId: resolvedBrandId }),
              aiClassifiedAt: new Date(),
            },
          }),
          prisma.product.updateMany({
            where: { catalogProductId: item.productId },
            data: {
              categoryId: resolvedSubcategoryId ?? canonicalParent.id,
              parentId: resolvedSubcategoryId ? canonicalParent.id : null,
              ...(resolvedBrandId !== null && { brandId: resolvedBrandId }),
            },
          }),
        ]
        await prisma.$transaction(operations)
        applied++
      } catch {
        errors++
      }
    }

    const deletedCategories = await cleanupEmptyCategories()
    const mergeSummary = ENABLE_AI_CATEGORY_CANONICALIZATION
      ? await consolidateDuplicateParentCategories(prisma)
      : { mergedParents: 0, mergedSubcategories: 0 }
    const productMergeSummary = await consolidateDuplicateProductCatalogs(prisma, {
      approvedGroupKeys: input.approvedDuplicateGroupKeys ?? [],
    })

    return {
      applied,
      errors,
      total: classifications.length,
      createdSubcategories: newSubcatMap.size,
      createdBrands: newBrandMap.size,
      deletedCategories,
      mergedParentCategories: mergeSummary.mergedParents,
      mergedSubcategories: mergeSummary.mergedSubcategories,
      mergedProductCatalogs: productMergeSummary.mergedCatalogs,
      autoSubcategoryCreationEnabled: ALLOW_AI_SUBCATEGORY_CREATION,
      categoryCanonicalizationEnabled: ENABLE_AI_CATEGORY_CANONICALIZATION,
    }
  }

  async enrichProductImages(input: { limit?: number; minimumImages?: number; catalogIds?: string[] }) {
    const { limit = 10, minimumImages = 3, catalogIds } = input
    const catalogs = await prisma.productCatalog.findMany({
      where: {
        active: true,
        ...(catalogIds?.length ? { id: { in: catalogIds } } : {}),
      },
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
      },
      orderBy: { updatedAt: "asc" },
    })

    const candidates = catalogs
      .filter((catalog) => getImageCount(catalog.photo, catalog.photos) < minimumImages)
      .slice(0, limit)

    const processed: Array<{
      productCatalogId: string
      name: string
      existingImages: number
      importedImages: number
      skippedImages: number
      queries: unknown[]
    }> = []
    for (const catalog of candidates) {
      const suggestions = await suggestProductImages({
        productCatalogId: catalog.id,
        name: catalog.name,
        brandName: catalog.brand?.name ?? catalog.brandText ?? null,
        model: catalog.model ?? null,
        categoryName: catalog.category?.name ?? null,
        description: catalog.description ?? null,
      })
      const currentCount = getImageCount(catalog.photo, catalog.photos)
      const missing = Math.max(0, minimumImages - currentCount)
      if (missing === 0) continue
      const imported = await importProductImages({
        productName: catalog.name,
        productCatalogId: catalog.id,
        existingPhotos: catalog.photos,
        existingPrimaryPhoto: catalog.photo,
        candidates: suggestions.suggestions.slice(0, Math.max(missing * 2, minimumImages + 1)),
        limit: missing,
      })
      processed.push({
        productCatalogId: catalog.id,
        name: catalog.name,
        existingImages: currentCount,
        importedImages: imported.imported.length,
        skippedImages: imported.skipped.length,
        queries: suggestions.queries,
      })
    }

    return {
      scanned: candidates.length,
      processed,
      importedImages: processed.reduce((total, item) => total + item.importedImages, 0),
    }
  }

  async importProductImages(input: {
    productName: string
    productCatalogId?: string | null
    existingPhotos?: string[]
    existingPrimaryPhoto?: string | null
    candidates: unknown[]
  }) {
    return importProductImages({
      productName: input.productName,
      productCatalogId: input.productCatalogId ?? null,
      existingPhotos: input.existingPhotos ?? [],
      existingPrimaryPhoto: input.existingPrimaryPhoto ?? null,
      candidates: input.candidates as ImageCandidate[],
      limit: input.candidates.length,
    })
  }

  async importBrandImages(input: {
    brandName: string
    candidates: { imageUrl: string }[]
  }) {
    return importBrandImages({
      brandName: input.brandName,
      candidates: input.candidates,
      limit: 1,
    })
  }

  async suggestProductImages(input: {
    name: string
    brandName?: string | null
    model?: string | null
    categoryName?: string | null
    description?: string | null
  }) {
    return suggestProductImages(input)
  }

  async suggestBrandImages(input: { name: string }) {
    return suggestProductImages({
      assetKind: "brand_logo",
      name: input.name,
      brandName: input.name,
      categoryName: "logo de marca",
    })
  }

  async suggestProductFeatures(input: {
    name: string
    brandName?: string | null
    model?: string | null
    categoryName?: string | null
    description?: string | null
  }) {
    const usesGptOss = MODEL.startsWith("openai/gpt-oss-")
    const prompt = `Eres especialista en fichas técnicas de productos de seguridad electrónica, tecnología y telecomunicaciones.

IDENTIFICACIÓN DEL PRODUCTO:
- Nombre: ${input.name}
${input.brandName ? `- Marca: ${input.brandName}` : ''}
${input.model ? `- Modelo: ${input.model}` : ''}
${input.categoryName ? `- Categoría: ${input.categoryName}` : ''}
${input.description ? `- Datos o características ya conocidas: ${input.description}` : ''}

Identifica el tipo de producto usando conjuntamente su nombre, marca, modelo, categoría y datos conocidos. Devuelve hasta 8 características técnicas concretas y útiles para describirlo en un inventario.

REGLAS:
- Prioriza las especificaciones del modelo cuando las conozcas con confianza y los datos explícitos del producto, como resolución, capacidad, voltaje, velocidad, material, conectividad, compatibilidad o dimensiones.
- Si no conoces la ficha exacta del modelo, no te niegues ni respondas que no hay datos: usa las funciones y características inherentes al tipo de producto identificado, sin atribuirle valores numéricos ni compatibilidades específicas que no estén confirmadas.
- Por ejemplo, si los datos identifican un balun de video, puedes describir su función de adaptar/transmitir señal de video CCTV mediante par trenzado o cable UTP. No afirmes distancia máxima, resolución, formatos compatibles ni alimentación pasiva/activa sin confirmación.
- No inventes valores, funciones ajenas al tipo de producto, compatibilidades, certificaciones, protección ni contenido del empaque.
- No rellenes la lista con frases genéricas de venta como "alta calidad", "fácil instalación" o "excelente rendimiento".
- No repitas información ni incluyas el nombre, marca o modelo como característica por sí solos.
- Si solo puedes sustentar características funcionales del tipo de producto, devuelve esas características en vez de una negativa o una explicación.
- Escribe cada característica en una línea, en MAYÚSCULAS y con el formato "ATRIBUTO: VALOR".

Devuelve únicamente la lista, sin título, introducción, negativas ni explicaciones.`

    try {
      const completion = await aiClient.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "Identifica el tipo de producto y devuelve características técnicas específicas o funciones inherentes a ese tipo, una por línea. No te niegues cuando puedas describir funciones propias de la categoría; no inventes especificaciones.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        ...(usesGptOss
          ? { max_completion_tokens: 1024, reasoning_effort: "low" as const }
          : { max_tokens: 300 }),
      })

      const content = completion.choices[0]?.message?.content?.trim()
      if (!content) {
        throw new AiDomainError(
          "EMPTY_FEATURE_RESPONSE",
          "El proveedor de IA no devolvió características. Intenta nuevamente.",
        )
      }

      // Procesar la respuesta para extraer las características
      const features = content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => {
          // Limpiar viñetas o números al inicio
          return line.replace(/^[-•*]\s*|^\d+\.\s*/, '').toUpperCase()
        })
        .filter(feature => feature.length > 3)
        .slice(0, 8) // Máximo 8 características

      return { features }
    } catch (error) {
      logger.error('Error suggesting product features:', error)
      if (error instanceof AiDomainError) throw error
      if (error instanceof Error && /timed out|timeout/i.test(error.message)) {
        throw new AiDomainError(
          "AI_TIMEOUT",
          "El servicio de IA tardó demasiado en responder. Intenta nuevamente.",
        )
      }
      throw error
    }
  }

}
