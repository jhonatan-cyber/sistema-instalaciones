"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import { BadgePercent, Loader2, Power, Search, Tag } from "lucide-react"
import Image from "next/image"
import { toPublicUploadPath } from "@/lib/upload-paths"
import { toast } from "sonner"
import { PromotionDialog } from "@/components/promotions/promotion-dialog"
import { ProductsPagination } from "@/components/inventory/products-pagination"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { usePermissions } from "@/hooks/use-permissions"
import { NoPermission } from "@/components/common/no-permission"
import { apiFetchJson } from "@/lib/api-config"

interface ProductCatalog {
  id: string
  name: string
  code: string | null
  salePrice: number
  originalPrice: number | null
  discountPercent: number | null
  onSale: boolean
  saleStartDate: string | null
  saleEndDate: string | null
  photo: string | null
  category: { name: string } | null
  brand: { name: string; logo: string | null } | null
}

function formatPrice(price: number) {
  return price.toLocaleString("es-CL")
}

export default function PromotionsPage() {
  const { canView, canEdit } = usePermissions()
  const [products, setProducts] = useState<ProductCatalog[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<"all" | "on-sale" | "no-sale">("all")
  const [selectedProduct, setSelectedProduct] = useState<ProductCatalog | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(20)
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiFetchJson<{ data?: ProductCatalog[]; products?: ProductCatalog[] } | ProductCatalog[]>("/api/admin/products-catalog?limit=500")
      setProducts(Array.isArray(data) ? data : (data.data ?? data.products ?? []))
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleDeactivatePromotion = useCallback(async (product: ProductCatalog) => {
    setTogglingProductId(product.id)
    try {
      await apiFetchJson(`/api/admin/products-catalog/${product.id}/promotion`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onSale: false,
          discountPercent: null,
          originalPrice: null,
          salePrice: product.originalPrice ?? product.salePrice,
          saleEndDate: null,
        }),
      })
      toast.success("Promocion desactivada correctamente")
      await fetchProducts()
    } catch (error) {
      toast.error("Error al desactivar la promocion", {
        description: (error as Error).message,
      })
    } finally {
      setTogglingProductId(null)
    }
  }, [fetchProducts])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, filter, itemsPerPage])

  const filtered = useMemo(() => products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.code ?? "").toLowerCase().includes(search.toLowerCase())
    const matchFilter =
      filter === "all" ? true :
      filter === "on-sale" ? p.onSale :
      !p.onSale
    return matchSearch && matchFilter
  }), [products, search, filter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage))
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
  const onSaleCount = products.filter((p) => p.onSale).length

  if (!canView("inventory")) return <NoPermission />

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 shadow-md">
            <BadgePercent className="h-5 w-5 text-slate-900" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Promociones</h1>
            <p className="text-sm text-muted-foreground">
              {onSaleCount} producto{onSaleCount !== 1 ? "s" : ""} en oferta - {filtered.length} en vista
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nombre o codigo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-full border border-border bg-background pl-10 pr-4 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex gap-2">
          {(["all", "on-sale", "no-sale"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                filter === f
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:border-primary/40"
              }`}
            >
              {f === "all" ? "Todos" : f === "on-sale" ? "En oferta" : "Sin oferta"}
            </button>
          ))}
        </div>

        <Select
          value={itemsPerPage.toString()}
          onValueChange={(v) => setItemsPerPage(Number(v))}
        >
          <SelectTrigger className="w-[140px] rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10 por pagina</SelectItem>
            <SelectItem value="20">20 por pagina</SelectItem>
            <SelectItem value="50">50 por pagina</SelectItem>
            <SelectItem value="100">100 por pagina</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/40">
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">Producto</th>
                  <th className="hidden px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-muted-foreground md:table-cell">Categoria</th>
                  <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-muted-foreground">Precio actual</th>
                  <th className="hidden px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-muted-foreground sm:table-cell">Precio original</th>
                  <th className="hidden px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground sm:table-cell">Descuento</th>
                  <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">Estado</th>
                  <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">Accion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      No se encontraron productos
                    </td>
                  </tr>
                ) : (
                  paginated.map((product) => (
                    <tr key={product.id} className="transition hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                            {product.photo ? (
                              <Image src={toPublicUploadPath(product.photo) ?? product.photo} alt={product.name} fill className="object-cover" unoptimized />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">Sin img</div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-1 font-semibold text-foreground">{product.name}</p>
                            {product.code && <p className="text-xs text-muted-foreground">{product.code}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{product.category?.name ?? "-"}</td>
                      <td className="px-4 py-3 text-right font-bold text-foreground">${formatPrice(product.salePrice)}</td>
                      <td className="hidden px-4 py-3 text-right text-muted-foreground sm:table-cell">
                        {product.originalPrice ? (
                          <span className="line-through">${formatPrice(product.originalPrice)}</span>
                        ) : "-"}
                      </td>
                      <td className="hidden px-4 py-3 text-center sm:table-cell">
                        {product.discountPercent ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600 dark:bg-red-500/15 dark:text-red-400">
                            -{product.discountPercent}%
                          </span>
                        ) : "-"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {product.onSale ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/25 px-2.5 py-1 text-xs font-bold text-primary dark:bg-accent/15 dark:text-accent">
                            <Tag className="h-3 w-3" /> En oferta
                          </span>
                        ) : (
                          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                            Normal
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {canEdit("inventory") && (
                          <div className="flex items-center justify-center">
                            {product.onSale ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    onClick={() => handleDeactivatePromotion(product)}
                                    disabled={togglingProductId === product.id}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
                                  >
                                    {togglingProductId === product.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Power className="h-4 w-4" />
                                    )}
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Desactivar promocion</TooltipContent>
                              </Tooltip>
                            ) : (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    onClick={() => { setSelectedProduct(product); setDialogOpen(true) }}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-accent/40 bg-accent/15 text-primary transition hover:bg-accent/25 dark:border-accent/25 dark:bg-accent/10 dark:text-accent"
                                  >
                                    <BadgePercent className="h-4 w-4" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Activar promocion</TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-muted-foreground">
              Mostrando {Math.min((currentPage - 1) * itemsPerPage + 1, filtered.length)}-{Math.min(currentPage * itemsPerPage, filtered.length)} de {filtered.length} productos
            </p>
            <ProductsPagination
              totalPages={totalPages}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
            />
          </div>
        </>
      )}

      {selectedProduct && (
        <PromotionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          product={selectedProduct}
          onSuccess={() => { setDialogOpen(false); fetchProducts() }}
        />
      )}
    </div>
  )
}
