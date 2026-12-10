import Link from "next/link"
import { AlertCircle } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import type { Product, Brand } from "@/lib/types"
import { formatPrice } from "@/lib/utils"
import { ProductCardActions } from "@/components/store/product-card-actions"
import { ProductCardImage } from "@/components/store/product-card-image"
import { getBrandNameById } from "@/lib/api"

interface ProductCardProps {
  product: Product
  priority?: boolean
  onComparisonToggle?: (productId: string, checked: boolean) => void
  isComparisonEnabled?: boolean
  brands?: Brand[]
  isNew?: boolean
  /** Compatibilidad: ya no se usa, todas las cards ocultan "Ver producto". */
  showViewButton?: boolean
  /** Ocultar la marca / categoría en la card */
  showBrand?: boolean
  /** Versión compacta para contenedores angostos (ej. RecentlyViewed) */
  compact?: boolean
}

function getProductImages(product: Product) {
  const values = [product.image_url, ...(product.images ?? [])]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.trim())
    .filter(Boolean)
  return Array.from(new Set(values))
}

function formatStockLabel(product: Product): string {
  if (product.stock <= 0) {
    if (product.nextArrivalDate) {
      try {
        return `Próximo ingreso: ${new Date(product.nextArrivalDate).toLocaleDateString("es-BO")}`
      } catch {
        return "Sin stock"
      }
    }
    return "Sin stock"
  }
  return `${product.stock} en stock`
}

export function ProductCard({ 
  product, 
  priority = false,
  onComparisonToggle, 
  isComparisonEnabled = false,
  brands = [],
  isNew = false,
  showBrand = true,
  compact = false,
}: ProductCardProps) {
  const productImages = getProductImages(product)
  const inStock = product.stock > 0
  const lowStock = inStock && product.stock <= (product.minimumStock ?? 3)

  // Resolve brand logo: prefer product-level brandLogo, fallback to brands array lookup
  const resolvedBrandLogo = product.brandLogo
    ?? (brands && product.brandId
      ? brands.find((b) => b.id === product.brandId)?.logo ?? null
      : null)

  return (
    <article
      className={`
        group relative flex min-w-0 max-w-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card
        ${compact
          ? ""
          : "transition-colors duration-150 hover:border-primary/45"
        }
      `}
    >
      {/* Image */}
      <Link
        href={`/product/${encodeURIComponent(product.id)}`}
        scroll
        tabIndex={-1}
        aria-hidden="true"
        className="cursor-pointer"
      >
        <ProductCardImage
          images={productImages}
          name={product.name}
          priority={priority}
          brandLogo={resolvedBrandLogo}
          inStock={inStock}
          lowStock={lowStock}
          discountPercent={product.discountPercent}
          onSale={product.onSale}
          isNew={isNew}
        />
      </Link>

      {/* Content */}
      <div className={`flex min-w-0 flex-1 flex-col gap-1.5 ${compact ? "p-2" : "p-3.5"}`}>
        {/* Brand / category row */}
        {showBrand && (
          <div className="flex items-center gap-1.5">
            {isComparisonEnabled && onComparisonToggle && (
              <div className="rounded-md bg-white/95 p-1.5 shadow-sm backdrop-blur-sm">
                <Checkbox
                  checked={false}
                  onCheckedChange={(checked) => onComparisonToggle(product.id, checked as boolean)}
                  className="data-[state=checked]:bg-camera-accent data-[state=checked]:border-camera-accent"
                />
              </div>
            )}
            {!resolvedBrandLogo && brands && product.brandId && (
              <span className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {getBrandNameById(brands, product.brandId)}
              </span>
            )}
            {product.category && (
              <span className="truncate text-xs font-medium text-muted-foreground">
                {(!resolvedBrandLogo && brands && product.brandId) ? `· ${product.category}` : product.category}
              </span>
            )}
          </div>
        )}

        {/* Name */}
        <Link href={`/product/${encodeURIComponent(product.id)}`} scroll className="block min-w-0">
          <h3
            className="line-clamp-2 break-words text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
          >
            {product.name}
          </h3>
        </Link>

        {/* Price row */}
        <div className="mt-auto pt-0.5">
          {product.onSale && product.originalPrice && (
            <p className="text-xs font-semibold text-muted-foreground line-through">
              Antes {formatPrice(product.originalPrice)}
            </p>
          )}
          <p className={`break-words font-semibold tracking-tight text-foreground ${compact ? "text-xs" : "text-sm sm:text-base"}`}>
            {product.onSale ? "Ahora " : ""}{formatPrice(product.price)}
          </p>

          {inStock ? (
            <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {formatStockLabel(product)}
            </p>
          ) : (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <AlertCircle className="h-3 w-3 shrink-0" />
              {formatStockLabel(product)}
            </p>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className={`flex flex-nowrap items-center justify-between gap-2 border-t border-border/60 ${compact ? "px-1.5 py-1.5" : "px-3 py-2.5"}`}>
        <ProductCardActions product={product} />
      </div>
    </article>
  )
}

