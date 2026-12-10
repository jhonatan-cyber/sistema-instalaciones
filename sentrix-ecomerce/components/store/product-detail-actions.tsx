"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowRight, Check, ShoppingCart } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useCartStore } from "@/lib/store/cart-store"
import { useRecentlyViewedStore } from "@/lib/store/recently-viewed"
import type { Product } from "@/lib/types"

export function ProductDetailActions({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem)
  const addRecentlyViewed = useRecentlyViewedStore((state) => state.addItem)
  const { toast } = useToast()
  const [justAdded, setJustAdded] = useState(false)
  const [showSticky, setShowSticky] = useState(false)
  const purchaseActionsRef = useRef<HTMLDivElement>(null)
  const outOfStock = product.stock <= 0

  useEffect(() => {
    addRecentlyViewed({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      stock: product.stock,
      category: product.category,
    })
  }, [product.id, product.name, product.price, product.image_url, product.stock, product.category, addRecentlyViewed])

  useEffect(() => {
    const target = purchaseActionsRef.current
    if (!target || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      setShowSticky(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 0))
    }, { threshold: 0.1 })

    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  const handleAddToCart = () => {
    if (outOfStock) {
      toast({
        title: "Producto agotado",
        description: "Este producto no tiene stock disponible por ahora.",
        variant: "destructive",
      })
      return
    }

    const added = addItem(product)
    if (!added) {
      toast({
        title: "Stock máximo alcanzado",
        description: `Ya agregaste todo el stock disponible de ${product.name}.`,
        variant: "destructive",
      })
      return
    }

    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1800)
    toast({
      title: "Agregado al carrito",
      description: product.name,
    })
  }

  return (
    <>
      <div ref={purchaseActionsRef} className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button
          data-tour="add-to-cart"
          type="button"
          onClick={handleAddToCart}
          disabled={outOfStock}
          className={`col-span-2 inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition sm:col-span-1 sm:h-12 sm:gap-2 sm:px-5 sm:text-sm ${
            outOfStock
              ? "cursor-not-allowed bg-neutral-400/80 text-white/90"
              : justAdded
              ? "bg-emerald-700 text-white"
              : "bg-primary text-primary-foreground hover:opacity-90"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              Agregado
            </>
          ) : (
            <>
              <ShoppingCart className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              {outOfStock ? "Agotado" : "Agregar al carrito"}
            </>
          )}
        </button>

        <Link
          href="/cart"
          className="inline-flex h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-border bg-background px-2 text-xs font-semibold text-foreground transition hover:bg-muted/60 sm:h-12 sm:gap-2 sm:px-5 sm:text-sm"
        >
          <ShoppingCart className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          Carrito
        </Link>

        <Link
          href="/catalog"
          className="inline-flex h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-border bg-background px-2 text-xs font-semibold text-muted-foreground transition hover:text-primary sm:h-12 sm:gap-2 sm:px-5 sm:text-sm"
        >
          Explorar
          <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
        </Link>
      </div>

      {showSticky && (
        <div
          role="region"
          aria-label="Compra rápida"
          className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[65] mx-auto flex max-w-5xl items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 shadow-[0_8px_32px_rgba(20,30,35,0.18)] sm:inset-x-5 sm:gap-5 sm:px-5 lg:bottom-5"
        >
          <div className="min-w-0 flex-1">
            <p className="hidden text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:block">
              Compra rápida
            </p>
            <p className="truncate text-xs font-semibold text-foreground sm:mt-0.5 sm:text-sm">{product.name}</p>
            <p className="mt-0.5 text-sm font-bold text-primary sm:text-base">
              BOB {product.price.toLocaleString("es-BO")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock}
            aria-label={outOfStock ? "Producto agotado" : `Agregar ${product.name} al carrito`}
            className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition sm:h-11 sm:px-5 sm:text-sm ${
              outOfStock
                ? "cursor-not-allowed bg-muted text-muted-foreground"
                : justAdded
                ? "bg-emerald-700 text-white"
                : "bg-primary text-primary-foreground hover:opacity-90"
            }`}
          >
            {justAdded ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            <span className="hidden min-[380px]:inline">{justAdded ? "Agregado" : outOfStock ? "Agotado" : "Agregar"}</span>
          </button>
        </div>
      )}
    </>
  )
}
