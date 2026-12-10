import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Package, Shield } from "lucide-react"
import { getBrands, getCategories, getProducts } from "@/lib/api"
import { ProductGrid } from "@/components/store/product-grid"
import { StoreFooter } from "@/components/store/footer"
import { StoreHeader } from "@/components/store/header"
import type { Brand } from "@/lib/types"

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const resolved = searchParams ? await searchParams : {}
  const rawBrand = resolved?.brandId
  const brandId = Array.isArray(rawBrand) ? rawBrand[0] ?? "" : rawBrand ?? ""

  if (!brandId) {
    return {
      title: "Marcas",
      description: "Explorá todas las marcas de videovigilancia disponibles en SENTRIX.",
      alternates: { canonical: "/brands" },
      openGraph: { title: "Marcas | SENTRIX", url: "/brands", type: "website" },
    }
  }

  const brandsCatalog = await getBrands()
  const brands = brandsCatalog.ok ? brandsCatalog.brands : []
  const brand = brands.find((b: Brand) => b.id === brandId) ?? null

  if (!brand) {
    return { title: "Marca no encontrada" }
  }

  return {
    title: brand.name,
    description: `Todos los productos de ${brand.name} disponibles en SENTRIX. Cámaras, grabadores y accesorios.`,
    alternates: { canonical: `/brands?brandId=${brandId}` },
    openGraph: {
      title: `${brand.name} | SENTRIX`,
      description: `Productos de ${brand.name} en SENTRIX.`,
      url: `/brands?brandId=${brandId}`,
      type: "website",
      ...(brand.logo ? { images: [{ url: new URL(brand.logo, process.env.NEXT_PUBLIC_SITE_URL ?? "https://sommetechnology.com").toString(), alt: brand.name }] } : {}),
    },
  }
}

export default async function BrandsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const rawBrand = resolvedSearchParams?.brandId
  const brandId = Array.isArray(rawBrand) ? rawBrand[0] ?? "" : rawBrand ?? ""
  const normalizedBrandId = brandId.trim()

  const [brandsCatalog, productsCatalog, categoryCatalog] = await Promise.all([
    getBrands(),
    getProducts({ brandId: normalizedBrandId || undefined, limit: 1000 }),
    getCategories(),
  ])

  const brands = brandsCatalog.ok ? brandsCatalog.brands : []
  const products = productsCatalog.ok ? productsCatalog.products : []
  const categories = categoryCatalog.ok ? categoryCatalog.categories : []

  const selectedBrand = normalizedBrandId
    ? brands.find((b: Brand) => b.id === normalizedBrandId) ?? null
    : null

  // Count products per brand from all products (only when no brand selected)
  const brandsWithLogos = brands.filter((b: Brand) => b.logo)
  const brandsWithoutLogos = brands.filter((b: Brand) => !b.logo)

  return (
    <div className="store-surface min-h-screen bg-background text-foreground">
      <StoreHeader currentSearch="" categories={categories} brands={brands} />

      <main className="pb-14">
        <section className="container mx-auto px-4 pt-8">

          {/* Header */}
          <div className="mb-8">
            {selectedBrand ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  {selectedBrand.logo && (
                    <div className="relative h-12 w-28 overflow-hidden rounded-lg border border-border bg-white p-2">
                      <Image
                        src={selectedBrand.logo}
                        alt={selectedBrand.name}
                        fill
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                  )}
                  <div>
                    <h1 className="font-display text-2xl font-semibold text-foreground lg:text-3xl">
                      {selectedBrand.name}
                    </h1>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">Marca</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {products.length} producto{products.length !== 1 ? "s" : ""} disponibles
                    </p>
                  </div>
                </div>
                <Link
                  href="/brands"
                  className="inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Todas las marcas
                </Link>
              </div>
            ) : (
              <div>
                <h1 className="font-display text-2xl font-semibold text-foreground lg:text-3xl">
                  Marcas disponibles
                </h1>
                <p className="mt-1 text-xs font-medium text-muted-foreground">Catálogo</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {brands.length} marca{brands.length !== 1 ? "s" : ""} en nuestro catálogo
                </p>
              </div>
            )}
          </div>

          {/* Brand grid — shown when no brand selected */}
          {!selectedBrand && (
            <div className="space-y-8">
              {/* Brands with logos */}
              {brandsWithLogos.length > 0 && (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {brandsWithLogos.map((brand: Brand) => (
                    <Link
                      key={brand.id}
                      href={`/brands?brandId=${brand.id}`}
                      className="group relative flex h-24 items-center justify-center overflow-hidden rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                    >
                      <div className="relative h-full w-full">
                        <Image
                          src={brand.logo!}
                          alt={brand.name}
                          fill
                          className="object-contain"
                          unoptimized
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Brands without logos */}
              {brandsWithoutLogos.length > 0 && (
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Otras marcas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {brandsWithoutLogos.map((brand: Brand) => (
                      <Link
                        key={brand.id}
                        href={`/brands?brandId=${brand.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
                      >
                        <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                        {brand.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {brands.length === 0 && (
                <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-sm text-muted-foreground">
                  No hay marcas disponibles
                </div>
              )}
            </div>
          )}

          {/* Products grid — shown when brand selected */}
          {selectedBrand && (
            <div className="mt-2">
              {products.length > 0 ? (
                <ProductGrid products={products} />
              ) : (
                <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 text-center">
                  <Package className="h-10 w-10 text-muted-foreground/40" />
                  <p className="text-sm font-semibold text-muted-foreground">
                    No hay productos disponibles de {selectedBrand.name}
                  </p>
                  <Link
                    href="/brands"
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Ver otras marcas
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <StoreFooter />
    </div>
  )
}
