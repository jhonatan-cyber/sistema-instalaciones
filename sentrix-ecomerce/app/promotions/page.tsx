import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { StoreFooter } from "@/components/store/footer"
import { StoreHeader } from "@/components/store/header"
import { PromotionProductCard } from "@/components/store/promotion-product-card"
import { StoreImage } from "@/components/store/store-image"
import { getOnSaleProducts } from "@/lib/api"
import { formatPrice } from "@/lib/utils"
import type { Product } from "@/lib/types"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Ofertas y Promociones | SENTRIX",
  description:
    "Descubre descuentos activos, oportunidades por volumen y equipos destacados en promoción para proyectos de seguridad electrónica.",
  alternates: { canonical: "/promotions" },
  openGraph: {
    title: "Ofertas y Promociones | SENTRIX",
    description: "Descuentos activos, oportunidades por volumen y equipos destacados en promoción.",
    url: "/promotions",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Ofertas y Promociones | SENTRIX", description: "Descuentos activos, oportunidades por volumen y equipos destacados en promoción." },
}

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

function getPrimaryImage(product: Product) {
  return [product.image_url, ...(product.images ?? [])].find(Boolean) ?? null
}

function PromoHero({
  product,
  totalOnSale,
}: {
  product: Product
  totalOnSale: number
}) {
  const image = getPrimaryImage(product)
  const savings = getSavings(product)
  const deadline = getSaleDeadlineLabel(product.saleEndDate)

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
      <div className="grid gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-10">
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="font-display max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-4xl lg:text-5xl">
              Precios calientes para cerrar compras más rápido.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              Reunimos las mejores oportunidades visibles del catálogo en una sola página, con énfasis en stock real,
              ahorro inmediato y salidas rápidas hacia producto o cotización.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span>Semana de ofertas</span>
              <span>{totalOnSale} promociones activas</span>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 border-y border-border py-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Mayor descuento</dt>
              <dd className="mt-1 text-xl font-semibold text-foreground">-{product.discountPercent ?? 0}%</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Ahorro destacado</dt>
              <dd className="mt-1 text-xl font-semibold text-foreground">{formatPrice(savings || product.price)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Ventana activa</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">{deadline}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Link href={`/product/${encodeURIComponent(product.id)}`} scroll>
                Ver oferta principal
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex h-full flex-col">
          <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold leading-tight text-foreground">{product.name}</h2>
                <p className="mt-1 text-xs font-medium text-muted-foreground">Oferta protagonista</p>
              </div>
              {product.brandLogo ? (
                <div className="rounded-lg border border-border bg-white px-3 py-2">
                  <Image
                    src={product.brandLogo}
                    alt={product.brand ?? "Marca"}
                    width={80}
                    height={28}
                    className="h-6 w-auto object-contain"
                    unoptimized
                  />
                </div>
              ) : null}
          </div>

          <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-lg bg-muted">
              <StoreImage
                src={image}
                alt={product.name}
                fill
                className="object-contain"
                unoptimized
                fallbackText=""
                showFallbackIcon={false}
                fallbackClassName="bg-transparent"
              />
            <div className="absolute left-3 top-3 rounded-md bg-amber-100 px-2.5 py-1.5 text-sm font-semibold text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
              <p>Flash price</p>
              <p>-{product.discountPercent ?? 0}%</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
            <div>
              {product.originalPrice ? (
                <p className="text-sm text-muted-foreground line-through">{formatPrice(product.originalPrice)}</p>
              ) : null}
              <p className="text-2xl font-semibold text-foreground">{formatPrice(product.price)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium text-muted-foreground">Vigencia</p>
              <p className="mt-1 text-sm font-medium text-foreground">{deadline}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default async function PromotionsPage() {
  const saleCatalog = await getOnSaleProducts()
  const saleProducts = saleCatalog.ok
    ? saleCatalog.products.filter((product) => product.onSale)
    : []

  const sortedProducts = [...saleProducts].sort(
    (left, right) => (right.discountPercent ?? 0) - (left.discountPercent ?? 0),
  )
  const heroProduct = sortedProducts[0] ?? null
  const gridProducts = heroProduct ? sortedProducts.slice(1, 9) : sortedProducts.slice(0, 8)
  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />

      <main className="pb-16">
        <section className="container mx-auto px-4 pt-6 sm:pt-8">
          {heroProduct ? (
            <PromoHero product={heroProduct} totalOnSale={sortedProducts.length} />
          ) : (
            <section className="overflow-hidden rounded-xl border border-border bg-card px-6 py-10 text-center sm:px-10">
              <div className="mx-auto max-w-2xl">
                <h1 className="font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-4xl">
                  Estamos preparando la próxima ola de ofertas.
                </h1>
                <p className="mt-2 text-xs font-medium text-muted-foreground">Promociones</p>
                <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
                  Cuando activemos descuentos visibles en el catálogo, esta página se convertirá en el centro de campañas,
                  bundles y oportunidades para clientes finales y B2B.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Button asChild size="lg" className="rounded-lg bg-primary px-7 text-primary-foreground hover:opacity-90">
                    <Link href="/catalog">
                      Explorar catálogo
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </section>
          )}
        </section>

        <section className="container mx-auto px-4 pt-10">
          {gridProducts.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {gridProducts.map((product) => (
                <PromotionProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : heroProduct ? (
            <div className="rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm font-medium text-muted-foreground">
              La oferta principal está activa y pronto sumaremos más productos destacados aquí.
            </div>
          ) : null}
        </section>

      </main>

      <StoreFooter />
    </div>
  )
}



