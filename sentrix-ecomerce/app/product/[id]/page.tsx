import Link from "next/link"
import Image from "next/image"
import { AlertTriangle, ArrowLeft, CalendarDays, Camera, CheckCircle2, Headphones, PackageSearch, ShieldCheck, Tag, Truck, XCircle } from "lucide-react"
import { ProductDetailActions } from "@/components/store/product-detail-actions"
import { ProductBranchStockTable } from "@/components/store/product-branch-stock-table"
import { ProductDescriptionText } from "@/components/store/product-description-text"
import { ProductGallery } from "@/components/store/product-gallery"
import { SuggestedProductCard } from "@/components/store/suggested-product-card"
import { RecentlyViewed } from "@/components/store/recently-viewed"
import { StoreHeader } from "@/components/store/header"
import { StoreFooter } from "@/components/store/footer"
import { getProductById } from "@/lib/api"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sommetechnology.com"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const lookup = await getProductById(id)
  const product = lookup.ok ? lookup.product : null
  if (!product) {
    return { title: "Producto no encontrado" }
  }
  const title = `${product.name} | SENTRIX`
  const description = product.description
    ? product.description.slice(0, 160)
    : `${product.name} - ${product.category ?? "Cámaras de seguridad"}. BOB ${product.price.toLocaleString("es-BO")}`
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/product/${encodeURIComponent(id)}`,
      type: "website",
      images: product.image_url
        ? [{ url: new URL(product.image_url, SITE_URL).toString(), width: 1200, height: 630 }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.image_url ? [new URL(product.image_url, SITE_URL).toString()] : [],
    },
    alternates: { canonical: `/product/${encodeURIComponent(id)}` },
  }
}

function formatPrice(price: number) {
  return `BOB ${price.toLocaleString("es-BO")}`
}

function formatDateLabel(value: string | null | undefined) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function ProductDetailFallback({ message }: { message: string }) {
  return (
    <div className="store-surface min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="container mx-auto flex min-h-[calc(100vh-180px)] items-center px-4 py-16">
        <div className="mx-auto w-full max-w-lg rounded-xl border border-border bg-card p-6 sm:p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <PackageSearch className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-foreground">No pudimos abrir este producto</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{message}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/catalog" className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
              <ArrowLeft className="h-4 w-4" />
              Volver al catálogo
            </Link>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  )
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params
  const lookup = await getProductById(resolvedParams.id)
  const product = lookup.ok ? lookup.product : null

  if (!product) {
    return (
      <ProductDetailFallback
        message={lookup.error ?? "La API pública no devolvió un producto válido."}
      />
    )
  }

  const hasManagedCompatibility = (product.compatibleProducts?.length ?? 0) > 0
  let suggestedProducts = product.compatibleProducts?.slice(0, 6) ?? []

  if (!hasManagedCompatibility) {
    // Keep the existing category/brand suggestions as a fallback until compatibility is curated.
    const { getProducts } = await import("@/lib/api")
    const [categoryLookup, brandLookup] = await Promise.all([
      product.categoryId
        ? getProducts({ categoryId: product.categoryId, limit: 24 })
        : Promise.resolve({ ok: false, products: [] as import("@/lib/types").Product[], error: null, sourceUrl: "" }),
      product.brandId
        ? getProducts({ brandId: product.brandId, limit: 24 })
        : Promise.resolve({ ok: false, products: [] as import("@/lib/types").Product[], error: null, sourceUrl: "" }),
    ])

    const categoryProducts = categoryLookup.ok
      ? categoryLookup.products.filter((suggestion) => suggestion.id !== product.id)
      : []
    const brandProducts = brandLookup.ok
      ? brandLookup.products.filter(
          (suggestion) => suggestion.id !== product.id && !categoryProducts.some(({ id }) => id === suggestion.id),
        )
      : []

    suggestedProducts = [
      ...categoryProducts.slice(0, 6),
      ...brandProducts.slice(0, Math.max(0, 6 - categoryProducts.length)),
    ].slice(0, 6)
  }

  const hasSpecs =
    product.night_vision !== undefined ||
    product.resolution ||
    (product.connectivity && product.connectivity.length > 0) ||
    product.weather_resistance ||
    product.field_of_view

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description?.slice(0, 200) ?? undefined,
    image: product.image_url ?? undefined,
    sku: product.code ?? undefined,
    mpn: product.code ?? undefined,
    brand: product.brand
      ? { "@type": "Brand", name: product.brand }
      : undefined,
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/product/${encodeURIComponent(product.id)}`,
      priceCurrency: "BOB",
      price: product.price,
      priceValidUntil: product.saleEndDate ?? undefined,
      availability: product.stock > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  }

  return (
    <div className="store-surface min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <StoreHeader />

      <main className="container mx-auto overflow-x-hidden px-4 py-6 sm:py-10">
        {/* Back nav */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Catálogo
          </Link>
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-muted/60 sm:px-4 sm:text-sm"
          >
            Ver carrito
          </Link>
        </div>

        {/* Main grid â€” stacked on mobile, side by side on lg */}
        <div className="grid gap-6 overflow-x-hidden lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">

          {/* Gallery - sin contenedor card */}
          <div className="overflow-hidden">
            <ProductGallery
              name={product.name}
              imageUrl={product.image_url}
              images={product.images}
            />
          </div>

          {/* Info column â€” gap on mobile */}
          <div data-tour="product-info" className="flex flex-col gap-4 pt-2 lg:pt-0">

            {/* Main info card */}
            <div className="product-info-card w-full rounded-xl border border-border bg-card p-4 sm:p-6">
              {/* Category + brand â€” solo categoría arriba */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  {product.category || "Producto"}
                </span>
              </div>

              {/* Name */}
              <h1 className="mt-2 text-lg font-black leading-tight tracking-tight text-foreground sm:text-2xl md:text-3xl">
                {product.name}
              </h1>

              {/* Description */}
              {product.description && (
                <ProductDescriptionText text={product.description} />
              )}

              {/* Brand logo â€” debajo de la descripción, más grande */}
              {product.brandLogo ? (
                <div className="mt-3 flex justify-end">
                  <div className="inline-flex items-center overflow-hidden rounded-lg border border-border/60 bg-white px-3 py-2">
                    <Image
                      src={product.brandLogo}
                      alt={product.brand || "Marca"}
                      width={80}
                      height={32}
                      className="h-7 w-auto object-contain sm:h-8"
                      unoptimized
                    />
                  </div>
                </div>
              ) : product.brand ? (
                <p className="mt-2 text-right text-xs font-semibold text-muted-foreground">
                  {product.brand}
                </p>
              ) : null}

              <div className="mt-4 divide-y divide-border border-y border-border text-xs">
                <div className="flex items-start justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                    <Camera className="h-3.5 w-3.5 shrink-0" />
                    <p className="font-semibold uppercase">Modelo</p>
                  </div>
                  <p className="min-w-0 text-right font-semibold text-foreground break-words">
                    {product.model ? product.model.toUpperCase() : "No disponible"}
                  </p>
                </div>
                <div className="flex items-start justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                    <Tag className="h-3.5 w-3.5 shrink-0" />
                    <p className="font-semibold uppercase">Código / SKU</p>
                  </div>
                  <p className="min-w-0 text-right font-semibold text-foreground break-words">
                    {product.sku || product.code || "No disponible"}
                  </p>
                </div>
                <div className="flex items-start justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    <p className="font-semibold uppercase">Próxima llegada</p>
                  </div>
                  <p className="min-w-0 text-right font-semibold text-foreground break-words">
                    {formatDateLabel(product.nextArrivalDate) || "Sin fecha confirmada"}
                  </p>
                </div>
              </div>

              {/* Price */}
              <div className="mt-4 border-t border-border pt-4">
                {product.onSale ? (
                  <>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                        Precio oferta
                      </p>
                      {product.discountPercent && (
                        <span className="rounded-md bg-amber-100 px-2 py-px text-xs font-semibold text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
                          -{product.discountPercent}%
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-col gap-0.5">
                      {product.originalPrice && product.originalPrice > product.price && (
                        <p className="text-sm font-semibold text-muted-foreground line-through">
                          Antes {formatPrice(product.originalPrice)}
                        </p>
                      )}
                      <p className="text-2xl font-semibold text-foreground sm:text-3xl">
                        Ahora {formatPrice(product.price)}
                      </p>
                    </div>
                    {product.saleEndDate && formatDateLabel(product.saleEndDate) && (
                      <p className="mt-1.5 text-xs font-semibold text-muted-foreground">
                        Oferta válida hasta {formatDateLabel(product.saleEndDate)}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Precio
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-foreground sm:text-3xl">
                      {formatPrice(product.price)}
                    </p>
                  </>
                )}

                {/* Stock indicator */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {product.stock > 0 ? (
                    product.stock >= 10 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        En stock · {product.stock} unidades
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-3 w-3" />
                        Pocas unidades · {product.stock} disponibles
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
                      <XCircle className="h-3 w-3" />
                      Agotado
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <ProductDetailActions product={product} />
              <ProductBranchStockTable product={product} />
            </div>

            {/* Specs + support â€” side by side on sm, stacked on xs */}
            <div className="grid gap-4 sm:grid-cols-2">
              {hasSpecs && (
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">
                    Ficha rápida
                  </p>
                  <div className="mt-3 space-y-2.5 text-sm">
                    {product.resolution && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Resolución</span>
                        <span className="font-semibold">{product.resolution}</span>
                      </div>
                    )}
                    {product.night_vision !== undefined && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Visión nocturna</span>
                        <span className="font-semibold">{product.night_vision ? "Sí" : "No"}</span>
                      </div>
                    )}
                    {product.connectivity && product.connectivity.length > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Conectividad</span>
                        <span className="font-semibold">{product.connectivity.join(", ")}</span>
                      </div>
                    )}
                    {product.weather_resistance && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Resistencia</span>
                        <span className="font-semibold">{product.weather_resistance}</span>
                      </div>
                    )}
                    {product.field_of_view && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Campo visual</span>
                        <span className="font-semibold">{product.field_of_view}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div role="group" aria-labelledby="purchase-backing-title" className="rounded-xl border border-border bg-card p-4">
                <p id="purchase-backing-title" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Compra con respaldo
                </p>
                <div className="mt-3 space-y-3">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">Garantía y soporte</p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">Asesoramiento técnico antes y después de tu compra.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">Envíos coordinados</p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">Coordinamos la entrega a todo el país.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">Ayuda para elegir</p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">Consulta compatibilidad y stock por sucursal.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Suggested Products */}
        {suggestedProducts.length > 0 && (
          <div className="mt-6 sm:mt-16">
            <div className="mb-4 flex items-center justify-between sm:mb-6">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                  {hasManagedCompatibility ? "Equipos compatibles" : "También puede servirte"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1 sm:text-sm">
                  {hasManagedCompatibility
                    ? "Compatibilidad definida para este equipo."
                    : `Más opciones de ${product.category || "esta categoría"}`}
                </p>
              </div>
              {!hasManagedCompatibility && product.categoryId && (
                <Link
                  href={`/catalog?category=${encodeURIComponent(product.categoryId)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:underline"
                >
                  Ver todos
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6">
              {suggestedProducts.map((suggestedProduct) => (
                <SuggestedProductCard key={suggestedProduct.id} product={suggestedProduct} />
              ))}
            </div>
          </div>
        )}
        {/* Recently Viewed */}
        <div className="mt-6 sm:mt-16">
          <RecentlyViewed />
        </div>
      </main>

      <StoreFooter />
    </div>
  )
}


