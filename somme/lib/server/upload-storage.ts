import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

import sharp from "sharp"
import {
  deleteR2Object,
  getR2PublicUrl,
  isR2StorageEnabled,
  uploadR2Object,
} from "@/lib/server/r2-storage"

const MIME_EXTENSIONS = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/webp", "webp"],
  ["image/svg+xml", "svg"],
  ["image/avif", "avif"],
  ["image/gif", "gif"],
  ["image/heic", "heic"],
  ["image/heif", "heif"],
])

const CONTENT_TYPES = new Map([
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".avif", "image/avif"],
  [".gif", "image/gif"],
  [".heic", "image/heic"],
  [".heif", "image/heif"],
])

export type UploadBucket = "products" | "warranties" | "brands" | "ads" | "storefront"

export function getUploadsRoot() {
  return {
    root: path.join(process.cwd(), "public", "img"),
    isPublicDir: false,
  }
}

export function sanitizeUploadName(value: string | null | undefined) {
  return (value || "file")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "file"
}

export function getUploadExtension(file: File) {
  const byMime = MIME_EXTENSIONS.get(file.type)
  if (byMime) return byMime

  const originalName = sanitizeUploadName(file.name)
  const extension = path.extname(originalName).replace(".", "").toLowerCase()
  return extension || "bin"
}

export function assertImageUpload(file: File, options: { maxSizeMb?: number } = {}) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("No file provided")
  }

  const normalizedType = (file.type || "").toLowerCase()
  const extension = path.extname(sanitizeUploadName(file.name)).toLowerCase()
  const allowedByExtension = new Set([
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".svg",
    ".avif",
    ".gif",
    ".heic",
    ".heif",
  ])
  const isImageByMime = normalizedType.startsWith("image/")
  const isAllowedByKnownMime = MIME_EXTENSIONS.has(normalizedType)
  const isAllowedByExtension = allowedByExtension.has(extension)

  if (!isImageByMime && !isAllowedByKnownMime && !isAllowedByExtension) {
    throw new Error("El archivo debe ser una imagen válida (PNG, JPG, WEBP, SVG, AVIF, GIF o HEIC)")
  }

  const maxSize = (options.maxSizeMb ?? 5) * 1024 * 1024
  if (file.size > maxSize) {
    throw new Error(`El archivo debe ser menor a ${options.maxSizeMb ?? 5}MB`)
  }
}

export async function saveUploadFile(input: {
  file: File
  bucket: UploadBucket
  prefix?: string
  maxSizeMb?: number
}) {
  assertImageUpload(input.file, { maxSizeMb: input.maxSizeMb })

  const extension = getUploadExtension(input.file)
  const prefix = input.prefix ? `${sanitizeUploadName(input.prefix)}-` : ""
  const filename = `${prefix}${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${extension}`
  const contentType = input.file.type || CONTENT_TYPES.get(`.${extension}`) || "application/octet-stream"

  return saveUploadBuffer({
    buffer: Buffer.from(await input.file.arrayBuffer()),
    bucket: input.bucket,
    extension,
    prefix: input.prefix,
    filename,
    contentType,
  })
}

export async function saveOptimizedImage(input: {
  file: File
  bucket: UploadBucket
  prefix?: string
  maxSizeMb?: number
}) {
  assertImageUpload(input.file, { maxSizeMb: input.maxSizeMb })

  if (input.file.type === "image/svg+xml") {
    return saveUploadFile({
      file: input.file,
      bucket: input.bucket,
      prefix: input.prefix,
      maxSizeMb: input.maxSizeMb,
    })
  }

  const buffer = Buffer.from(await input.file.arrayBuffer())
  const optimizedBuffer = await sharp(buffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer()

  return saveUploadBuffer({
    buffer: optimizedBuffer,
    bucket: input.bucket,
    extension: "webp",
    prefix: input.prefix,
  })
}

export async function saveOptimizedAdBannerImage(input: {
  file: File
  prefix?: string
  maxSizeMb?: number
}) {
  assertImageUpload(input.file, { maxSizeMb: input.maxSizeMb })

  if (input.file.type === "image/svg+xml") {
    return saveUploadFile({
      file: input.file,
      bucket: "ads",
      prefix: input.prefix,
      maxSizeMb: input.maxSizeMb,
    })
  }

  const buffer = Buffer.from(await input.file.arrayBuffer())
  const optimizedBuffer = await sharp(buffer)
    .rotate()
    .resize({
      width: 2560,
      height: 1440,
      fit: "inside",
      withoutEnlargement: false,
    })
    .webp({ quality: 84 })
    .toBuffer()

  return saveUploadBuffer({
    buffer: optimizedBuffer,
    bucket: "ads",
    extension: "webp",
    prefix: input.prefix,
  })
}

export async function saveOptimizedProductImage(input: {
  file: File
  prefix?: string
  maxSizeMb?: number
}) {
  assertImageUpload(input.file, { maxSizeMb: input.maxSizeMb })

  if (input.file.type === "image/svg+xml") {
    return saveUploadFile({
      file: input.file,
      bucket: "products",
      prefix: input.prefix,
      maxSizeMb: input.maxSizeMb,
    })
  }

  const buffer = Buffer.from(await input.file.arrayBuffer())
  const optimizedBuffer = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({
      width: 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    // Avoid alpha/compositor artifacts on some Android GPUs
    .flatten({ background: "#ffffff" })
    .webp({
      quality: 76,
      alphaQuality: 100,
      effort: 4,
    })
    .toBuffer()

  return saveUploadBuffer({
    buffer: optimizedBuffer,
    bucket: "products",
    extension: "webp",
    prefix: input.prefix,
  })
}

export async function saveUploadBuffer(input: {
  buffer: Buffer
  bucket: UploadBucket
  extension: string
  prefix?: string
  filename?: string
  contentType?: string
}) {
  const storage = getUploadsRoot()
  const safeExtension = input.extension.replace(/^\./, "").toLowerCase() || "bin"
  const prefix = input.prefix ? `${sanitizeUploadName(input.prefix)}-` : ""
  const filename =
    input.filename ?? `${prefix}${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${safeExtension}`
  const key = `${input.bucket}/${filename}`
  const contentType = input.contentType ?? CONTENT_TYPES.get(`.${safeExtension}`) ?? "application/octet-stream"

  if (isR2StorageEnabled() && input.bucket !== "warranties") {
    await uploadR2Object({
      key,
      body: input.buffer,
      contentType,
    })

    return {
      filename,
      publicPath: getR2PublicUrl(key),
    }
  }

  const bucketDir = path.join(storage.root, input.bucket)
  const filePath = path.join(bucketDir, filename)

  await fs.promises.mkdir(bucketDir, { recursive: true })
  await fs.promises.writeFile(filePath, input.buffer)

  return {
    filename,
    filePath,
    publicPath: storage.isPublicDir
      ? `/img/${input.bucket}/${filename}`
      : `/api/uploads/files/${input.bucket}/${filename}`,
  }
}

export async function deleteStoredUpload(bucket: UploadBucket, filename: string) {
  const safeFilename = path.basename(filename)

  if (isR2StorageEnabled() && bucket !== "warranties") {
    return deleteR2Object(`${bucket}/${safeFilename}`)
  }

  const storage = getUploadsRoot()
  const bucketDir = path.resolve(storage.root, bucket)
  const filePath = path.resolve(bucketDir, safeFilename)
  if (!filePath.startsWith(bucketDir + path.sep)) {
    return false
  }

  try {
    await fs.promises.unlink(filePath)
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false
    }
    throw error
  }
}

export function resolveStoredUploadPath(parts: string[]) {
  const [bucket, filename] = parts
  const allowedBuckets: UploadBucket[] = ["products", "warranties", "brands", "ads", "storefront"]

  if (!bucket || !filename || !allowedBuckets.includes(bucket as UploadBucket)) {
    return null
  }

  const storage = getUploadsRoot()
  const safeFilename = path.basename(filename)
  const filePath = path.resolve(storage.root, bucket, safeFilename)
  const allowedRoot = path.resolve(storage.root, bucket)

  if (!filePath.startsWith(allowedRoot + path.sep)) {
    return null
  }

  return {
    filePath,
    contentType: CONTENT_TYPES.get(path.extname(safeFilename).toLowerCase()) ?? "application/octet-stream",
  }
}
