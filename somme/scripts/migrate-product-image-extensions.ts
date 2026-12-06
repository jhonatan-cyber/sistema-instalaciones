import fs from "node:fs"
import path from "node:path"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const productsDir = path.join(process.cwd(), "public", "img", "products")
const shouldApply = process.argv.includes("--apply")

function buildAvailableWebpSet() {
  const set = new Set<string>()
  if (!fs.existsSync(productsDir)) return set
  const entries = fs.readdirSync(productsDir, { withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isFile()) continue
    if (!entry.name.toLowerCase().endsWith(".webp")) continue
    set.add(entry.name.toLowerCase())
  }
  return set
}

const availableWebp = buildAvailableWebpSet()

function toWebpIfExists(value: string | null): string | null {
  if (!value) return value

  const patterns = [
    /(\/img\/products\/)([^/?#]+?)\.(png|jpe?g)(\?[^#]*)?(#.*)?$/i,
    /(\/api\/uploads\/files\/products\/)([^/?#]+?)\.(png|jpe?g)(\?[^#]*)?(#.*)?$/i,
  ]

  for (const pattern of patterns) {
    const match = value.match(pattern)
    if (!match) continue

    const prefix = match[1]
    const baseName = match[2]
    const search = match[4] ?? ""
    const hash = match[5] ?? ""
    const webpFile = `${baseName}.webp`.toLowerCase()

    if (!availableWebp.has(webpFile)) {
      return value
    }

    return `${value.replace(pattern, `${prefix}${baseName}.webp${search}${hash}`)}`
  }

  return value
}

function mapPhotos(photos: string[]) {
  let changed = false
  const next = photos.map((photo) => {
    const rewritten = toWebpIfExists(photo)
    if (rewritten !== photo) changed = true
    return rewritten ?? photo
  })
  return { changed, next }
}

async function run() {
  let updates = 0

  const products = await prisma.product.findMany({
    select: { id: true, photo: true, photos: true },
  })

  for (const product of products) {
    const nextPhoto = toWebpIfExists(product.photo)
    const photosResult = mapPhotos(product.photos ?? [])
    const changed = nextPhoto !== product.photo || photosResult.changed
    if (!changed) continue

    updates++
    if (shouldApply) {
      await prisma.product.update({
        where: { id: product.id },
        data: { photo: nextPhoto, photos: photosResult.next },
      })
    }
  }

  const catalogs = await prisma.productCatalog.findMany({
    select: { id: true, photo: true, photos: true },
  })

  for (const catalog of catalogs) {
    const nextPhoto = toWebpIfExists(catalog.photo)
    const photosResult = mapPhotos(catalog.photos ?? [])
    const changed = nextPhoto !== catalog.photo || photosResult.changed
    if (!changed) continue

    updates++
    if (shouldApply) {
      await prisma.productCatalog.update({
        where: { id: catalog.id },
        data: { photo: nextPhoto, photos: photosResult.next },
      })
    }
  }

  const orderItems = await prisma.storeOrderItem.findMany({
    select: { id: true, productPhoto: true },
  })

  for (const item of orderItems) {
    const nextPhoto = toWebpIfExists(item.productPhoto)
    if (nextPhoto === item.productPhoto) continue
    updates++
    if (shouldApply) {
      await prisma.storeOrderItem.update({
        where: { id: item.id },
        data: { productPhoto: nextPhoto },
      })
    }
  }

  try {
    const requestItems = await prisma.storeQuotationRequestItem.findMany({
      select: { id: true, productPhoto: true },
    })

    for (const item of requestItems) {
      const nextPhoto = toWebpIfExists(item.productPhoto)
      if (nextPhoto === item.productPhoto) continue
      updates++
      if (shouldApply) {
        await prisma.storeQuotationRequestItem.update({
          where: { id: item.id },
          data: { productPhoto: nextPhoto },
        })
      }
    }
  } catch (error) {
    console.warn("Aviso: se omite storeQuotationRequestItem por desajuste de esquema.", error)
  }

  try {
    const imageSources = await prisma.productImageSource.findMany({
      select: { id: true, importedPath: true },
    })

    for (const source of imageSources) {
      const nextPath = toWebpIfExists(source.importedPath)
      if (nextPath === source.importedPath || !nextPath) continue
      updates++
      if (shouldApply) {
        await prisma.productImageSource.update({
          where: { id: source.id },
          data: { importedPath: nextPath },
        })
      }
    }
  } catch (error) {
    console.warn("Aviso: se omite productImageSource por desajuste de esquema.", error)
  }

  console.log(
    shouldApply
      ? `Migracion aplicada. Registros actualizados: ${updates}`
      : `Dry run completado. Registros a actualizar: ${updates}. Usa --apply para aplicar.`,
  )
}

run()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
