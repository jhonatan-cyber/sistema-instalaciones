"use client"

import { useEffect, useCallback, useRef, useSyncExternalStore } from "react"
import Link from "next/link"
import Image from "next/image"
import useEmblaCarousel from "embla-carousel-react"
import { ArrowRight, Clock } from "lucide-react"
import { ProductCard } from "@/components/store/product-card"
import { StoreImage } from "@/components/store/store-image"
import type { Product } from "@/lib/types"

function formatPrice(price: number) {
  return `BOB ${price.toLocaleString("es-BO")}`
}

function formatExpiry(dateStr: string): { label: string; urgent: boolean } {
  const date = new Date(dateStr)
  const now = new Date()
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return { label: "Vence hoy", urgent: true }
  if (diffDays === 1) return { label: "Vence mañana", urgent: true }
  if (diffDays <= 3) return { label: `${diffDays} días restantes`, urgent: true }
  if (diffDays <= 7) return { label: `${diffDays} días`, urgent: false }
  return {
    label: date.toLocaleDateString("es-BO", { day: "numeric", month: "short" }),
    urgent: false,
  }
}

function HeroCard({ product }: { product: Product }) {
  const images = [product.image_url, ...(product.images ?? [])]
    .filter((img): img is string => Boolean(img))

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true })
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasMultiple = images.length > 1

  const subscribeToSlides = useCallback((onStoreChange: () => void) => {
    if (!emblaApi) return () => {}
    emblaApi.on("select", onStoreChange)
    return () => emblaApi.off("select", onStoreChange)
  }, [emblaApi])
  const getActiveIndex = useCallback(() => emblaApi?.selectedScrollSnap() ?? 0, [emblaApi])
  const activeIndex = useSyncExternalStore(subscribeToSlides, getActiveIndex, () => 0)

  useEffect(() => {
    if (!hasMultiple || !emblaApi) return
    intervalRef.current = setInterval(() => {
      emblaApi.scrollNext()
    }, 4000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [hasMultiple, emblaApi])

  const expiry = product.saleEndDate ? formatExpiry(product.saleEndDate) : null

  return (
    <Link
      href={`/product/${encodeURIComponent(product.id)}`}
      scroll
      className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/30 sm:flex-col lg:flex-row"
    >
      <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-muted/50 lg:aspect-auto lg:h-[320px] lg:w-[46%]">
        {images.length > 0 ? (
          <div ref={emblaRef} className="h-full w-full">
            <div className="flex h-full touch-pan-y">
              {images.map((src, i) => (
                <div
                  key={`${product.id}-${i}`}
                  className="relative h-full w-full min-w-0 shrink-0 grow-0 basis-full"
                >
                  <StoreImage
                    src={src}
                    alt={product.name}
                    fill
                    className="object-contain p-8 sm:p-10"
                    unoptimized
                    priority={i === 0}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <StoreImage src={null} alt={product.name} fill className="object-contain p-8 sm:p-10" />
        )}

        {product.discountPercent ? (
          <span className="absolute left-3 top-3 rounded-sm bg-neutral-900 px-2.5 py-1.5 text-sm font-semibold text-white sm:left-4 sm:top-4">
            -{product.discountPercent}%
          </span>
        ) : null}

        {product.brandLogo && (
          <div className="absolute right-3 top-3 overflow-hidden rounded bg-white p-2 sm:right-4 sm:top-4">
            <Image
              src={product.brandLogo}
              alt={product.brand || "Marca"}
              width={64}
              height={24}
              className="h-4 w-auto object-contain"
              unoptimized
            />
          </div>
        )}

        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-background/80 px-2 py-1 sm:bottom-4">
            {images.slice(0, 5).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  emblaApi?.scrollTo(i)
                }}
                className={`h-1.5 rounded-full transition-all ${
                  i === activeIndex ? "w-4 bg-foreground" : "w-1.5 bg-muted-foreground/50"
                }`}
                aria-label={`Ver imagen ${i + 1} de ${images.length}`}
              />
            ))}
          </div>
        )}

      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center p-5 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {product.category && (
            <p className="text-xs font-medium text-muted-foreground">
              {product.category}
            </p>
          )}
          {product.brand && (
            <p className="text-xs font-medium text-muted-foreground">{product.brand}</p>
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl lg:text-3xl">
          {product.name}
        </h3>

        <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
      </div>

        {product.originalPrice && (
          <p className="mt-1 text-sm font-medium text-primary">
            Ahorras {formatPrice(product.originalPrice - product.price)}
          </p>
        )}

        {expiry && (
          <p className={`mt-4 inline-flex w-fit items-center gap-1.5 text-xs font-medium ${
            expiry.urgent ? "text-rose-700 dark:text-rose-400" : "text-muted-foreground"
          }`}>
            <Clock className="h-3.5 w-3.5" />
            {expiry.label}
          </p>
        )}

        <span className="mt-6 inline-flex w-fit items-center gap-2 border-b border-primary pb-1 text-sm font-semibold text-primary">
          Ver oferta <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
        </div>
    </Link>
  )
}

export function OnSaleSection({ products }: { products: Product[] }) {
  const onSaleProducts = products.filter((p) => p.onSale).slice(0, 7)

  if (onSaleProducts.length === 0) return null

  const [hero, ...rest] = [...onSaleProducts].sort(
    (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)
  )

  if (!hero) return null

  return (
    <section data-tour="on-sale" id="ofertas" className="container mx-auto px-4 pt-10">
      {/* Header */}
      <div className="mb-5 flex items-end justify-between border-b border-border pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Precios especiales
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Ofertas
          </h2>
        </div>
        <Link
          href="/promotions"
          className="hidden items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground sm:flex"
        >
          Ver todas <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 auto-rows-auto gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-2 sm:col-span-2">
          <HeroCard product={hero} />
        </div>
        {rest.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {/* Mobile CTA */}
      <div className="mt-4 sm:hidden">
        <Link
          href="/promotions"
          className="flex items-center justify-center gap-2 border-t border-border py-3 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          Ver todas las ofertas <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}


