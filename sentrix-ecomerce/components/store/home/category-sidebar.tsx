"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronRight, X } from "lucide-react"
import type { Category } from "@/lib/types"
import { Input } from "@/components/ui/input"

function getCategoryHref(categoryId: string, subcategoryId?: string) {
  if (subcategoryId) {
    return `/catalog?category=${encodeURIComponent(categoryId)}&subcategory=${encodeURIComponent(subcategoryId)}`
  }
  return `/catalog?category=${encodeURIComponent(categoryId)}`
}

export function CategorySidebar({
  categories,
  selectedCategoryId,
  selectedSubcategoryId,
}: {
  categories: Category[]
  selectedCategoryId?: string | null
  selectedSubcategoryId?: string | null
}) {
  const rootCategories = categories.filter((c) => !c.parentId)
  const [searchTerm, setSearchTerm] = useState("")
  const [expandedIds, setExpandedIds] = useState<string[]>(
    selectedCategoryId ? [selectedCategoryId] : [],
  )

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const filteredCategories = normalizedSearch
    ? rootCategories.filter((category) => {
        const categoryMatches = category.name.toLowerCase().includes(normalizedSearch)
        const subcategoryMatches =
          category.children?.some((sub) => sub.name.toLowerCase().includes(normalizedSearch)) ?? false
        return categoryMatches || subcategoryMatches
      })
    : rootCategories

  const toggleCategory = (id: string) => {
    setExpandedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id)
      }
      return [...prev, id]
    })
  }

  return (
    <div
      data-tour="categories-sidebar"
      className="sticky top-[7.5rem] z-20 h-full max-h-[calc(100vh-7.5rem)]"
    >
      <aside className="flex h-full flex-col rounded-xl border border-border bg-card text-card-foreground">
        <div className="shrink-0 border-b border-border px-4 py-4">
          <h2 className="text-sm font-semibold text-foreground">Categorías</h2>
          <p className="mt-1 text-xs text-muted-foreground">Encuentra el equipo que necesitas</p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-b-xl scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="sticky top-0 z-10 border-b border-border bg-card px-3 py-3">
            <div className="relative">
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar categoría..."
                className="h-9 border-border bg-background pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
                aria-label="Buscar categoría"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  aria-label="Limpiar búsqueda de categorías"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <nav className="min-h-0 divide-y divide-border pb-3">
            {filteredCategories.map((category) => {
              const hasChildren = category.children && category.children.length > 0
              const isSelected = category.id === selectedCategoryId
              const hasSubcategoryMatch =
                normalizedSearch.length > 0 &&
                (category.children?.some((sub) => sub.name.toLowerCase().includes(normalizedSearch)) ?? false)
              const isExpanded = normalizedSearch
                ? hasSubcategoryMatch || expandedIds.includes(category.id)
                : expandedIds.includes(category.id)

              if (hasChildren) {
                return (
                  <div key={category.id}>
                    <button
                      type="button"
                      onClick={() => toggleCategory(category.id)}
                      className={`flex w-full cursor-pointer items-center justify-between px-5 py-3 text-sm font-medium transition hover:translate-x-0.5 hover:bg-accent hover:text-accent-foreground hover:no-underline ${
                        isSelected
                          ? "bg-muted font-semibold text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      <span>{category.name}</span>
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 opacity-50 transition-transform" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 opacity-50 transition-transform" />
                      )}
                    </button>
                    {isExpanded && (
                      <div className="bg-muted/40 pb-1">
                        <Link
                          href={getCategoryHref(category.id)}
                          className={`block cursor-pointer px-8 py-2.5 text-xs transition hover:translate-x-0.5 hover:bg-accent hover:text-accent-foreground ${
                            isSelected && !selectedSubcategoryId
                              ? "font-semibold text-foreground"
                              : "font-medium text-muted-foreground"
                          }`}
                        >
                          Ver todo
                        </Link>
                        {category.children!
                          .filter((sub) => {
                            if (!normalizedSearch) return true
                            return sub.name.toLowerCase().includes(normalizedSearch)
                          })
                          .map((sub) => {
                            const isSubSelected = sub.id === selectedSubcategoryId
                            return (
                              <Link
                                key={sub.id}
                                href={getCategoryHref(category.id, sub.id)}
                                className={`block cursor-pointer px-8 py-2.5 text-xs transition hover:translate-x-0.5 hover:bg-accent hover:text-accent-foreground ${
                                  isSubSelected
                                    ? "font-semibold text-foreground"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {isSubSelected && (
                                  <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle" />
                                )}
                                {sub.name}
                              </Link>
                            )
                          })}
                      </div>
                    )}
                  </div>
                )
              }

              return (
                <Link
                  key={category.id}
                  href={getCategoryHref(category.id)}
                  className={`flex cursor-pointer items-center justify-between px-5 py-3 text-sm font-medium transition hover:translate-x-0.5 hover:bg-accent hover:text-accent-foreground ${
                    isSelected
                      ? "bg-muted font-semibold text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <span>{category.name}</span>
                  <ChevronRight className="h-4 w-4 opacity-50" />
                </Link>
              )
            })}
          </nav>
          {filteredCategories.length === 0 && (
            <p className="px-4 py-4 text-xs text-muted-foreground">
              No hay categorías que coincidan con la búsqueda.
            </p>
          )}
        </div>
      </aside>
    </div>
  )
}
