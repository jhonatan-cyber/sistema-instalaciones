import {
  isPlainObject,
  toBoolean,
  toNumber,
  toText,
  toTextArray,
} from "./api-normalizers"
import { rewriteImageUrl } from "./api-image-urls"
import type { Product, ProductBranchStock } from "./types"

function getCategory(value: unknown): string | null {
  if (typeof value === "string") {
    return toText(value)
  }

  if (value && typeof value === "object") {
    const category = value as Record<string, unknown>
    return toText(category.name ?? category.label ?? category.title)
  }

  return null
}

function getBrandName(value: unknown): string | null {
  if (typeof value === "string") {
    return toText(value)
  }

  if (value && typeof value === "object") {
    const brand = value as Record<string, unknown>
    return toText(brand.name ?? brand.label ?? brand.title)
  }

  return null
}

function normalizeBranchStocks(
  value: unknown,
): ProductBranchStock[] | undefined {
  if (!Array.isArray(value)) return undefined

  const rows = value
    .map((item): ProductBranchStock | null => {
      if (!isPlainObject(item)) return null
      const branchId = toText(
        item.branchId ??
          item.branch_id ??
          item.id ??
          item.code ??
          item.branchCode,
      )
      const branchName = toText(
        item.branchName ??
          item.branch_name ??
          item.name ??
          item.label ??
          item.title,
      )
      const stock = toNumber(
        item.stock ??
          item.availableStock ??
          item.available_stock ??
          item.qty ??
          item.quantity,
      )

      if (!branchName || stock === null) return null

      return {
        branchId: branchId ?? branchName,
        branchName,
        branchType:
          toText(item.branchType ?? item.branch_type ?? item.type) ===
          "warehouse"
            ? "warehouse"
            : toText(item.branchType ?? item.branch_type ?? item.type) ===
                "branch"
              ? "branch"
              : "unknown",
        stock,
      }
    })
    .filter((row): row is ProductBranchStock => row !== null)

  return rows.length > 0 ? rows : undefined
}

function normalizeProductRecord(rawProduct: unknown): Product | null {
  if (!isPlainObject(rawProduct)) {
    return null
  }

  const id = toText(
    rawProduct.id ??
      rawProduct.code ??
      rawProduct.product_id ??
      rawProduct.productId,
  )
  const name = toText(rawProduct.name ?? rawProduct.title)
  const installerPrice = toNumber(
    rawProduct.installerPrice ?? rawProduct.installer_price,
  )
  const salePrice = toNumber(rawProduct.salePrice ?? rawProduct.sale_price)
  const receivedPrice = toNumber(rawProduct.price)
  const price = installerPrice ?? salePrice ?? receivedPrice
  const stock = toNumber(
    rawProduct.stock ?? rawProduct.availableStock ?? rawProduct.available_stock,
  )
  const compatibleProductsValue =
    rawProduct.compatibleProducts ?? rawProduct.compatible_products

  if (!id || !name || price === null || stock === null) {
    return null
  }

  const brandId = toText(rawProduct.brandId ?? rawProduct.brand_id) ?? null

  return {
    id,
    code: toText(
      rawProduct.code ?? rawProduct.productCode ?? rawProduct.product_code,
    ),
    sku: toText(
      rawProduct.sku ??
        rawProduct.SKU ??
        rawProduct.code ??
        rawProduct.productCode ??
        rawProduct.product_code,
    ),
    name,
    model: toText(
      rawProduct.model ?? rawProduct.productModel ?? rawProduct.product_model,
    ),
    description: toText(rawProduct.description),
    compatibleProducts: Array.isArray(compatibleProductsValue)
      ? compatibleProductsValue
          .map(normalizeProductRecord)
          .filter((product): product is Product => product !== null)
      : undefined,
    price,
    originalPrice:
      toNumber(rawProduct.originalPrice ?? rawProduct.original_price) ?? null,
    discountPercent:
      toNumber(rawProduct.discountPercent ?? rawProduct.discount_percent) ??
      null,
    onSale: toBoolean(rawProduct.onSale ?? rawProduct.on_sale) ?? false,
    saleEndDate:
      toText(rawProduct.saleEndDate ?? rawProduct.sale_end_date) ?? null,
    nextArrivalDate:
      toText(
        rawProduct.nextArrivalDate ??
          rawProduct.next_arrival_date ??
          rawProduct.nextRestockDate ??
          rawProduct.next_restock_date ??
          rawProduct.eta ??
          rawProduct.arrivalDate ??
          rawProduct.arrival_date,
      ) ?? null,
    createdAt:
      toText(
        rawProduct.createdAt ??
          rawProduct.created_at ??
          rawProduct.created ??
          rawProduct.dateCreated ??
          rawProduct.date_created ??
          rawProduct.publishedAt ??
          rawProduct.published_at,
      ) ?? null,
    image_url: rewriteImageUrl(
      toText(
        rawProduct.image_url ??
          rawProduct.imageUrl ??
          rawProduct.photo ??
          rawProduct.image,
      ),
    ),
    images: [
      ...new Set(
        (toTextArray(rawProduct.images ?? rawProduct.photos) ?? [])
          .map((img) => rewriteImageUrl(img))
          .filter((image): image is string => Boolean(image)),
      ),
    ],
    stock,
    branchStocks:
      normalizeBranchStocks(rawProduct.branchStocks) ??
      normalizeBranchStocks(rawProduct.branch_stocks) ??
      normalizeBranchStocks(rawProduct.stockByBranch) ??
      normalizeBranchStocks(rawProduct.stock_by_branch) ??
      normalizeBranchStocks(rawProduct.branches),
    minimumStock:
      toNumber(rawProduct.minimumStock ?? rawProduct.minimum_stock) ?? 0,
    category:
      getCategory(rawProduct.category) ??
      toText(rawProduct.categoryName ?? rawProduct.category_name),
    categoryId: toText(rawProduct.categoryId ?? rawProduct.category_id) ?? null,
    subcategoryId:
      toText(rawProduct.subcategoryId ?? rawProduct.subcategory_id) ?? null,
    brand:
      getBrandName(rawProduct.brand) ??
      toText(rawProduct.brandName ?? rawProduct.brand_name) ??
      null,
    brandId,
    brandLogo:
      rewriteImageUrl(toText(rawProduct.brandLogo ?? rawProduct.brand_image)) ??
      null,
    resolution: toText(rawProduct.resolution) || undefined,
    night_vision: toBoolean(rawProduct.night_vision ?? rawProduct.nightVision),
    weather_resistance:
      toText(rawProduct.weather_resistance ?? rawProduct.weatherResistance) ||
      undefined,
    field_of_view:
      toText(rawProduct.field_of_view ?? rawProduct.fieldOfView) || undefined,
    storage_capacity:
      toText(rawProduct.storage_capacity ?? rawProduct.storageCapacity) ||
      undefined,
    connectivity: toTextArray(rawProduct.connectivity) || undefined,
    sensor_type:
      toText(rawProduct.sensor_type ?? rawProduct.sensorType) || undefined,
    lens_focal_length:
      toText(rawProduct.lens_focal_length ?? rawProduct.lensFocalLength) ||
      undefined,
    power_consumption:
      toText(rawProduct.power_consumption ?? rawProduct.powerConsumption) ||
      undefined,
    operating_temperature:
      toText(
        rawProduct.operating_temperature ?? rawProduct.operatingTemperature,
      ) || undefined,
  }
}

export function normalizeProduct(rawProduct: unknown): Product | null {
  return normalizeProductRecord(rawProduct)
}
