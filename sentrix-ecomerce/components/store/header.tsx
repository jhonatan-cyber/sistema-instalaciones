"use client"

import Link from "next/link"
import Image from "next/image"
import { BadgePercent, Headphones, LayoutGrid, ShieldCheck, Store, Truck } from "lucide-react"
import { CartButton } from "./cart-button"
import { SearchPopover } from "./search-popover"
import { ThemeToggle } from "./theme-toggle"
import { TourIconButton } from "@/components/tour"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Category } from "@/lib/types"
import type { StoreNavigationCategory } from "@/lib/store-navigation"

export function StoreHeader({}: {
  currentSearch?: string
  categories?: (StoreNavigationCategory | Category)[]
  brands?: { id: string; name: string; logo: string | null }[]
}) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background">
      <div className="border-b border-border bg-secondary text-secondary-foreground">
        <div className="container mx-auto flex min-h-8 items-center justify-between gap-3 px-4 py-1.5 text-xs md:min-h-9 md:py-0">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2">
              <Truck className="h-3 w-3 text-primary" />
              Envíos coordinados a todo el país
            </span>
            <span className="hidden items-center gap-2 md:inline-flex">
              <ShieldCheck className="h-3 w-3 text-primary" />
              Garantía y soporte especializado
            </span>
          </div>
          <div className="hidden items-center gap-3 text-muted-foreground md:flex">
            <span className="inline-flex items-center gap-2">
              <Headphones className="h-3 w-3 text-primary" />
              Asesoramiento técnico
            </span>
            <span className="hidden items-center gap-2 md:inline-flex">
              <BadgePercent className="h-3 w-3 text-primary" />
              Promociones semanales
            </span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 py-2 md:px-4 md:py-2.5">
        <div className="grid items-center gap-2 max-lg:grid-cols-[auto_1fr_auto] lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-6">
          {/* Logo — imagen siempre visible, texto solo en desktop */}
          <Link href="/" data-tour="header-logo" className="flex items-center gap-3 transition hover:opacity-90">
            <Image
              src="/logo.webp"
              alt="SENTRIX"
              width={40}
              height={40}
              className="h-8 w-8 shrink-0 rounded-lg bg-black object-contain transition lg:h-10 lg:w-10"
              unoptimized
            />
            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-base font-bold tracking-tight text-foreground sm:text-xl">
                SENTRIX
              </p>
              <p className="hidden text-xs text-muted-foreground xl:block">
                Seguridad electrónica
              </p>
            </div>
          </Link>

          {/* Search — mobile: entre logo y theme, desktop: columna central */}
          <div className="overflow-hidden rounded-lg border border-border bg-card lg:hidden">
            <SearchPopover variant="compact" />
          </div>
          <div data-tour="search-bar" className="hidden lg:block">
            <SearchPopover />
          </div>

          {/* Theme toggle — mobile solitario a la derecha */}
          <div className="flex items-center justify-end gap-2 lg:hidden">
            <CartButton />
            <ThemeToggle />
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center justify-end gap-3 lg:flex">
            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Link
                  href="/promotions"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <BadgePercent className="h-3.5 w-3.5" />
                  Ofertas
                </Link>
              </TooltipTrigger>
              <TooltipContent side="bottom">Ver ofertas y promociones</TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Link
                  href="/categories"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Categorias
                </Link>
              </TooltipTrigger>
              <TooltipContent side="bottom">Ver todas las categorias</TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Link
                  href="/brands"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <Store className="h-3.5 w-3.5" />
                  Marcas
                </Link>
              </TooltipTrigger>
              <TooltipContent side="bottom">Explorar marcas</TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <span>
                  <TourIconButton page="home" className="text-muted-foreground hover:text-foreground" />
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">Tour interactivo</TooltipContent>
            </Tooltip>

            <ThemeToggle />

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <div data-tour="cart-button">
                  <CartButton />
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom">Ver carrito</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </header>
  )
}
