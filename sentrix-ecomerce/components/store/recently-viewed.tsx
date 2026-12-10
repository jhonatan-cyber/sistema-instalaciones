"use client"

import Link from "next/link"
import { ArrowRight, Clock, History } from "lucide-react"
import { ProductSlider } from "@/components/store/product-slider"
import { useRecentlyViewedStore } from "@/lib/store/recently-viewed"
import { useIsMounted } from "@/hooks/use-is-mounted"
import type { Product } from "@/lib/types"

type RecentItem = ReturnType<typeof useRecentlyViewedStore.getState>["items"][number]

// Reescribe URLs con localhost/127.0.0.1/IP privada a la IP configurada (client-side)
function rewriteClientImageUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const uploadsBase = process.env.NEXT_PUBLIC_UPLOADS_URL?.trim()
  if (!uploadsBase) return url
  const PRIVATE_RE = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?\//
  return url.replace(PRIVATE_RE, `${uploadsBase.replace(/\/+$/, "")}/`)
}

function toProduct(item: RecentItem): Product {
  return {
    id: item.id,
    name: item.name,
    price: item.price,
    image_url: rewriteClientImageUrl(item.image_url),
    stock: item.stock ?? 0,
    category: item.category ?? null,
    description: null,
    images: [],
    originalPrice: null,
    discountPercent: null,
    onSale: false,
    saleEndDate: null,
    minimumStock: 999,
    brand: null,
    brandId: null,
    brandLogo: null,
    createdAt: null,
  }
}

export function RecentlyViewed() {
  const isMounted = useIsMounted()
  const items = useRecentlyViewedStore((state) => state.items)

  if (!isMounted) return null

  const products = items.map(toProduct)

  if (items.length === 0) {
    return (
      <section>
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card px-5 py-4">
          <History className="h-5 w-5 shrink-0 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm font-bold text-foreground">
              Aún no has visto productos
            </p>
            <p className="text-xs text-muted-foreground">
              Explora el catálogo y los productos que visites aparecerán aquí.
            </p>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Explorar <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Vistos recientemente
            </h2>
            <p className="text-xs text-muted-foreground">
              {items.length} {items.length === 1 ? "producto visitado" : "productos visitados"}
            </p>
          </div>
        </div>
        <Link
          href="/catalog"
          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          Ver todo <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <ProductSlider products={products} category="Vistos recientemente" showDots showViewButton={false} />
    </section>
  )
}
