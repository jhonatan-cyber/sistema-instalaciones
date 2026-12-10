"use client"

import { useState } from "react"
import { ShoppingCart, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useCartStore } from "@/lib/store/cart-store"
import type { Product } from "@/lib/types"

export function ProductCardActions({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem)
  const { toast } = useToast()
  const [justAdded, setJustAdded] = useState(false)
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
    setTimeout(() => setJustAdded(false), 1500)
    toast({
      title: "Agregado al carrito",
      description: product.name,
    })
  }

  return (
    <button
      type="button"
      onClick={handleAddToCart}
      disabled={outOfStock}
      aria-label={`Agregar ${product.name} al carrito`}
      title={outOfStock ? "Agotado (sin stock)" : "Agregar al carrito"}
      className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition duration-200 ${
        outOfStock
          ? "cursor-not-allowed bg-neutral-400/80 text-white/90"
          : justAdded
            ? "cursor-pointer bg-emerald-700 text-white hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            : "cursor-pointer bg-primary text-primary-foreground hover:-translate-y-0.5 hover:bg-emerald-700 hover:text-white active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      }`}
    >
      {justAdded ? (
        <>
          <Check className="h-4 w-4 flex-shrink-0" />
          <span className="hidden sm:inline">Ok</span>
        </>
      ) : (
        <>
          <ShoppingCart className="h-4 w-4 flex-shrink-0" />
          <span className="hidden sm:inline">{outOfStock ? "Agotado" : "Agregar"}</span>
        </>
      )}
    </button>
  )
}
