/**
 * ProductImageImportService - AI-powered product image import
 * Migrated from lib/server/product-image-import.ts
 */
import crypto from "crypto"
import path from "path"
import sharp from "sharp"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
import { normalizeProductPhotos } from "@/modules/products-catalog/domain/services/CatalogSyncService"
import { sanitizeUploadName, saveUploadBuffer } from "@/lib/server/upload-storage"

type ImageImportCandidate = {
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

function getContentTypeFromUrl(url: string) {
  const extension = path.extname(new URL(url).pathname).toLowerCase()
  switch (extension) {
    case ".png":
      return "image/png"
    case ".jpg":
    case ".jpeg":
      return "image/jpeg"
    case ".webp":
      return "image/webp"
    case ".svg":
      return "image/svg+xml"
    default:
      return null
  }
}

async function downloadOptimizedImage(url: string) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0",
      referer: new URL(url).origin,
    },
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const contentTypeHeader = response.headers.get("content-type")?.split(";")[0]?.trim() ?? ""
  const contentType = contentTypeHeader || getContentTypeFromUrl(url)
  if (!contentType?.startsWith("image/")) {
    throw new Error("Tipo de contenido no soportado")
  }

  const inputBuffer = Buffer.from(await response.arrayBuffer())
  const optimizedBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer()

  return {
    buffer: optimizedBuffer,
    hash: crypto.createHash("sha256").update(optimizedBuffer).digest("hex"),
  }
}

export async function importProductImages(input: {
  productName: string
  candidates: ImageImportCandidate[]
  productCatalogId?: string | null
  existingPhotos?: string[]
  existingPrimaryPhoto?: string | null
  limit?: number
}) {
  const imported: string[] = []
  const skipped: { url: string; reason: string }[] = []
  const seenHashes = new Set<string>()
  const seenUrls = new Set<string>()
  const limit = input.limit ?? input.candidates.length

  const prismaAny = prisma as unknown as {
    productImageSource: {
      findMany(args: {
        where: { productCatalogId: string };
        select: { imageHash: true };
      }): Promise<Array<{ imageHash: string | null }>>;
      createMany(args: { data: Array<Record<string, unknown>>; skipDuplicates?: boolean }): Prisma.PrismaPromise<unknown>;
    };
  }

  const existingHashRows = input.productCatalogId
    ? await prismaAny.productImageSource.findMany({
        where: { productCatalogId: input.productCatalogId },
        select: { imageHash: true },
      })
    : []

  const existingHashes = new Set(
    existingHashRows
      .map((row: { imageHash: string | null }) => row.imageHash)
      .filter((value: string | null): value is string => typeof value === "string" && value.length > 0),
  )

  const persistedSources: Array<Record<string, unknown>> = []

  for (const candidate of input.candidates) {
    if (imported.length >= limit) break
    if (seenUrls.has(candidate.imageUrl)) continue
    seenUrls.add(candidate.imageUrl)

    try {
      const downloaded = await downloadOptimizedImage(candidate.imageUrl)
      if (seenHashes.has(downloaded.hash) || existingHashes.has(downloaded.hash)) {
        skipped.push({ url: candidate.imageUrl, reason: "Imagen duplicada" })
        continue
      }

      const saved = await saveUploadBuffer({
        buffer: downloaded.buffer,
        bucket: "products",
        extension: "webp",
        prefix: sanitizeUploadName(input.productName),
      })

      seenHashes.add(downloaded.hash)
      imported.push(saved.publicPath)

      if (input.productCatalogId) {
        persistedSources.push({
          productCatalogId: input.productCatalogId,
          originalUrl: candidate.imageUrl,
          importedPath: saved.publicPath,
          sourcePage: candidate.sourcePage ?? null,
          sourceDomain: candidate.sourceDomain ?? null,
          query: candidate.query ?? null,
          title: candidate.title ?? null,
          trustScore: candidate.trustScore ?? 0,
          qualityScore: candidate.qualityScore ?? 0,
          relevanceScore: candidate.relevanceScore ?? 0,
          totalScore: candidate.totalScore ?? 0,
          imageHash: downloaded.hash,
          notes: "imported",
        })
      }
    } catch (error) {
      skipped.push({
        url: candidate.imageUrl,
        reason: error instanceof Error ? error.message : "No se pudo importar",
      })
    }
  }

  if (input.productCatalogId && imported.length > 0) {
    const existingPhotos = input.existingPhotos ?? []
    const normalized = normalizeProductPhotos(
      input.existingPrimaryPhoto ?? null,
      [...existingPhotos, ...imported],
    )

    await prisma.$transaction([
      prisma.productCatalog.update({
        where: { id: input.productCatalogId },
        data: {
          photo: normalized.photo,
          photos: normalized.photos,
        },
      }),
      prisma.product.updateMany({
        where: { catalogProductId: input.productCatalogId },
        data: {
          photo: normalized.photo,
          photos: normalized.photos,
        },
      }),
      ...(persistedSources.length > 0
        ? [
            prismaAny.productImageSource.createMany({
              data: persistedSources,
              skipDuplicates: true,
            }),
          ]
        : []),
    ])
  }

  return {
    imported,
    skipped,
  }
}
