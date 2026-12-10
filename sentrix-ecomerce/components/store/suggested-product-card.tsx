"use client"

import Link from "next/link"
import { Check, ShoppingCart } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useCartStore } from "@/lib/store/cart-store"
import { StoreImage } from "@/components/store/store-image"
import type { Product } from "@/lib/types"

function formatPrice(price: number) {
  return `BOB ${price.toLocaleString("es-BO")}`
}

function getPrimaryImage(product: Product) {
  const values = [product.image_url, ...(product.images ?? [])]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.trim())
    .filter(Boolean)

  return Array.from(new Set(values))[0] ?? null
}

export function SuggestedProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem)
  const { toast } = useToast()
  const [added, setAdded] = useState(false)
  const outOfStock = product.stock <= 0
  const image = getPrimaryImage(product)

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (outOfStock) {
      toast({
        title: "Producto agotado",
        description: "Este producto no tiene stock disponible por ahora.",
        variant: "destructive",
      })
      return
    }

    const addedToCart = addItem(product)
    if (!addedToCart) {
      toast({
        title: "Stock máximo alcanzado",
        description: `Ya agregaste todo el stock disponible de ${product.name}.`,
        variant: "destructive",
      })
      return
    }

    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
    toast({
      title: "Agregado al carrito",
      description: product.name,
    })
  }

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40">
      <Link
        href={`/product/${encodeURIComponent(product.id)}`}
        scroll
        className="block bg-muted"
        aria-label={`Ver ${product.name}`}
      >
        <div className="relative aspect-[4/3]">
          <StoreImage
            src={image}
            alt={product.name}
            fill
            unoptimized
            className="object-contain"
            fallbackText=""
            showFallbackIcon={false}
            fallbackClassName="bg-muted"
          />
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3">
        <div className="flex flex-wrap items-center gap-1">
          {product.brand && (
            <span className="max-w-full truncate text-xs font-semibold text-muted-foreground">
              {product.brand}
            </span>
          )}
          {outOfStock ? (
            <span className="rounded bg-destructive px-1.5 py-0.5 text-xs font-semibold uppercase text-destructive-foreground">
              Agotado
            </span>
          ) : product.onSale && product.discountPercent ? (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
              -{product.discountPercent}%
            </span>
          ) : null}
        </div>

        <Link
          href={`/product/${encodeURIComponent(product.id)}`}
          scroll
          className="block min-h-[2.5rem] overflow-hidden text-sm font-semibold leading-5 text-foreground"
        >
          {product.name}
        </Link>

        {product.onSale && product.originalPrice ? (
          <div className="flex min-w-0 flex-col">
            <span className="text-xs font-medium text-muted-foreground line-through">
              Antes {formatPrice(product.originalPrice)}
            </span>
            <p className="text-sm font-semibold text-foreground">
              Ahora {formatPrice(product.price)}
            </p>
          </div>
        ) : (
          <p className="text-sm font-semibold text-foreground">{formatPrice(product.price)}</p>
        )}

        <button
          type="button"
          onClick={handleAdd}
          disabled={outOfStock}
          aria-label={`Agregar ${product.name} al carrito`}
          className={`mt-auto inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
            outOfStock
              ? "cursor-not-allowed bg-neutral-400/80 text-white/90"
              : added
                ? "bg-emerald-700 text-white"
                : "bg-primary text-primary-foreground active:opacity-90"
          }`}
        >
          {added ? (
            <>
              <Check className="h-3 w-3" />
              Agregado
            </>
          ) : (
            <>
              <ShoppingCart className="h-3 w-3" />
              {outOfStock ? "Agotado" : "Agregar"}
            </>
          )}
        </button>
      </div>
    </article>
  )
}
