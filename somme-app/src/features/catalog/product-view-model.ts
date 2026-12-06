import type { MobileProduct } from "../../types/mobile"
import { getApiBaseUrl } from "../../lib/api-client"

export function getProductCategoryLabel(category: MobileProduct["category"]): string {
  if (typeof category === "string") return category
  return category?.name ?? "Sin categoría"
}

export function formatProductRegistrationDate(value: string | null | undefined): string {
  if (!value) return "No disponible"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "No disponible"

  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "America/La_Paz",
  }).format(date)
}

export function getProductBrandLabel(brand: MobileProduct["brand"]): string | null {
  if (typeof brand === "string") return brand.trim() || null
  return brand?.name.trim() || null
}

export function getProductPhotoUri(product: Pick<MobileProduct, "photo" | "photos">): string | null {
  const photo = product.photo?.trim() || product.photos?.find((value) => value.trim().length > 0)?.trim()
  if (!photo) return null
  if (/^(https?:|data:image\/)/i.test(photo)) return photo

  const baseUrl = getApiBaseUrl()
  return baseUrl ? `${baseUrl}/${photo.replace(/^\/+/, "")}` : null
}

export function getProductPhotoUris(product: Pick<MobileProduct, "photo" | "photos">): string[] {
  const photos = [product.photo, ...(product.photos ?? [])]
    .map((photo) => photo?.trim())
    .filter((photo): photo is string => Boolean(photo))
    .map((photo) => getProductPhotoUri({ photo }))

  return [...new Set(photos.filter((photo): photo is string => photo !== null))]
}