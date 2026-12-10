import Link from "next/link"
import { AlertTriangle, ArrowRight, PackageSearch, ShieldCheck } from "lucide-react"
import { StoreHeader } from "@/components/store/header"
import { StoreFooter } from "@/components/store/footer"

interface CatalogStatusPageProps {
  badge: string
  title: string
  message: string
  actionLabel: string
}

export function CatalogStatusPage({
  badge,
  title,
  message,
  actionLabel,
}: CatalogStatusPageProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />

      <main className="container mx-auto flex min-h-[calc(100vh-180px)] items-center px-4 py-16">
        <div className="mx-auto grid w-full max-w-3xl gap-8 rounded-xl border border-border bg-card p-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <PackageSearch className="h-9 w-9" />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{badge}</p>
            <h1 className="font-display mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">{message}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-md bg-muted px-3 py-1.5 text-sm font-medium text-foreground">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Sin catalogo fantasma
              </span>
              <span className="inline-flex items-center gap-2 rounded-md bg-muted px-3 py-1.5 text-sm font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                Fuente real desde el dashboard
              </span>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/" className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
                {actionLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/cart" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-3 text-sm font-medium text-foreground transition hover:bg-muted/60">
                Ir al carrito
              </Link>
            </div>
          </div>
        </div>
      </main>

      <StoreFooter />
    </div>
  )
}
