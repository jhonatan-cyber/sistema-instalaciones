import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Zap } from "lucide-react"

import { CatalogGrid } from "@/components/store/catalog-grid"
import { StoreFooter } from "@/components/store/footer"
import { StoreHeader } from "@/components/store/header"
import { getBrands, getProducts } from "@/lib/api"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Novedades | SENTRIX",
  description:
    "Explora los productos recien ingresados al sistema y descubre las ultimas incorporaciones del catalogo de SENTRIX.",
  alternates: { canonical: "/new-arrivals" },
  openGraph: {
    title: "Novedades | SENTRIX",
    description: "Productos recién ingresados al catálogo de SENTRIX.",
    url: "/new-arrivals",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Novedades | SENTRIX", description: "Productos recién ingresados al catálogo de SENTRIX." },
}

export default async function NewArrivalsPage() {
  const [catalog, brandsCatalog] = await Promise.all([getProducts({ limit: 1000 }), getBrands()])
  const products = catalog.ok ? catalog.products : []
  const brands = brandsCatalog.ok ? brandsCatalog.brands : []

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader categories={[]} brands={brands} />

      <main className="pb-16">
        <section className="container mx-auto px-4 pt-6 sm:pt-8">
          <div className="grid gap-6 border-b border-border pb-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
              <div>
                <h1 className="font-display max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-4xl">
                  Todas las novedades del catalogo en un solo lugar.
                </h1>
                <p className="mt-2 text-sm font-medium text-muted-foreground">Recien ingresados</p>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                  Esta pagina reune los productos mas recientes cargados al sistema para que el cliente vea rapido
                  nuevas referencias, nuevas marcas y equipos que acaban de entrar al portafolio.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/catalog"
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                  >
                    Explorar catalogo completo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/promotions"
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground transition hover:bg-secondary/80"
                  >
                    Ver ofertas activas
                    <Zap className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="text-sm font-medium text-muted-foreground">Novedades</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">{products.length}</p>
                <p className="mt-1 text-sm text-muted-foreground">productos ordenados por ingreso mas reciente</p>
              </div>
          </div>
        </section>

        <section className="container mx-auto px-4 pt-8">
          <div>
            <div className="mb-5 border-b border-border pb-4">
              <h2 className="text-xl font-semibold text-foreground sm:text-2xl">Productos recien ingresados al sistema</h2>
              <p className="mt-1 text-sm text-muted-foreground">Listado actualizado</p>
            </div>

            <CatalogGrid products={products} grouped={false} basePath="/new-arrivals" />
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  )
}
