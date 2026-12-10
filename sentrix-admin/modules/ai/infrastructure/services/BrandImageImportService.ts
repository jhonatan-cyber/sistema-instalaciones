/**
 * BrandImageImportService - AI-powered brand image import
 * Migrated from lib/server/brand-image-import.ts
 */
import crypto from "crypto"
import sharp from "sharp"
import { sanitizeUploadName, saveUploadBuffer } from "@/lib/server/upload-storage"

type BrandImageImportCandidate = {
  imageUrl: string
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

  const contentType = response.headers.get("content-type")?.split(";")[0]?.trim() ?? ""
  if (!contentType.startsWith("image/")) {
    throw new Error("Tipo de contenido no soportado")
  }

  const inputBuffer = Buffer.from(await response.arrayBuffer())
  const optimizedBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer()

  return {
    buffer: optimizedBuffer,
    hash: crypto.createHash("sha256").update(optimizedBuffer).digest("hex"),
  }
}

export async function importBrandImages(input: {
  brandName: string
  candidates: BrandImageImportCandidate[]
  limit?: number
}) {
  const imported: string[] = []
  const skipped: { url: string; reason: string }[] = []
  const seenHashes = new Set<string>()
  const seenUrls = new Set<string>()
  const limit = input.limit ?? input.candidates.length

  for (const candidate of input.candidates) {
    if (imported.length >= limit) break
    if (seenUrls.has(candidate.imageUrl)) continue
    seenUrls.add(candidate.imageUrl)

    try {
      const downloaded = await downloadOptimizedImage(candidate.imageUrl)
      if (seenHashes.has(downloaded.hash)) {
        skipped.push({ url: candidate.imageUrl, reason: "Imagen duplicada" })
        continue
      }

      const saved = await saveUploadBuffer({
        buffer: downloaded.buffer,
        bucket: "brands",
        extension: "webp",
        prefix: sanitizeUploadName(input.brandName),
      })

      seenHashes.add(downloaded.hash)
      imported.push(saved.publicPath)
    } catch (error) {
      skipped.push({
        url: candidate.imageUrl,
        reason: error instanceof Error ? error.message : "No se pudo importar",
      })
    }
  }

  return {
    imported,
    skipped,
  }
}
