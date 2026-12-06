"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight } from "lucide-react"

interface Breadcrumb {
  label: string
  href: string
}

interface PageHeaderProps {
  title: string
  description?: string
  breadcrumbs?: Breadcrumb[]
  children?: React.ReactNode
}

export function PageHeader({ title, description, breadcrumbs, children }: PageHeaderProps) {
  const pathname = usePathname()
  const generatedBreadcrumbs: Breadcrumb[] = pathname
    .split("/")
    .filter(Boolean)
    .map((segment, index, segments) => ({
      label: segment
        .replace(/-/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
      href: `/${segments.slice(0, index + 1).join("/")}`,
    }))
  const visibleBreadcrumbs = breadcrumbs?.length ? breadcrumbs : generatedBreadcrumbs

  return (
    <div className="mb-6 sm:mb-8">
      {/* Breadcrumbs */}
      {visibleBreadcrumbs.length > 0 && (
        <nav className="flex mb-3 sm:mb-4" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-1 text-xs sm:text-sm text-muted-foreground">
            <li className="flex items-center">
              <Link href="/dashboard" className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Inicio
              </Link>
            </li>
            {visibleBreadcrumbs.map((breadcrumb, index) => (
              <li key={breadcrumb.href} className="flex items-center">
                <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4 mx-1" aria-hidden="true" />
                {index === visibleBreadcrumbs.length - 1 ? (
                  <span aria-current="page" className="max-w-40 truncate text-foreground">{breadcrumb.label}</span>
                ) : (
                  <Link href={breadcrumb.href} className="max-w-40 truncate rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {breadcrumb.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Header Content */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-pretty text-xl sm:text-2xl md:text-3xl font-bold text-foreground wrap-break-word">{title}</h1>
          {description && <p className="text-xs sm:text-sm text-muted-foreground mt-1">{description}</p>}
        </div>

        {children && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
