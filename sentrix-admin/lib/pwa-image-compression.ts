import { logger } from "@/lib/server/logger"
import { compressImageLazy } from "@/lib/lazy-image-compression"

const IMAGE_COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  fileType: "image/webp" as const,
}

interface ImageCompressionStats {
  originalSize: number
  compressedSize: number
  compressionRatio: number
  method: string
  success: boolean
}

export async function compressPWAImage(
  file: File,
  enabled: boolean,
  recordStats: (url: string, stats: ImageCompressionStats) => void,
): Promise<File> {
  if (!enabled) return file
  if (!file) throw new Error("🗜️ [COMPRESSION] File es requerido")

  try {
    const compressedFile = await compressImageLazy(file, IMAGE_COMPRESSION_OPTIONS)
    const originalSize = file.size
    const compressedSize = compressedFile.size
    const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100

    recordStats(file.name, {
      originalSize,
      compressedSize,
      compressionRatio,
      method: "WebP",
      success: true,
    })

    return compressedFile
  } catch (error) {
    logger.error("🗜️ [COMPRESSION] Error comprimiendo imagen:", error)
    return file
  }
}