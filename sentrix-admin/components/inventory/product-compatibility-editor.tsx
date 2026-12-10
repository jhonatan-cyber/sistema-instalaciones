"use client"

import { useEffect, useMemo, useState } from "react"
import { Link2, Plus, Search, X } from "lucide-react"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type CompatibilityProduct = {
  id: string
  code: string | null
  name: string
  model: string | null
  photo: string | null
  active: boolean
}

type CompatibilityResponse = {
  data: CompatibilityProduct[]
}

export function ProductCompatibilityEditor({
  open,
  catalogProductId,
}: {
  open: boolean
  catalogProductId: string | null
}) {
  const [catalogProducts, setCatalogProducts] = useState<CompatibilityProduct[]>([])
  const [selectedProducts, setSelectedProducts] = useState<CompatibilityProduct[]>([])
  const [initialSelectedIds, setInitialSelectedIds] = useState<string[]>([])
  const [search, setSearch] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !catalogProductId) return

    let cancelled = false
    setIsLoading(true)
    setError(null)

    Promise.all([
      apiFetchJson<CompatibilityResponse>(
        `/api/admin/products-catalog/${encodeURIComponent(catalogProductId)}/compatibility`,
      ),
      apiFetchJson<CompatibilityResponse>("/api/admin/products-catalog?limit=500"),
    ])
      .then(([compatibility, catalog]) => {
        if (cancelled) return
        setSelectedProducts(compatibility.data)
        setInitialSelectedIds(compatibility.data.map(({ id }) => id))
        setCatalogProducts(catalog.data)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la compatibilidad.")
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, catalogProductId])

  const selectedIds = selectedProducts.map(({ id }) => id)
  const hasChanges = useMemo(() => {
    const current = [...selectedIds].sort()
    const initial = [...initialSelectedIds].sort()
    return current.join("\u0000") !== initial.join("\u0000")
  }, [initialSelectedIds, selectedIds])

  const availableProducts = useMemo(() => {
    const selected = new Set(selectedIds)
    const normalizedSearch = search.trim().toLocaleLowerCase()
    return catalogProducts
      .filter((product) => product.active && !selected.has(product.id))
      .filter((product) =>
        !normalizedSearch || `${product.name} ${product.code ?? ""} ${product.model ?? ""}`
          .toLocaleLowerCase()
          .includes(normalizedSearch),
      )
      .slice(0, 8)
  }, [catalogProducts, search, selectedIds])

  async function saveCompatibility() {
    if (!catalogProductId) return
    setIsSaving(true)
    setError(null)

    try {
      const result = await apiFetchJson<CompatibilityResponse>(
        `/api/admin/products-catalog/${encodeURIComponent(catalogProductId)}/compatibility`,
        {
          method: "PUT",
          body: JSON.stringify({ compatibleProductIds: selectedIds }),
          headers: { "Content-Type": "application/json" },
        },
      )
      setSelectedProducts(result.data)
      setInitialSelectedIds(result.data.map(({ id }) => id))
      toast.success("Compatibilidad guardada", {
        description: "La relación ya está disponible en la app y la tienda.",
      })
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "No se pudo guardar la compatibilidad."
      setError(message)
      toast.error("No se pudo guardar", { description: message })
    } finally {
      setIsSaving(false)
    }
  }

  if (!open) return null

  return (
    <section className="space-y-3 rounded-xl border border-border bg-muted/20 p-4" aria-labelledby="product-compatibility-title">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-2 text-primary">
          <Link2 className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id="product-compatibility-title" className="text-sm font-semibold">Equipos compatibles</h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Selecciona equipos que funcionen con este producto. La relación se refleja en la app y la tienda.
          </p>
        </div>
      </div>

      {!catalogProductId ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
          Guarda el producto primero para poder asignar equipos compatibles.
        </p>
      ) : (
        <>
          {selectedProducts.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Productos compatibles seleccionados">
              {selectedProducts.map((product) => (
                <li key={product.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs">
                  <span className="max-w-[240px] truncate font-medium">{product.name}</span>
                  <button
                    type="button"
                    aria-label={`Quitar ${product.name} de compatibilidad`}
                    className="rounded-full p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => setSelectedProducts((current) => current.filter(({ id }) => id !== product.id))}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
              Aún no hay compatibilidades definidas.
            </p>
          )}

          <div className="space-y-2">
            <label htmlFor="compatible-product-search" className="sr-only">Buscar producto compatible</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="compatible-product-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por nombre, código o modelo"
                className="pl-9"
                disabled={isLoading}
              />
            </div>

            {isLoading ? (
              <p className="text-xs text-muted-foreground" role="status">Cargando productos…</p>
            ) : availableProducts.length > 0 ? (
              <ul className="grid gap-2 sm:grid-cols-2" aria-label="Productos disponibles para vincular">
                {availableProducts.map((product) => (
                  <li key={product.id} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2">
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium">{product.name}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {[product.code, product.model].filter(Boolean).join(" · ") || "Sin código"}
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 gap-1 px-2"
                      aria-label={`Añadir ${product.name} como compatible`}
                      onClick={() => setSelectedProducts((current) => [...current, product])}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Añadir
                    </Button>
                  </li>
                ))}
              </ul>
            ) : search.trim() ? (
              <p className="text-xs text-muted-foreground">No hay productos que coincidan con la búsqueda.</p>
            ) : (
              <p className="text-xs text-muted-foreground">No hay más productos activos para vincular.</p>
            )}
          </div>

          {error ? <p className="text-xs text-destructive" role="alert">{error}</p> : null}

          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              disabled={!hasChanges || isLoading || isSaving}
              onClick={saveCompatibility}
            >
              {isSaving ? "Guardando…" : "Guardar compatibilidad"}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}