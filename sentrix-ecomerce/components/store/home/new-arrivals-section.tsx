import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { ProductCard } from "@/components/store/product-card"
import type { Product } from "@/lib/types"
import { getHomeNewArrivals } from "@/components/store/home/home-products"

export function NewArrivalsSection({ products }: { products: Product[] }) {
  const newProducts = getHomeNewArrivals(products)

  if (newProducts.length === 0) return null

  return (
    <section data-tour="new-arrivals" className="pt-8">
      {/* Header dentro del container */}
      <div className="container mx-auto px-4">
        <div className="mb-5 flex items-center justify-between border-b border-border/70 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Novedades</h2>
            <p className="mt-1 text-sm text-muted-foreground">Últimos productos agregados al catálogo</p>
          </div>
          <Link
            href="/new-arrivals"
            className="hidden items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary sm:inline-flex"
          >
            Ver todas las novedades
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Grid en desktop, scroll horizontal en móvil usando ancho completo */}
      <div className="hidden sm:container sm:mx-auto sm:px-4 sm:grid sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
        {newProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            showViewButton={false}
            showBrand={true}
          />
        ))}
      </div>

      {/* Solo visible en móvil: scroll horizontal que sale del container */}
      <div className="sm:hidden">
        <div
          className="flex gap-3 overflow-x-scroll pb-3 pl-4"
          style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
        >
          {newProducts.map((product) => (
            <div key={product.id} className="w-[42vw] shrink-0">
              <ProductCard
                product={product}
                showViewButton={false}
                showBrand={true}
              />
            </div>
          ))}
          {/* Padding derecho al final del scroll */}
          <div className="w-4 shrink-0" aria-hidden="true" />
        </div>
      </div>

      <div className="container mx-auto px-4">
        <Link
          href="/new-arrivals"
          className="mt-4 flex items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary sm:hidden"
        >
          Ver todas las novedades
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}

