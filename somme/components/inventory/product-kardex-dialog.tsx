"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2, History } from "lucide-react"
import { ModalLayout, type ModalAction } from "@/components/ui/modal-layout"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiFetchJson } from "@/lib/api-config"
import type { Product, ProductHistoryEntry } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"

interface ProductKardexDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product | null
}

export function ProductKardexDialog({ open, onOpenChange, product }: ProductKardexDialogProps) {
  const [history, setHistory] = useState<ProductHistoryEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedBranch, setSelectedBranch] = useState("all")

  useEffect(() => {
    async function fetchHistory() {
      if (!open || !product?.id) return
      try {
        setSelectedBranch("all")
        setIsLoading(true)
        setError(null)
        const response = await apiFetchJson<{ data: ProductHistoryEntry[] }>(`/api/products/${product.id}/history`)
        setHistory(response.data ?? [])
      } catch (fetchError) {
        setHistory([])
        setError(fetchError instanceof Error ? fetchError.message : "No se pudo cargar el kardex.")
      } finally {
        setIsLoading(false)
      }
    }

    void fetchHistory()
  }, [open, product?.id])

  const branches = useMemo(
    () =>
      Array.from(
        new Set(history.map((entry) => entry.branchName?.trim()).filter((branch): branch is string => Boolean(branch))),
      ).sort((a, b) => a.localeCompare(b, "es")),
    [history],
  )

  const filteredHistory = useMemo(
    () =>
      selectedBranch === "all"
        ? history
        : history.filter((entry) => entry.branchName?.trim() === selectedBranch),
    [history, selectedBranch],
  )

  const actions: ModalAction[] = [
    {
      label: "Cerrar",
      onClick: () => onOpenChange(false),
      type: "button",
      variant: "outline",
      className: "rounded-full",
    },
  ]

  if (!product) return null

  const totalEntries = filteredHistory.filter((entry) => entry.direction === "in").length
  const totalExits = filteredHistory.filter((entry) => entry.direction === "out").length
  const totalTransfers = filteredHistory.filter((entry) => entry.direction === "neutral").length

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={`Kardex: ${product.name}`}
      description={`Codigo: ${product.code}`}
      icon={<History className="h-5 w-5" />}
      maxWidth="5xl"
      height="auto"
      scrollable={true}
      headerStyle="gradient"
      headerColor="primary"
      actions={actions}
    >
      {isLoading ? (
        <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Cargando movimientos del producto...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-center text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {error}
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No hay movimientos registrados para este producto.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 rounded-xl border bg-muted/25 p-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <Label htmlFor="kardex-branch-filter" className="flex items-center gap-2 text-sm font-semibold">
                <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Filtrar por sucursal
              </Label>
              <p className="text-xs text-muted-foreground">
                {filteredHistory.length} de {history.length} movimientos visibles
              </p>
            </div>
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger id="kardex-branch-filter" className="w-full rounded-full bg-background sm:w-64">
                <SelectValue placeholder="Todas las sucursales" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las sucursales</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch} value={branch}>
                    {branch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border bg-emerald-50/60 p-3 dark:bg-emerald-950/20">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Entradas</p>
              <p className="text-2xl font-bold text-emerald-800 dark:text-emerald-200">{totalEntries}</p>
            </div>
            <div className="rounded-xl border bg-rose-50/60 p-3 dark:bg-rose-950/20">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300">Salidas</p>
              <p className="text-2xl font-bold text-rose-800 dark:text-rose-200">{totalExits}</p>
            </div>
            <div className="rounded-xl border bg-sky-50/60 p-3 dark:bg-sky-950/20">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-300">Transferencias</p>
              <p className="text-2xl font-bold text-sky-800 dark:text-sky-200">{totalTransfers}</p>
            </div>
          </div>

          <div className="space-y-3">
            {filteredHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No hay movimientos registrados en {selectedBranch}.
              </div>
            ) : filteredHistory.map((entry) => {
              const sign = entry.direction === "out" ? "-" : entry.direction === "in" ? "+" : ""
              const directionLabel =
                entry.direction === "in" ? "Entrada" : entry.direction === "out" ? "Salida" : "Transferencia"
              const directionClassName =
                entry.direction === "in"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                  : entry.direction === "out"
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"
                    : "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300"

              return (
                <div key={entry.id} className="rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2">
                      <p className="font-semibold leading-tight">{entry.title}</p>
                      <Badge variant="secondary" className={directionClassName}>
                        {directionLabel}
                      </Badge>
                    </div>
                    <p className="whitespace-nowrap text-right text-base font-bold">
                      {sign}{entry.quantity} {product.unit || "unidades"}
                    </p>
                  </div>

                  {entry.detail && (
                    <div className="mt-3 rounded-md bg-muted/40 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                      {entry.detail.split(" | ").map((part, index) => (
                        <p key={`${entry.id}-detail-${index}`}>{part.trim()}</p>
                      ))}
                    </div>
                  )}

                  {entry.sourceType === "stock_entry" &&
                  entry.direction === "in" &&
                  entry.stockBefore != null &&
                  entry.stockAfter != null ? (
                    <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3 py-2.5 dark:border-emerald-900 dark:bg-emerald-950/20">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Antes</p>
                        <p className="text-lg font-bold tabular-nums">{entry.stockBefore}</p>
                      </div>
                      <span className="text-muted-foreground" aria-hidden="true">
                        →
                      </span>
                      <div className="text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                          Después
                        </p>
                        <p className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                          {entry.stockAfter}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-muted-foreground md:grid-cols-3">
                    <div>
                      <p className="text-xs uppercase tracking-wide">Fecha</p>
                      <p>
                        {formatDistanceToNow(new Date(entry.occurredAt), {
                          locale: es,
                          addSuffix: true,
                        })}
                      </p>
                      <p className="text-xs">{new Date(entry.occurredAt).toLocaleString("es-BO")}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide">Sucursal</p>
                      <p>{entry.branchName || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide">Usuario</p>
                      <p>{entry.actorName || "-"}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </ModalLayout>
  )
}
