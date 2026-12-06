"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  History,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowLeftRight,
  Search,
  Filter,
  Package,
  TrendingDown,
  RefreshCw,
} from "lucide-react"
import { apiFetchJson } from "@/lib/api-config"
import { formatCurrency, formatDate } from "@/lib/format-utils"
import type { Branch } from "@/lib/types"
import { useDebounce } from "@/hooks/use-debounce"
import type { KardexMovement, LowStockAlert } from "@/modules/inventory/domain/kardex"

// ─── Types ──────────────────────────────────────────────────────────────────

interface KardexResponse {
  movements: KardexMovement[]
  total: number
}

interface KardexAlertsResponse {
  alerts: LowStockAlert[]
}

function readKardexParam(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback
  return new URL(window.location.href).searchParams.get(name) || fallback
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function getTypeBadge(type: KardexMovement["type"]) {
  switch (type) {
    case "entrada":
      return (
        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          <ArrowDown className="h-3 w-3 mr-1" />
          Entrada
        </Badge>
      )
    case "salida":
      return (
        <Badge variant="secondary" className="bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
          <ArrowUp className="h-3 w-3 mr-1" />
          Salida
        </Badge>
      )
    case "transferencia":
      return (
        <Badge variant="secondary" className="bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
          <ArrowLeftRight className="h-3 w-3 mr-1" />
          Transferencia
        </Badge>
      )
    case "ajuste":
      return (
        <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
          Ajuste
        </Badge>
      )
  }
}

function getSourceLabel(source: string): string {
  const labels: Record<string, string> = {
    compra: "Compra",
    venta: "Venta",
    transferencia: "Transferencia",
    ajuste: "Ajuste manual",
    devolucion: "Devolución",
    retiro: "Retiro",
    otro: "Otro",
  }
  return labels[source] || source
}

// ─── Component ──────────────────────────────────────────────────────────────

export function KardexContent() {
  const [movements, setMovements] = useState<KardexMovement[]>([])
  const [total, setTotal] = useState(0)
  const [alerts, setAlerts] = useState<LowStockAlert[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false)
  const [movementsError, setMovementsError] = useState<string | null>(null)
  const [alertsError, setAlertsError] = useState<string | null>(null)
  const [branches, setBranches] = useState<Branch[]>([])

  // Filters
  const [branchFilter, setBranchFilter] = useState(() => readKardexParam("branch", "all"))
  const [typeFilter, setTypeFilter] = useState(() => readKardexParam("movementType", "all"))
  const [sourceFilter, setSourceFilter] = useState(() => readKardexParam("source", "all"))
  const [search, setSearch] = useState(() => readKardexParam("q", ""))
  const debouncedSearch = useDebounce(search, 300)
  const [startDate, setStartDate] = useState(() => readKardexParam("from", ""))
  const [endDate, setEndDate] = useState(() => readKardexParam("to", ""))
  const [page, setPage] = useState(() => Math.max(1, Number(readKardexParam("page", "1")) || 1))
  const [activeTab, setActiveTab] = useState<"movements" | "alerts">(() => readKardexParam("tab", "movements") === "alerts" ? "alerts" : "movements")

  const itemsPerPage = 30

  useEffect(() => {
    if (typeof window === "undefined") return
    const url = new URL(window.location.href)
    const values: Record<string, string> = {
      tab: activeTab,
      q: search,
      branch: branchFilter,
      movementType: typeFilter,
      source: sourceFilter,
      from: startDate,
      to: endDate,
      page: String(page),
    }
    for (const [key, value] of Object.entries(values)) {
      if (!value || value === "all" || (key === "tab" && value === "movements") || (key === "page" && value === "1")) {
        url.searchParams.delete(key)
      } else {
        url.searchParams.set(key, value)
      }
    }
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }, [activeTab, search, branchFilter, typeFilter, sourceFilter, startDate, endDate, page])

  // Fetch branches
  useEffect(() => {
    apiFetchJson<Branch[]>("/api/branches")
      .then((data) => setBranches(Array.isArray(data) ? data.filter((b) => b.active) : []))
      .catch(() => {})
  }, [])

  // Fetch movements
  const fetchMovements = useCallback(async () => {
    try {
      setIsLoading(true)
      setMovementsError(null)
      const params = new URLSearchParams()
      if (debouncedSearch) params.set("search", debouncedSearch)
      if (branchFilter !== "all") params.set("branchId", branchFilter)
      if (typeFilter !== "all") params.set("movementType", typeFilter)
      if (sourceFilter !== "all") params.set("source", sourceFilter)
      if (startDate) params.set("startDate", startDate)
      if (endDate) params.set("endDate", endDate)
      params.set("page", String(page))
      params.set("limit", String(itemsPerPage))

      const result = await apiFetchJson<KardexResponse>(`/api/inventory/kardex?${params}`)
      setMovements(result.movements || [])
      setTotal(result.total || 0)
    } catch (error) {
      setMovements([])
      setTotal(0)
      setMovementsError(error instanceof Error ? error.message : "No se pudo cargar el Kardex.")
    } finally {
      setIsLoading(false)
    }
  }, [branchFilter, typeFilter, sourceFilter, startDate, endDate, page, debouncedSearch])

  // Fetch alerts
  const fetchAlerts = useCallback(async () => {
    try {
      setIsLoadingAlerts(true)
      setAlertsError(null)
      const params = new URLSearchParams()
      if (branchFilter !== "all") params.set("branchId", branchFilter)
      params.set("type", "alerts")

      const result = await apiFetchJson<KardexAlertsResponse>(`/api/inventory/kardex?${params}`)
      setAlerts(result.alerts || [])
    } catch (error) {
      setAlerts([])
      setAlertsError(error instanceof Error ? error.message : "No se pudieron cargar las alertas.")
    } finally {
      setIsLoadingAlerts(false)
    }
  }, [branchFilter])

  useEffect(() => {
    fetchMovements()
  }, [fetchMovements])

  useEffect(() => {
    if (activeTab === "alerts") {
      fetchAlerts()
    }
  }, [activeTab, fetchAlerts])

  const totalPages = Math.ceil(total / itemsPerPage)

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kardex de Inventario</h1>
          <p className="text-muted-foreground">
            Historial unificado de movimientos de stock
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { fetchMovements(); fetchAlerts() }}
          className="rounded-full"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <Button
          variant={activeTab === "movements" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("movements")}
          className="rounded-full"
        >
          <History className="h-4 w-4 mr-2" />
          Movimientos ({total})
        </Button>
        <Button
          variant={activeTab === "alerts" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("alerts")}
          className="rounded-full"
        >
          <AlertTriangle className="h-4 w-4 mr-2" />
          Stock Bajo ({alerts.length})
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <div className="flex-1">
              <label htmlFor="kardex-search" className="text-xs font-medium text-muted-foreground">Buscar</label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="kardex-search"
                  name="kardex-search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  placeholder="Producto, código o usuario…"
                  className="pl-10 rounded-full"
                />
              </div>
            </div>

            <div className="min-w-[160px]">
              <label htmlFor="kardex-branch" className="text-xs font-medium text-muted-foreground">Sucursal</label>
              <Select value={branchFilter} onValueChange={(value) => { setBranchFilter(value); setPage(1) }}>
                <SelectTrigger id="kardex-branch" className="rounded-full mt-1">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {activeTab === "movements" && (
              <>
                <div className="min-w-[140px]">
                  <label htmlFor="kardex-type" className="text-xs font-medium text-muted-foreground">Tipo</label>
                  <Select value={typeFilter} onValueChange={(value) => { setTypeFilter(value); setPage(1) }}>
                    <SelectTrigger id="kardex-type" className="rounded-full mt-1">
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="entrada">Entradas</SelectItem>
                      <SelectItem value="salida">Salidas</SelectItem>
                      <SelectItem value="transferencia">Transferencias</SelectItem>
                      <SelectItem value="ajuste">Ajustes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="min-w-[140px]">
                  <label htmlFor="kardex-source" className="text-xs font-medium text-muted-foreground">Fuente</label>
                  <Select value={sourceFilter} onValueChange={(value) => { setSourceFilter(value); setPage(1) }}>
                    <SelectTrigger id="kardex-source" className="rounded-full mt-1">
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="compra">Compra</SelectItem>
                      <SelectItem value="venta">Venta</SelectItem>
                      <SelectItem value="transferencia">Transferencia</SelectItem>
                      <SelectItem value="ajuste">Ajuste</SelectItem>
                      <SelectItem value="devolucion">Devolución</SelectItem>
                      <SelectItem value="retiro">Retiro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="min-w-[130px]">
                  <label htmlFor="kardex-start-date" className="text-xs font-medium text-muted-foreground">Desde</label>
                  <Input
                    id="kardex-start-date"
                    name="kardex-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => { setStartDate(e.target.value); setPage(1) }}
                    className="rounded-full mt-1"
                  />
                </div>

                <div className="min-w-[130px]">
                  <label htmlFor="kardex-end-date" className="text-xs font-medium text-muted-foreground">Hasta</label>
                  <Input
                    id="kardex-end-date"
                    name="kardex-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => { setEndDate(e.target.value); setPage(1) }}
                    className="rounded-full mt-1"
                  />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      {activeTab === "movements" ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="h-5 w-5" />
              Movimientos de Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-12 text-center text-muted-foreground" role="status" aria-live="polite">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                Cargando movimientos…
              </div>
            ) : movementsError ? (
              <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center" role="alert">
                <p className="text-sm text-destructive">{movementsError}</p>
                <Button variant="outline" size="sm" onClick={() => void fetchMovements()}>Reintentar</Button>
              </div>
            ) : movements.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No se encontraron movimientos</p>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead>Sucursal</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Fuente</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                        <TableHead className="text-right">Saldo</TableHead>
                        <TableHead>Referencia</TableHead>
                        <TableHead>Usuario</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movements.map((m) => (
                        <TableRow key={m.id}>
                          <TableCell className="text-sm whitespace-nowrap">
                            {formatDate(m.date)}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{m.productName}</p>
                              {m.productCode && (
                                <p className="text-xs text-muted-foreground">{m.productCode}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{m.branchName || "-"}</TableCell>
                          <TableCell>{getTypeBadge(m.type)}</TableCell>
                          <TableCell className="text-sm">{getSourceLabel(m.source)}</TableCell>
                          <TableCell className={`text-right font-mono font-semibold ${m.quantity > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {m.quantity > 0 ? "+" : ""}{m.quantity}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                            {m.stockBefore != null && m.stockAfter != null ? `${m.stockBefore} → ${m.stockAfter}` : "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {m.referenceCode || "-"}
                          </TableCell>
                          <TableCell className="text-sm">{m.userName}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile cards */}
                <div className="md:hidden space-y-3">
                  {movements.map((m) => (
                    <div key={m.id} className="rounded-xl border bg-card p-3 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-sm">{m.productName}</p>
                          <p className="text-xs text-muted-foreground">{m.branchName || "Sin sucursal"}</p>
                        </div>
                        <span className={`font-mono font-bold text-lg ${m.quantity > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                          {m.quantity > 0 ? "+" : ""}{m.quantity}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getTypeBadge(m.type)}
                        <span className="text-xs text-muted-foreground">{getSourceLabel(m.source)}</span>
                      </div>
                      {m.stockBefore != null && m.stockAfter != null ? (
                        <p className="text-xs tabular-nums text-muted-foreground">Saldo: {m.stockBefore} → {m.stockAfter}</p>
                      ) : null}
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{formatDate(m.date)}</span>
                        <span>{m.userName}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Mostrando {movements.length} de {total} movimientos
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="rounded-full"
                      >
                        Anterior
                      </Button>
                      <span className="flex items-center px-3 text-sm">
                        {page} / {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="rounded-full"
                      >
                        Siguiente
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Low Stock Alerts */
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Productos con Stock Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingAlerts ? (
              <div className="py-12 text-center text-muted-foreground" role="status" aria-live="polite">
                <RefreshCw className="mx-auto mb-2 h-6 w-6 animate-spin" />
                Cargando alertas…
              </div>
            ) : alertsError ? (
              <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center" role="alert">
                <p className="text-sm text-destructive">{alertsError}</p>
                <Button variant="outline" size="sm" onClick={() => void fetchAlerts()}>Reintentar</Button>
              </div>
            ) : alerts.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <TrendingDown className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No hay productos con stock por debajo del mínimo</p>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Sucursal</TableHead>
                        <TableHead className="text-right">Stock Actual</TableHead>
                        <TableHead className="text-right">Stock Mínimo</TableHead>
                        <TableHead className="text-right">Déficit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alerts.map((a) => (
                        <TableRow key={`${a.productId}-${a.branchId}`}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{a.productName}</p>
                              {a.productCode && (
                                <p className="text-xs text-muted-foreground">{a.productCode}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{a.category || "-"}</TableCell>
                          <TableCell className="text-sm">{a.branchName || "-"}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={a.currentStock === 0 ? "destructive" : "secondary"}>
                              {a.currentStock} {a.unit}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right text-sm">{a.minimumStock} {a.unit}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant="destructive">
                              -{a.deficit} {a.unit}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile cards */}
                <div className="md:hidden space-y-3">
                  {alerts.map((a) => (
                    <div key={`${a.productId}-${a.branchId}`} className="rounded-xl border bg-card p-3 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-sm">{a.productName}</p>
                          <p className="text-xs text-muted-foreground">{a.branchName || "Todas las sucursales"}</p>
                        </div>
                        <Badge variant="destructive">-{a.deficit}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-muted-foreground">Actual: <strong>{a.currentStock}</strong> {a.unit}</span>
                        <span className="text-muted-foreground">Mín: <strong>{a.minimumStock}</strong> {a.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
