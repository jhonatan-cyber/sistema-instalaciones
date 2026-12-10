import Link from "next/link"
import type { Category } from "@/lib/types"

export function CategoryStrip({ categories }: { categories: Category[] }) {
  const rootCategories = categories.filter(
    (category) => !category.parentId && category.active !== false,
  )
  const shouldMarquee = rootCategories.length > 1

  if (rootCategories.length === 0) return null

  const renderCategoryGroup = (isClone = false) => (
    <ul
      aria-hidden={isClone}
      className={`store-marquee__group flex w-max shrink-0 justify-between gap-2 pr-2 ${isClone ? "pointer-events-none" : ""}`}
    >
      {rootCategories.map((category) => (
        <li key={category.id} className="shrink-0">
          <Link
            href={`/catalog?category=${encodeURIComponent(category.id)}`}
            tabIndex={isClone ? -1 : undefined}
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <nav
      aria-label="Categorías de productos"
      className={`-mx-4 px-4 ${shouldMarquee ? "store-marquee overflow-hidden" : "overflow-x-auto"}`}
    >
      <div className={shouldMarquee ? "store-marquee__track flex w-max" : "flex w-max"}>
        {renderCategoryGroup()}
        {shouldMarquee && renderCategoryGroup(true)}
      </div>
    </nav>
  )
}