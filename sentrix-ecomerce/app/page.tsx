import { readdir } from "node:fs/promises"
import path from "node:path"
import { Headphones, ShieldCheck, Truck } from "lucide-react"
import { getBrands, getCategories, getOnSaleProducts, getProducts, getSlides, getAds } from "@/lib/api"
import { buildFallbackCategories } from "@/lib/utils"
import { BrandsCarousel } from "@/components/store/home/brands-carousel"
import { CatalogStatusPage } from "@/components/store/home/catalog-status-page"
import { HeroBanner } from "@/components/store/home/hero-banner"
import { HeroSection } from "@/components/store/home/hero-section"
import { VideoHero } from "@/components/store/home/video-hero"
import { NewArrivalsSection } from "@/components/store/home/new-arrivals-section"
import { getCatalogShowcaseProducts } from "@/components/store/home/home-products"
import { OnSaleSection } from "@/components/store/home/on-sale-section"
import { PromoBanner } from "@/components/store/home/promo-banner"
import { RecentlyViewed } from "@/components/store/recently-viewed"
import { StoreFooter } from "@/components/store/footer"
import { StoreHeader } from "@/components/store/header"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Inicio",
  description:
    "Cámaras IP, kits de seguridad, grabadores NVR, video porteros y accesorios de videovigilancia. Asesoramiento técnico y envíos a todo el país.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "SENTRIX — Seguridad Electrónica",
    description:
      "Cámaras IP, kits de seguridad, grabadores NVR, video porteros y accesorios de videovigilancia.",
    url: "/",
    type: "website",
  },
}

export const revalidate = 120

// Slides locales (public/img/slide/): el dashboard perdió los uploads
// (sus /slides/*.webp dan 404), así que el hero vive del repo.
// Agregar/quitar un .webp cambia el carrusel sin tocar código.
// Si la carpeta queda vacía, se usa el backend como fallback.
async function getLocalSlides(): Promise<{ url: string; alt: string }[]> {
  try {
    const dir = path.join(process.cwd(), "public", "img", "slide")
    const files = (await readdir(dir))
      .filter((file) => /\.(webp|png|jpe?g|avif)$/i.test(file))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    return files.map((file, i) => ({ url: `/img/slide/${file}`, alt: `Slide ${i + 1}` }))
  } catch {
    return []
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const rawSearch = resolvedSearchParams?.search
  const rawCategory = resolvedSearchParams?.category
  const search = Array.isArray(rawSearch) ? rawSearch[0] ?? "" : rawSearch ?? ""
  const categoryId = Array.isArray(rawCategory) ? rawCategory[0] ?? "" : rawCategory ?? ""
  const normalizedSearch = search.trim()
  const normalizedCategoryId = categoryId.trim()

  // Home solo necesita vitrina (héroe + novedades): 100 en vez de 1000
  // para no bloquear el TTFB. El catálogo completo vive en /catalog.
  const [catalog, categoryCatalog, brandsCatalog, onSaleCatalog, slidesCatalog, adsCatalog, localSlides] = await Promise.all([
    getProducts({ search: normalizedSearch, categoryId: normalizedCategoryId, limit: 100 }),
    getCategories(),
    getBrands(),
    getOnSaleProducts(),
    getSlides(),
    getAds(),
    getLocalSlides(),
  ])

  const brands = brandsCatalog.ok ? brandsCatalog.brands : []
  const onSaleProducts = onSaleCatalog.ok ? onSaleCatalog.products : []
  const slides = localSlides.length > 0 ? localSlides : slidesCatalog.slides
  const ads = adsCatalog.ok ? adsCatalog.ads : []

  if (!catalog.ok) {
    return (
      <CatalogStatusPage
        badge="Catalog sync failed"
        title="No pudimos cargar el catalogo publico"
        message={catalog.error ?? "La API del dashboard no respondio con un catalogo valido."}
        actionLabel="Reintentar"
      />
    )
  }

  if (catalog.products.length === 0 && !normalizedSearch) {
    return (
      <CatalogStatusPage
        badge="Catalog empty"
        title="Todavia no hay productos publicados"
        message="El dashboard esta bien conectado, pero aun no expone productos activos para mostrar en el storefront."
        actionLabel="Volver al inicio"
      />
    )
  }

  const products = catalog.products
  const catalogShowcaseProducts = getCatalogShowcaseProducts(products)
  const fallbackCategories = buildFallbackCategories(products)
  const categories =
    categoryCatalog.ok && categoryCatalog.categories.length > 0
      ? categoryCatalog.categories
      : fallbackCategories
  const selectedCategory = normalizedCategoryId
    ? categories.find((category) => category.id === normalizedCategoryId) ?? null
    : null

  return (
    <div className="store-surface min-h-screen bg-background text-foreground">
      <StoreHeader currentSearch={normalizedSearch} categories={categories} brands={brands} />

      <main className="pb-14">
        <section className="w-full pt-2">
          <VideoHero
            catalogHref={
              selectedCategory
                ? `/catalog?category=${encodeURIComponent(selectedCategory.id)}`
                : "/catalog"
            }
          />
        </section>

        <section className="container mx-auto px-4 pb-7 pt-4 sm:pb-9 sm:pt-6">
          <BrandsCarousel brands={brands} />

          <HeroSection
            selectedCategory={selectedCategory}
            categories={categories}
            products={catalogShowcaseProducts}
          />
        </section>

        <section className="container mx-auto px-4 py-6 sm:py-8">
          <div className="grid gap-4 border-y border-border py-5 sm:grid-cols-3 sm:gap-0">
            <div className="flex items-center gap-3 sm:px-4 sm:first:pl-0">
              <Headphones className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold text-foreground">Asesoría técnica</p>
                <p className="text-xs text-muted-foreground">Te ayudamos a comparar equipos.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 border-border sm:border-l sm:px-5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold text-foreground">Garantía y soporte</p>
                <p className="text-xs text-muted-foreground">Respaldo después de tu compra.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 border-border sm:border-l sm:px-5">
              <Truck className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold text-foreground">Envíos coordinados</p>
                <p className="text-xs text-muted-foreground">A todo el país.</p>
              </div>
            </div>
          </div>
        </section>

        {slides.length > 0 && (
          <section className="w-full pt-2">
            <HeroBanner slides={slides} />
          </section>
        )}

        <OnSaleSection products={onSaleProducts} />
        <PromoBanner ads={ads} />

        <NewArrivalsSection products={products} />

        <section className="container mx-auto px-4 pt-10">
          <RecentlyViewed />
        </section>
      </main>

      <StoreFooter />
    </div>
  )
}
