"use client"

import { useState, useCallback, useEffect, useRef, useSyncExternalStore } from "react"
import Link from "next/link"
import Image from "next/image"
import useEmblaCarousel from "embla-carousel-react"
import { Check, Clock3, ShoppingCart, Tag } from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import { useCartStore } from "@/lib/store/cart-store"
import { formatPrice } from "@/lib/utils"
import type { Product } from "@/lib/types"

function getSaleDeadlineLabel(dateValue: string | null | undefined) {
  if (!dateValue) return "Oferta sin fecha límite visible"

  const target = new Date(dateValue)
  const now = new Date()
  const diffMs = target.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return "Termina hoy"
  if (diffDays === 1) return "Termina mañana"
  if (diffDays <= 6) return `${diffDays} días restantes`

  return `Vigente hasta ${target.toLocaleDateString("es-BO", {
    day: "numeric",
    month: "short",
  })}`
}

function getSavings(product: Product) {
  if (!product.originalPrice || product.originalPrice <= product.price) return 0
  return product.originalPrice - product.price
}

function getProductImages(product: Product) {
  const values = [product.image_url, ...(product.images ?? [])]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.trim())
    .filter(Boolean)
  return Array.from(new Set(values))
}

export function PromotionProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem)
  const { toast } = useToast()
  const [justAdded, setJustAdded] = useState(false)

  const images = getProductImages(product)
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false })
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasMultiple = images.length > 1

  const subscribeToSlides = useCallback((onStoreChange: () => void) => {
    if (!emblaApi) return () => {}
    emblaApi.on("select", onStoreChange)
    return () => emblaApi.off("select", onStoreChange)
  }, [emblaApi])
  const getActiveIndex = useCallback(() => emblaApi?.selectedScrollSnap() ?? 0, [emblaApi])
  const activeIndex = useSyncExternalStore(subscribeToSlides, getActiveIndex, () => 0)

  function startSlide() {
    if (!hasMultiple || !emblaApi) return
    stopSlide()
    intervalRef.current = setInterval(() => {
      emblaApi.scrollNext()
    }, 3000)
  }

  const stopSlide = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    emblaApi?.scrollTo(0)
  }, [emblaApi])

  useEffect(() => () => stopSlide(), [stopSlide])
  const savings = getSavings(product)
  const deadline = getSaleDeadlineLabel(product.saleEndDate)
  const outOfStock = product.stock <= 0

  const handleAddToCart = () => {
    if (outOfStock) {
      toast({
        title: "Producto agotado",
        description: "Este producto no tiene stock disponible por ahora.",
        variant: "destructive",
      })
      return
    }

    addItem(product)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1800)
    toast({
      title: "Agregado al carrito",
      description: product.name,
    })
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40">
      <Link
        href={`/product/${encodeURIComponent(product.id)}`}
        scroll
        className="relative block aspect-[4/3] overflow-hidden bg-muted"
        onMouseEnter={startSlide}
        onMouseLeave={stopSlide}
      >
        {images.length > 0 ? (
          <div ref={emblaRef} className="h-full w-full">
            <div className="flex h-full touch-pan-y">
              {images.map((src, i) => (
                <div
                  key={src}
                  className="relative h-full w-full min-w-0 shrink-0 grow-0 basis-full"
                >
                  <Image
                    src={src}
                    alt={`${product.name} ${i + 1}`}
                    fill
                    className="object-cover"
                    unoptimized
                    priority={i === 0}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {hasMultiple && (
          <div className="absolute bottom-2 right-2 flex gap-1 z-10">
            {images.slice(0, 5).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  emblaApi?.scrollTo(i)
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === activeIndex ? "w-3 bg-white" : "w-1.5 bg-white/50"
                }`}
                aria-label={`Ver imagen ${i + 1} de ${images.length}`}
              />
            ))}
          </div>
        )}
        <div className="absolute left-3 top-3 rounded-md bg-amber-100 px-2.5 py-1.5 text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
          <p className="text-xs font-black">-{product.discountPercent ?? 0}%</p>
        </div>
        <div className="absolute right-3 top-3 rounded-md border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
          {product.category ?? "Oferta"}
        </div>
        {outOfStock ? (
          <div className="absolute left-3 bottom-3 rounded-md bg-destructive px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-destructive-foreground">
            Agotado
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {product.brand ?? "Selección SENTRIX"}
            </p>
            <Link href={`/product/${encodeURIComponent(product.id)}`} scroll>
              <h3 className="mt-2 line-clamp-2 text-lg font-black leading-tight text-foreground transition-colors group-hover:text-primary">
                {product.name}
              </h3>
            </Link>
          </div>
          {product.brandLogo ? (
            <div className="rounded-md border border-border bg-white px-2 py-1.5">
              <Image
                src={product.brandLogo}
                alt={product.brand ?? "Marca"}
                width={58}
                height={22}
                className="h-5 w-auto object-contain"
                unoptimized
              />
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            <Tag className="h-3.5 w-3.5" />
            Ahorras {formatPrice(savings || 0)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" />
            {deadline}
          </span>
        </div>

        <div className="mt-6">
          {product.originalPrice ? (
            <p className="text-sm text-neutral-400 line-through">{formatPrice(product.originalPrice)}</p>
          ) : null}
          <p className="text-2xl font-black text-foreground">{formatPrice(product.price)}</p>
        </div>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock}
            className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition ${
              outOfStock
                ? "cursor-not-allowed bg-neutral-400/80 text-white/90"
                : justAdded
                ? "bg-emerald-700 text-white"
                : "bg-primary text-primary-foreground hover:opacity-90"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Agregado
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" />
                {outOfStock ? "Agotado" : "Agregar al carrito"}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  )
}


