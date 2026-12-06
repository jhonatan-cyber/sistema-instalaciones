"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { formatCurrency, formatPaymentLabel, toLocalDateStr } from "@/lib/format-utils"
import {
  BRANCH_STATE_LEGEND,
  getBranchBarFill,
  getBranchState,
} from "@/lib/branch-state"
import {
  getHiddenPaymentPercentage,
  getPaymentBarColor,
  getPaymentBarOpacity,
  hasHiddenMethods,
  toggleHiddenMethod,
} from "@/lib/payment-method-state"
import { TrendingUp, ShoppingCart, Users, DollarSign, Package2, Target, Percent, ChevronLeft, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { apiFetchJson } from "@/lib/api-config"
import { ReportFilters } from "@/components/reports/report-filters"
import { ReportSkeleton } from "@/components/reports/report-skeleton"
import { KPICard } from "@/components/reports/kpi-card"
import { useToast } from "@/hooks/use-toast"
import { exportSalesReportPDF } from "@/lib/export-sales-report-pdf"
import { exportSalesReportExcel } from "@/lib/export-sales-report-excel"
import {
  ReportSaleDetailDialog,
  type ReportSaleRow,
} from "@/components/reports/report-sale-detail-dialog"
import {
  LazyBarChart,
  LazyLineChart,
  LazyPieChart,
  LazyAreaChart,
  Bar,
  Line,
  Pie,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  ComposedChart,
} from "@/components/charts/lazy-charts"

interface Branch {
  id: string
  name: string
}

interface SalesReportTabProps {
  branches: Branch[]
  isLoading: boolean
}

const SALES_PER_PAGE = 10

interface SalesData {
  totalSales: number
  totalOrders: number
  averageTicket: number
  totalCustomers: number
  totalItems: number
  cancelledSales: number
  totalInvestment: number
  totalProfit: number
  profitMargin: number
  salesByDay: { date: string; total: number; orders: number }[]
  topProducts: { name: string; quantity: number; total: number; investment: number; profit: number }[]
  salesByBranch: { branch: string; total: number; count?: number }[]
  salesByPaymentMethod: { method: string; total: number; count: number; percentage: number }[]
  salesByHour: { hour: string; total: number; orders: number }[]
  salesList: {
    id: string; date: string; client: string; seller: string; branch: string;
    paymentMethod: string;
    payments?: { method: string; amount: number }[] | null;
    products: string; subtotal: number; discount: number; total: number;
    investment: number; profit: number;
  }[]
  comparison?: {
    totalSales: number
    totalOrders: number
    averageTicket: number
    totalCustomers: number
  }
}

export function SalesReportTab({ branches, isLoading: branchesLoading }: SalesReportTabProps) {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date()
    date.setDate(1)
    return toLocalDateStr(date)
  })
  const [endDate, setEndDate] = useState(() => toLocalDateStr())
  const [selectedBranch, setSelectedBranch] = useState("all")
  const [comparisonEnabled, setComparisonEnabled] = useState(false)
  const [salesData, setSalesData] = useState<SalesData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hiddenPaymentMethods, setHiddenPaymentMethods] = useState<Set<string>>(() => new Set())
  // Sucursal enfocada desde el miniBar/tabla de sucursales (null = todas)
  const [focusedBranch, setFocusedBranch] = useState<string | null>(null)
  // Venta seleccionada para el modal de detalle
  const [detailSale, setDetailSale] = useState<ReportSaleRow | null>(null)
  const [salesPage, setSalesPage] = useState(1)
  const { toast } = useToast()

  // Comparison month range — default: previous month
  const [compareStartDate, setCompareStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return toLocalDateStr(new Date(d.getFullYear(), d.getMonth(), 1))
  })
  const [compareEndDate, setCompareEndDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return toLocalDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0))
  })

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchSalesData()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [startDate, endDate, selectedBranch, comparisonEnabled, compareStartDate, compareEndDate])

  async function fetchSalesData() {
    try {
      setIsLoading(true)
      setSalesPage(1)
      setHiddenPaymentMethods(new Set())
      setFocusedBranch(null)
      const params = new URLSearchParams()
      params.append("startDate", startDate)
      params.append("endDate", endDate)
      if (selectedBranch !== "all") params.append("branchId", selectedBranch)
      if (comparisonEnabled) {
        params.append("compare", "true")
        params.append("compareStartDate", compareStartDate)
        params.append("compareEndDate", compareEndDate)
      }

      const data = await apiFetchJson<SalesData>(`/api/reports/sales?${params.toString()}`)
      setSalesData(data)
    } catch (error) {
      toast({
        title: "Error al cargar datos",
        description: "No se pudieron cargar los datos del reporte",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    if (!salesData) return

    try {
      const branchName =
        selectedBranch === "all"
          ? "Todas las sucursales"
          : branches.find((b) => b.id === selectedBranch)?.name || "Desconocida"

      exportSalesReportPDF(salesData, {
        startDate,
        endDate,
        branchName,
      })

      toast({
        title: "PDF exportado",
        description: "El PDF se ha descargado correctamente",
      })
    } catch (error) {
      toast({
        title: "Error al exportar",
        description: "No se pudo generar el PDF",
        variant: "destructive",
      })
    }
  }

  const handleExportExcel = async () => {
    if (!salesData) return
    try {
      const branchName =
        selectedBranch === "all"
          ? "Todas las sucursales"
          : branches.find((b) => b.id === selectedBranch)?.name || "Desconocida"
      await exportSalesReportExcel(salesData, {
        startDate,
        endDate,
        branchName,
      })
      toast({ title: "Excel exportado", description: "El archivo Excel se ha descargado correctamente" })
    } catch {
      toast({ title: "Error al exportar", description: "No se pudo generar el archivo Excel", variant: "destructive" })
    }
  }

  const calculateTrend = (current: number, previous?: number) => {
    if (!previous || !comparisonEnabled) return undefined
    const change = ((current - previous) / previous) * 100
    return {
      value: change,
      isPositive: change >= 0,
      comparison: "vs período anterior"
    }
  }

  // Toggle de sucursal enfocada (fila de la tabla). Recharts pasa
  // { payload: dato } en el click de una barra; la fila pasa el dato directo.
  function toggleFocusedBranch(entry: unknown) {
    const item = (entry as { payload?: unknown })?.payload ?? entry
    const branch = (item as { branch?: string })?.branch
    if (!branch) return
    setFocusedBranch((prev) => (prev === branch ? null : branch))
  }

  // Click en una barra del miniBar: abre el detalle de la primera venta de
  // esa sucursal; si la sucursal no está en el listado (límite de filas),
  // cae al filtro de la tabla como fallback.
  function handleBranchBarClick(entry: unknown) {
    const item = (entry as { payload?: unknown })?.payload ?? entry
    const branch = (item as { branch?: string })?.branch
    if (!branch) return
    const firstSale = (salesData?.salesList || []).find((s) => s.branch === branch)
    if (firstSale) {
      setDetailSale(firstSale)
    } else {
      toggleFocusedBranch(entry)
    }
  }

  // Nombre de la sucursal del filtro global del reporte (si hay uno)
  const globalBranchName =
    selectedBranch !== "all"
      ? branches.find((b) => b.id === selectedBranch)?.name || "Desconocida"
      : null

  // Datos del miniBar: todas las sucursales, o la única del filtro global
  // (mismo fallback que el PDF exportado).
  const branchChartData =
    selectedBranch === "all"
      ? salesData?.salesByBranch || []
      : [
          {
            branch: globalBranchName || "Desconocida",
            total: salesData?.totalSales || 0,
            count: salesData?.totalOrders || 0,
          },
        ]

  // Estado de la sucursal (filtrada/venta abierta/normal) compartido entre
  // barra, fila y leyenda.
  const hasBranchActiveState = focusedBranch !== null || detailSale !== null

  function branchBarFill(branch: string) {
    return getBranchBarFill(
      {
        branch,
        focusedBranch,
        globalBranchName,
        detailSaleBranch: detailSale?.branch ?? null,
      },
      hasBranchActiveState,
    )
  }

  // Con foco en la tabla, se mantiene visible también la sucursal de la venta
  // abierta en el modal, para que su resaltado ámbar siga la navegación
  // anterior/siguiente dentro de la misma sucursal.
  const branchRows = focusedBranch
    ? branchChartData.filter(
        (item) =>
          item.branch === focusedBranch || (detailSale && item.branch === detailSale.branch),
      )
    : branchChartData

  // Porcentaje del total que representan los métodos ocultos (para el tooltip
  // del pie, igual que el BarChart del dashboard).
  const totalPaymentMethodAmount = (salesData?.salesByPaymentMethod || []).reduce(
    (sum, item) => sum + item.total,
    0,
  )
  const hiddenPaymentPercentage = getHiddenPaymentPercentage(
    salesData?.salesByPaymentMethod || [],
    hiddenPaymentMethods,
    totalPaymentMethodAmount,
  )

  const reportSales = salesData?.salesList || []
  const totalSalesPages = Math.max(1, Math.ceil(reportSales.length / SALES_PER_PAGE))
  const salesPageStart = (salesPage - 1) * SALES_PER_PAGE
  const paginatedReportSales = reportSales.slice(
    salesPageStart,
    salesPageStart + SALES_PER_PAGE,
  )

  if (isLoading && !salesData) {
    return <ReportSkeleton />
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <ReportFilters
        viewKey="sales"
        startDate={startDate}
        endDate={endDate}
        selectedBranch={selectedBranch}
        branches={branches}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onBranchChange={setSelectedBranch}
        onExport={handleExport}
        onExportExcel={handleExportExcel}
        onRefresh={fetchSalesData}
        showComparison
        comparisonEnabled={comparisonEnabled}
        onComparisonToggle={() => setComparisonEnabled(!comparisonEnabled)}
        compareStartDate={compareStartDate}
        compareEndDate={compareEndDate}
        onCompareStartDateChange={setCompareStartDate}
        onCompareEndDateChange={setCompareEndDate}
        isLoading={isLoading}
      />

      {/* KPIs Mejorados */}
      <div className="grid gap-4 md:grid-cols-4">
        <KPICard
          title="Total Ventas"
          value={salesData?.totalSales || 0}
          icon={DollarSign}
          format="currency"
          trend={calculateTrend(salesData?.totalSales || 0, salesData?.comparison?.totalSales)}
        />
        <KPICard
          title="Total Órdenes"
          value={salesData?.totalOrders || 0}
          icon={ShoppingCart}
          format="number"
          trend={calculateTrend(salesData?.totalOrders || 0, salesData?.comparison?.totalOrders)}
        />
        <KPICard
          title="Ticket Promedio"
          value={salesData?.averageTicket || 0}
          icon={TrendingUp}
          format="currency"
          trend={calculateTrend(salesData?.averageTicket || 0, salesData?.comparison?.averageTicket)}
        />
        <KPICard
          title="Clientes"
          value={salesData?.totalCustomers || 0}
          icon={Users}
          format="number"
          trend={calculateTrend(salesData?.totalCustomers || 0, salesData?.comparison?.totalCustomers)}
        />
      </div>

      {/* KPIs Secundarios */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Items Vendidos</CardTitle>
            <Package2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{salesData?.totalItems || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Unidades totales</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas Canceladas</CardTitle>
            <Target className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{salesData?.cancelledSales || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Órdenes anuladas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasa de Conversión</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {salesData && salesData.totalOrders > 0
                ? `${((salesData.totalOrders / (salesData.totalOrders + (salesData.cancelledSales || 0))) * 100).toFixed(1)}%`
                : "0%"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Órdenes exitosas</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Ventas por día con área */}
        <Card>
          <CardHeader>
            <CardTitle>Tendencia de Ventas</CardTitle>
            <CardDescription>Ventas diarias en el período seleccionado</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={salesData?.salesByDay || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.date}</p>
                        <p className="text-muted-foreground">Total: <span className="font-medium text-emerald-600">{formatCurrency(d.total)}</span></p>
                        <p className="text-muted-foreground">Órdenes: <span className="font-medium text-blue-600">{d.orders}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Area yAxisId="left" type="monotone" dataKey="total" fill="#10b98120" stroke="#10b981" name="Total (Bs)" />
                <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#3b82f6" name="Órdenes" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Productos más vendidos */}
        <Card>
          <CardHeader>
            <CardTitle>Top 10 Productos</CardTitle>
            <CardDescription>Productos con mayor volumen de ventas</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LazyBarChart data={salesData?.topProducts?.slice(0, 10) || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.name}</p>
                        <p className="text-muted-foreground">Cantidad: <span className="font-medium text-blue-600">{d.quantity} unid.</span></p>
                        <p className="text-muted-foreground">Ingresos: <span className="font-medium text-emerald-600">{formatCurrency(d.total)}</span></p>
                        <p className="text-muted-foreground">Inversión: <span className="font-medium text-red-500">{formatCurrency(d.investment)}</span></p>
                        <p className="text-muted-foreground">Ganancia: <span className="font-medium text-foreground">{formatCurrency(d.profit)}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Bar dataKey="quantity" fill="#3b82f6" name="Cantidad" />
              </LazyBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Ventas por método de pago */}
        <Card>
          <CardHeader>
            <CardTitle>Ventas por Método de Pago</CardTitle>
            <CardDescription>Distribución según forma de pago</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="w-full lg:w-[56%]">
                <ResponsiveContainer width="100%" height={300}>
                  <LazyPieChart>
                    <Pie
                      data={salesData?.salesByPaymentMethod || []}
                      dataKey="total"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={(entry) => {
                      const e = entry as unknown as { method?: string; total?: number };
                      return `${formatPaymentLabel(e.method ?? "")}: ${formatCurrency(e.total ?? 0)}`;
                    }}
                    >
                      {(salesData?.salesByPaymentMethod || []).map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={getPaymentBarColor(
                            entry.method,
                            hiddenPaymentMethods.has(entry.method),
                          )}
                          opacity={getPaymentBarOpacity(
                            hiddenPaymentMethods.has(entry.method),
                          )}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null
                        const d = payload[0].payload
                        return (
                          <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                            <p className="font-semibold">{formatPaymentLabel(d.method)}</p>
                            <p className="text-muted-foreground">Total: <span className="font-medium text-foreground">{formatCurrency(d.total)}</span></p>
                            <p className="text-muted-foreground">Transacciones: <span className="font-medium text-foreground">{d.count}</span></p>
                            <p className="text-muted-foreground">% del total: <span className="font-medium text-foreground">{d.percentage?.toFixed(1)}%</span></p>
                            {hasHiddenMethods(hiddenPaymentMethods) && (
                              <p className="text-muted-foreground">
                                Oculto: <span className="font-medium text-foreground">{hiddenPaymentPercentage.toFixed(1)}% del total</span>
                              </p>
                            )}
                          </div>
                        )
                      }}
                    />
                  </LazyPieChart>
                </ResponsiveContainer>
              </div>

              {/* Leyenda interactiva: click para ocultar/mostrar métodos en el pie */}
              <div className="space-y-1.5 lg:w-[44%]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">
                    Click en un método para ocultarlo/mostrarlo
                  </span>
                  {hasHiddenMethods(hiddenPaymentMethods) && (
                    <button
                      type="button"
                      onClick={() => setHiddenPaymentMethods(new Set())}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      Mostrar todos
                    </button>
                  )}
                </div>
                {[...(salesData?.salesByPaymentMethod || [])]
                  .sort((a, b) => b.total - a.total)
                  .map((item) => {
                    const isHidden = hiddenPaymentMethods.has(item.method)
                    return (
                      <button
                        type="button"
                        key={`legend-${item.method}`}
                        onClick={() => {
                          setHiddenPaymentMethods((prev) =>
                            toggleHiddenMethod(prev, item.method),
                          )
                        }}
                        aria-pressed={!isHidden}
                        className={`flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left transition-opacity hover:bg-muted/50 ${
                          isHidden ? "opacity-40" : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            data-color={getPaymentBarColor(item.method, isHidden)}
                            style={{ backgroundColor: getPaymentBarColor(item.method, isHidden) }}
                          />
                          <span
                            className={`truncate text-xs ${
                              isHidden ? "text-muted-foreground line-through" : "text-foreground"
                            }`}
                          >
                            {formatPaymentLabel(item.method)}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-medium leading-none">{formatCurrency(item.total)}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {item.percentage?.toFixed(1)}%
                          </p>
                        </div>
                      </button>
                    )
                  })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ventas por hora */}
        <Card>
          <CardHeader>
            <CardTitle>Ventas por Hora del Día</CardTitle>
            <CardDescription>Horas pico de ventas</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LazyAreaChart data={salesData?.salesByHour || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.hour}</p>
                        <p className="text-muted-foreground">Total: <span className="font-medium text-emerald-600">{formatCurrency(d.total)}</span></p>
                        <p className="text-muted-foreground">Órdenes: <span className="font-medium text-foreground">{d.orders}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="total" stroke="#10b981" fill="#10b98140" name="Total (Bs)" />
              </LazyAreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Ventas por sucursal (si aplica) */}
      {salesData && branchChartData.length > 0 && salesData.totalSales > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Ventas por Sucursal</CardTitle>
            <CardDescription>
              {selectedBranch === "all"
                ? "Comparación de rendimiento entre sucursales"
                : `Rendimiento de ${globalBranchName || "la sucursal"}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="w-full lg:w-[56%]">
                <ResponsiveContainer width="100%" height={300}>
                  <LazyBarChart data={branchChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="branch" />
                    <YAxis />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null
                        const d = payload[0].payload
                        return (
                          <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                            <p className="font-semibold">{d.branch}</p>
                            <p className="text-muted-foreground">Total ventas: <span className="font-medium text-emerald-600">{formatCurrency(d.total)}</span></p>
                            <p className="text-muted-foreground">Transacciones: <span className="font-medium text-foreground">{d.count}</span></p>
                          </div>
                        )
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="total"
                      name="Total (Bs)"
                      radius={[4, 4, 0, 0]}
                      fill="#10b981"
                      cursor="pointer"
                      onClick={handleBranchBarClick}
                    >
                      {branchChartData.map((entry) => (
                        <Cell
                          key={`branch-cell-${entry.branch}`}
                          fill={branchBarFill(entry.branch)}
                          opacity={focusedBranch !== null || detailSale ? 0.9 : 1}
                          cursor="pointer"
                          onClick={() => handleBranchBarClick(entry)}
                        />
                      ))}
                    </Bar>
                  </LazyBarChart>
                </ResponsiveContainer>
                <p className="mt-1 text-center text-[11px] text-muted-foreground">
                  Click en una barra para ver la primera venta de esa sucursal
                </p>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  {BRANCH_STATE_LEGEND.map((item) => (
                    <span key={item.state} className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Tabla de montos por sucursal (filtrable) */}
              <div className="w-full lg:w-[44%] space-y-2">
                {focusedBranch && (
                  <button
                    type="button"
                    onClick={() => setFocusedBranch(null)}
                    className="w-full rounded-md border border-emerald-600/50 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    Mostrar todas las sucursales
                  </button>
                )}
                {branchRows
                  .slice()
                  .sort((a, b) => b.total - a.total)
                  .map((item) => {
                    const percentage =
                      salesData.totalSales > 0
                        ? (item.total / salesData.totalSales) * 100
                        : 0
                    // Estado sincronizado con el miniBar: filtrada (tabla o
                    // filtro global) → esmeralda; venta abierta en el modal
                    // → ámbar; resto → normal.
                    const rowState = getBranchState({
                      branch: item.branch,
                      focusedBranch,
                      globalBranchName,
                      detailSaleBranch: detailSale?.branch ?? null,
                    })
                    const isFiltered = rowState === "filtered"
                    const isDetail = rowState === "detail"
                    return (
                      <button
                        type="button"
                        key={`branch-${item.branch}`}
                        onClick={() => toggleFocusedBranch(item)}
                        aria-pressed={focusedBranch === item.branch}
                        data-state={rowState}
                        className={`flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left transition-colors ${
                          isFiltered
                            ? "border-emerald-600 bg-emerald-50"
                            : isDetail
                              ? "border-amber-500 bg-amber-50"
                              : "hover:border-emerald-600/40 hover:bg-emerald-50/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              isFiltered
                                ? "bg-emerald-600"
                                : isDetail
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                          />
                          <span className="truncate text-xs font-medium">
                            {item.branch}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {item.count ?? 0} venta(s)
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-medium leading-none">
                            {formatCurrency(item.total)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {percentage.toFixed(1)}%
                          </p>
                        </div>
                      </button>
                    )
                  })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Listado de ventas */}
      {salesData?.salesList && salesData.salesList.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Listado de Ventas</CardTitle>
            <CardDescription>
              {salesData.salesList.length} ventas en el período seleccionado · Click en una fila para ver el detalle
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#ID</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead>Pago</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">Desc.</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Inversión</TableHead>
                    <TableHead className="text-right">Ganancia</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReportSales.map((s) => (
                    <TableRow
                      key={s.id}
                      onClick={() => setDetailSale(s)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell className="font-mono text-xs">{s.id}</TableCell>
                      <TableCell className="text-sm whitespace-nowrap">
                        {new Date(s.date).toLocaleDateString("es-BO")}
                      </TableCell>
                      <TableCell className="text-sm">{s.client}</TableCell>
                      <TableCell className="text-sm">{s.seller}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{s.branch}</Badge>
                      </TableCell>
                      <TableCell>
                        {Array.isArray(s.payments) && s.payments.length > 1 ? (
                          <span className="flex flex-col gap-0.5">
                            <Badge variant="secondary" className="text-xs w-fit capitalize">Mixto</Badge>
                            <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                              {s.payments
                                .map((p) => `${formatPaymentLabel(p.method)} ${formatCurrency(p.amount)}`)
                                .join(" + ")}
                            </span>
                          </span>
                        ) : (
                          <Badge variant="secondary" className="text-xs capitalize">{s.paymentMethod}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(s.subtotal)}</TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {s.discount > 0 ? formatCurrency(s.discount) : "-"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{formatCurrency(s.total)}</TableCell>
                      <TableCell className="text-right text-sm text-red-500">{formatCurrency(s.investment)}</TableCell>
                      <TableCell className="text-right text-sm font-medium text-emerald-600">
                        {formatCurrency(s.profit)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {totalSalesPages > 1 && (
              <nav
                aria-label="Paginación del listado de ventas"
                className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-center text-sm text-muted-foreground sm:text-left">
                  Mostrando {salesPageStart + 1}–{Math.min(salesPageStart + SALES_PER_PAGE, reportSales.length)} de {reportSales.length} ventas
                </p>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => setSalesPage((page) => Math.max(1, page - 1))}
                    disabled={salesPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Anterior
                  </Button>
                  <span className="col-span-2 row-start-1 text-center text-sm font-medium sm:col-auto sm:row-auto sm:px-2">
                    Página {salesPage} de {totalSalesPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => setSalesPage((page) => Math.min(totalSalesPages, page + 1))}
                    disabled={salesPage === totalSalesPages}
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </nav>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal de detalle de venta con desglose por sucursal */}
      <ReportSaleDetailDialog
        open={detailSale !== null}
        onOpenChange={(open) => {
          if (!open) setDetailSale(null)
        }}
        sale={detailSale}
        branchSales={
          detailSale
            ? (salesData?.salesList || []).filter((s) => s.branch === detailSale.branch)
            : []
        }
        onNavigate={setDetailSale}
      />
    </div>
  )
}
