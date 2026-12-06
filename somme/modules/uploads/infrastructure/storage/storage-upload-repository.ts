import fs from "node:fs"
import path from "node:path"
import {
  getUploadsRoot,
  resolveStoredUploadPath,
  saveOptimizedImage,
  saveOptimizedProductImage,
} from "@/lib/server/upload-storage"
import { getR2PublicUrl, isR2StorageEnabled, listR2Objects } from "@/lib/server/r2-storage"
import type { UploadRepository } from "../../application/ports/upload-repository"

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg", ".avif"])

const bucketToDirectory: Record<"brands" | "products" | "slides" | "ads", string[]> = {
  brands: ["public", "img", "brands"],
  products: ["public", "img", "products"],
  slides: ["public", "img", "slide"],
  ads: ["public", "img", "ads"],
}

export class StorageUploadRepository implements UploadRepository {
  async saveBrandLogo(file: File) {
    const saved = await saveOptimizedImage({
      file,
      bucket: "brands",
      prefix: "brand",
      maxSizeMb: 5,
    })
    return { filename: saved.filename, publicPath: saved.publicPath }
  }

  async saveInstallationWarranty(input: {
    file: File
    type?: string | null
    clientName?: string | null
    installationId?: string | null
  }) {
    const saved = await saveOptimizedImage({
      file: input.file,
      bucket: "warranties",
      prefix: `garantia-instalacion-${input.clientName || input.installationId || input.type || "sin-cliente"}`,
      maxSizeMb: 5,
    })
    return { filename: saved.filename, publicPath: saved.publicPath }
  }

  async saveProductPhoto(file: File) {
    const saved = await saveOptimizedProductImage({
      file,
      maxSizeMb: 8,
    })
    return { filename: saved.filename, publicPath: saved.publicPath }
  }

  async listPublicAssets(bucket: "products" | "brands" | "slides" | "ads") {
    let remoteAssets: { name: string; path: string }[] = []

    if (isR2StorageEnabled()) {
      const prefix = bucket === "slides" ? "slide/" : `${bucket}/`
      const keys = await listR2Objects(prefix)
      remoteAssets = keys
        .filter((key) => IMAGE_EXTENSIONS.has(path.extname(key).toLowerCase()))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((key) => ({
          name: path.basename(key),
          path: getR2PublicUrl(key),
        }))
    }

    const targetDir = path.join(process.cwd(), ...bucketToDirectory[bucket])
    await fs.promises.mkdir(targetDir, { recursive: true })

    const storage = getUploadsRoot()

    const entries = await fs.promises.readdir(targetDir, { withFileTypes: true })
    const localAssets = entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((fileName) => IMAGE_EXTENSIONS.has(path.extname(fileName).toLowerCase()))
      .map((fileName) => ({
        name: fileName,
        path: storage.isPublicDir
          ? `/${bucketToDirectory[bucket].slice(1).join("/")}/${fileName}`
          : `/api/uploads/files/${bucket}/${fileName}`,
      }))

    return [...remoteAssets, ...localAssets].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true }),
    )
  }

  async resolveStoredFile(path: string[]) {
    return resolveStoredUploadPath(path)
  }
}
