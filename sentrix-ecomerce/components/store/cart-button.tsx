"use client"

import { useState } from "react"
import Link from "next/link"
import { Minus, Plus, ShoppingCart, ShoppingBag, Trash2 } from "lucide-react"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { StoreImage } from "@/components/store/store-image"
import { Button } from "@/components/ui/button"
import { useCartStore } from "@/lib/store/cart-store"
import { useIsMounted } from "@/hooks/use-is-mounted"

export function CartButton() {
  const isMounted = useIsMounted()
  const [isOpen, setIsOpen] = useState(false)
  const items = useCartStore((state) => state.items)
  const itemCount = useCartStore((state) => state.getItemCount())
  const total = useCartStore((state) => state.getTotal())
  const removeItem = useCartStore((state) => state.removeItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          aria-label={`Abrir carrito${isMounted && itemCount > 0 ? ` (${itemCount})` : ""}`}
          className="relative h-9 rounded-lg border-border/80 bg-card px-3 shadow-none transition hover:border-primary/40 hover:bg-muted md:h-10"
        >
          <ShoppingCart className="h-4 w-4" />
          <span className="hidden text-sm font-semibold sm:inline">Carrito</span>
          {isMounted && itemCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground md:h-6 md:min-w-6 md:px-1.5">
              {itemCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" data-testid="cart-drawer" className="store-surface z-[80] w-full gap-0 border-l border-border bg-background p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-5 py-5 text-left sm:px-6">
          <div className="flex items-start justify-between gap-4 pr-8">
            <div>
              <SheetTitle className="text-xl font-semibold tracking-tight">Tu carrito</SheetTitle>
              <SheetDescription className="mt-1">
                {itemCount === 0 ? "Aún no has añadido productos." : `${itemCount} artículo${itemCount === 1 ? "" : "s"} listo${itemCount === 1 ? "" : "s"} para revisar.`}
              </SheetDescription>
            </div>
            {itemCount > 0 && (
              <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {itemCount} {itemCount === 1 ? "producto" : "productos"}
              </span>
            )}
          </div>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Tu carrito está vacío</p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted-foreground">
                Explora el catálogo y guarda aquí los equipos que te interesan.
              </p>
            </div>
            <Button asChild className="mt-2 rounded-lg px-5">
              <SheetClose asChild>
                <Link href="/catalog">Ver catálogo</Link>
              </SheetClose>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-1 overflow-y-auto px-5 py-3 sm:px-6">
              {items.map((item) => (
                <article key={item.id} className="flex gap-3 border-b border-border/70 py-4 last:border-0">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted">
                    <StoreImage
                      src={item.image_url}
                      alt={item.name}
                      fill
                      className="object-cover"
                      fallbackText=""
                      showFallbackIcon={false}
                      fallbackClassName="bg-muted"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="line-clamp-2 text-sm font-semibold leading-5 text-foreground">{item.name}</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      BOB {item.price.toLocaleString("es-BO")}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="inline-flex h-8 items-center rounded-md border border-border/80">
                        <button
                          type="button"
                          aria-label={`Restar una unidad de ${item.name}`}
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center text-muted-foreground transition hover:text-foreground"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold" aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Sumar una unidad de ${item.name}`}
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="flex h-8 w-8 items-center justify-center text-muted-foreground transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-destructive"
                        aria-label={`Quitar ${item.name} del carrito`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Quitar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <SheetFooter className="border-t border-border bg-card px-5 py-5 sm:px-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="text-lg font-semibold text-foreground">BOB {total.toLocaleString("es-BO")}</span>
              </div>
              <Button
                asChild
                className="h-11 w-full rounded-lg text-sm font-semibold"
              >
                <SheetClose asChild>
                  <Link href="/checkout">Continuar al pago</Link>
                </SheetClose>
              </Button>
              <SheetClose asChild>
                <Link href="/catalog" className="pt-1 text-center text-sm font-medium text-muted-foreground transition hover:text-foreground">
                  Seguir comprando
                </Link>
              </SheetClose>
              <p className="pt-1 text-center text-xs leading-5 text-muted-foreground">
                Envíos coordinados y asesoramiento técnico disponibles.
              </p>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
