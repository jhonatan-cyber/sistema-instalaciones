import { ProductCard } from "@/components/store/product-card"
import { CategorySidebar } from "@/components/store/home/category-sidebar"
import type { Category, Product } from "@/lib/types"

interface HeroSectionProps {
  selectedCategory: Category | null
  categories: Category[]
  products: Product[]
}

export function HeroSection({
  selectedCategory,
  categories,
  products,
}: HeroSectionProps) {
  const showcaseProducts = products.slice(0, 8)

  const title = selectedCategory?.name ?? "Productos del catálogo"

  return (
    <section data-tour="hero-product">
      <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)] xl:items-stretch">
        <div className="hidden xl:block xl:h-full">
          <CategorySidebar
            categories={categories}
            selectedCategoryId={selectedCategory?.id ?? null}
          />
        </div>

        <div className="min-w-0">
          <div className="border-b border-border/60 pb-4 sm:pb-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
              {title}
            </h2>
          </div>

          {showcaseProducts.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
              {showcaseProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[280px] items-center justify-center p-6 text-center text-sm text-muted-foreground">
              No hay productos disponibles todavía.
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
