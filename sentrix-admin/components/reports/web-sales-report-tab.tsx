"use client"

import { useEffect, useState } from "react"
import { Workbook } from "exceljs"
import { saveAs } from "file-saver"
import { apiFetchJson } from "@/lib/api-config"
import { formatCurrency, getPaymentColor, toLocalDateStr } from "@/lib/format-utils"
import { useToast } from "@/hooks/use-toast"
import { ReportFilters } from "@/components/reports/report-filters"
import { ReportSkeleton } from "@/components/reports/report-skeleton"
import { KPICard } from "@/components/reports/kpi-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DollarSign, ShoppingCart, ReceiptText, Ban, Clock3, Truck, Package2 } from "lucide-react"
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ComposedChart,
  BarChart,
  PieChart,
} from "@/components/reports/lazy-charts"

interface Branch {
  id: string
  name: string
}

interface WebSalesReportTabProps {
  branches: Branch[]
  isLoading: boolean
}

interface WebSalesData {
  totalSales: number
  totalOrders: number
  completedOrders: number
  pendingOrders: number
  cancelledOrders: number
  averageTicket: number
  cancellationRate: number
  itemsSold: number
  salesByDay: Array<{ date: string; total: number; orders: number }>
  ordersByStatus: Array<{ status: string; value: number }>
  salesByPaymentMethod: Array<{ method: string; total: number; count: number; percentage: number }>
  ordersByDeliveryMethod: Array<{ method: string; count: number }>
  topProducts: Array<{ name: string; quantity: number; total: number }>
  ordersList: Array<{
    id: string
    code: string
    customerName: string
    createdAt: string
    total: number
    businessStatus: "pending" | "completed" | "cancelled"
    paymentMethod: string
    deliveryMethod: string
    itemsCount: number
  }>
  comparison?: {
    totalSales: number
    totalOrders: number
    averageTicket: number
    completedOrders: number
  }
}

const STATUS_COLORS = ["#f59e0b", "#10b981", "#ef4444"]

function getStatusBadge(status: "pending" | "completed" | "cancelled") {
  switch (status) {
    case "completed":
      return { label: "Completado", className: "bg-emerald-600 hover:bg-emerald-600", variant: "default" as const }
    case "cancelled":
      return { label: "Cancelado", className: "", variant: "destructive" as const }
    case "pending":
    default:
      return { label: "Pendiente", className: "border-amber-500 text-amber-600", variant: "outline" as const }
  }
}

export function WebSalesReportTab({ branches }: WebSalesReportTabProps) {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date()
    date.setDate(1)
    return toLocalDateStr(date)
  })
  const [endDate, setEndDate] = useState(() => toLocalDateStr())
  const [selectedBranch, setSelectedBranch] = useState("all")
  const [comparisonEnabled, setComparisonEnabled] = useState(false)
  const [data, setData] = useState<WebSalesData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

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
      void fetchData()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [startDate, endDate, selectedBranch, comparisonEnabled, compareStartDate, compareEndDate])

  async function fetchData() {
    try {
      setIsLoading(true)
      const params = new URLSearchParams({
        startDate,
        endDate,
      })
      if (selectedBranch !== "all") params.append("branchId", selectedBranch)
      if (comparisonEnabled) {
        params.append("compare", "true")
        params.append("compareStartDate", compareStartDate)
        params.append("compareEndDate", compareEndDate)
      }

      const response = await apiFetchJson<WebSalesData>(`/api/reports/web-sales?${params.toString()}`)
      setData(response)
    } catch {
      toast({
        title: "Error al cargar reporte",
        description: "No se pudieron cargar las ventas web",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  function calculateTrend(current: number, previous?: number) {
    if (!previous || !comparisonEnabled) return undefined
    const value = previous === 0 ? 100 : ((current - previous) / previous) * 100
    return {
      value,
      isPositive: value >= 0,
      comparison: "vs período anterior",
    }
  }

  async function handleExport() {
    if (!data) return

    try {
      const wb = new Workbook()
      wb.creator = "Sistema Somme"

      const summarySheet = wb.addWorksheet("Resumen")
      summarySheet.addRow(["Reporte de Ventas Web"])
      summarySheet.addRow(["Período", `${startDate} al ${endDate}`])
      summarySheet.addRow([
        "Sucursal",
        selectedBranch === "all" ? "Todas" : branches.find((branch) => branch.id === selectedBranch)?.name ?? "Desconocida",
      ])
      summarySheet.addRow([])
      summarySheet.addRow(["Métrica", "Valor"])
      summarySheet.addRow(["Ventas completadas", data.totalSales])
      summarySheet.addRow(["Pedidos totales", data.totalOrders])
      summarySheet.addRow(["Pedidos completados", data.completedOrders])
      summarySheet.addRow(["Pedidos pendientes", data.pendingOrders])
      summarySheet.addRow(["Pedidos cancelados", data.cancelledOrders])
      summarySheet.addRow(["Ticket promedio", data.averageTicket])
      summarySheet.addRow(["Tasa de cancelación", `${data.cancellationRate}%`])
      summarySheet.addRow(["Items vendidos", data.itemsSold])

      const ordersSheet = wb.addWorksheet("Pedidos")
      ordersSheet.addRow(["Código", "Fecha", "Cliente", "Estado", "Método pago", "Entrega", "Items", "Total"])
      data.ordersList.forEach((order) => {
        ordersSheet.addRow([
          order.code,
          order.createdAt,
          order.customerName,
          order.businessStatus,
          order.paymentMethod,
          order.deliveryMethod,
          order.itemsCount,
          order.total,
        ])
      })

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })
      saveAs(blob, `reporte-ventas-web-${startDate}-${endDate}.xlsx`)

      toast({
        title: "Reporte exportado",
        description: "El archivo Excel se descargó correctamente",
      })
    } catch {
      toast({
        title: "Error al exportar",
        description: "No se pudo generar el archivo Excel",
        variant: "destructive",
      })
    }
  }

  if (isLoading && !data) {
    return <ReportSkeleton />
  }

  return (
    <div className="space-y-6">
      <ReportFilters
        viewKey="webSales"
        startDate={startDate}
        endDate={endDate}
        selectedBranch={selectedBranch}
        branches={branches}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onBranchChange={setSelectedBranch}
        onExport={handleExport}
        onRefresh={fetchData}
        showComparison
        comparisonEnabled={comparisonEnabled}
        onComparisonToggle={() => setComparisonEnabled(!comparisonEnabled)}
        compareStartDate={compareStartDate}
        compareEndDate={compareEndDate}
        onCompareStartDateChange={setCompareStartDate}
        onCompareEndDateChange={setCompareEndDate}
        isLoading={isLoading}
      />

      <div className="grid gap-4 md:grid-cols-4">
        <KPICard
          title="Ventas Web"
          value={data?.totalSales ?? 0}
          icon={DollarSign}
          format="currency"
          trend={calculateTrend(data?.totalSales ?? 0, data?.comparison?.totalSales)}
        />
        <KPICard
          title="Pedidos"
          value={data?.totalOrders ?? 0}
          icon={ShoppingCart}
          format="number"
          trend={calculateTrend(data?.totalOrders ?? 0, data?.comparison?.totalOrders)}
        />
        <KPICard
          title="Ticket Promedio"
          value={data?.averageTicket ?? 0}
          icon={ReceiptText}
          format="currency"
          trend={calculateTrend(data?.averageTicket ?? 0, data?.comparison?.averageTicket)}
        />
        <KPICard
          title="Cancelación"
          value={data?.cancellationRate ?? 0}
          icon={Ban}
          format="percent"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completados</CardTitle>
            <Package2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.completedOrders ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">Pedidos cerrados con éxito</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendientes</CardTitle>
            <Clock3 className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.pendingOrders ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">Pedidos aún por cerrar</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Items Vendidos</CardTitle>
            <Truck className="h-4 w-4 text-sky-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.itemsSold ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">Unidades despachadas en web</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tendencia diaria</CardTitle>
            <CardDescription>Ventas web completadas por día</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={data?.salesByDay ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Area yAxisId="left" type="monotone" dataKey="total" fill="#10b98120" stroke="#10b981" name="Ventas" />
                <Bar yAxisId="right" dataKey="orders" fill="#3b82f6" name="Pedidos" radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pedidos por estado</CardTitle>
            <CardDescription>Distribución del flujo de pedidos web</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={data?.ordersByStatus ?? []} dataKey="value" nameKey="status" outerRadius={100} label>
                  {(data?.ordersByStatus ?? []).map((entry, index) => (
                    <Cell key={`${entry.status}-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Métodos de pago</CardTitle>
            <CardDescription>Ingresos completados por forma de pago</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data?.salesByPaymentMethod ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="method" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Ventas" radius={[4, 4, 0, 0]}>
                  {(data?.salesByPaymentMethod ?? []).map((entry, index) => (
                    <Cell key={`${entry.method}-${index}`} fill={getPaymentColor(entry.method)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top productos web</CardTitle>
            <CardDescription>Productos con mayor facturación</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data?.topProducts ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay productos vendidos en el período.</p>
            ) : (
              (data?.topProducts ?? []).map((product) => (
                <div key={product.name} className="flex items-center justify-between rounded-xl border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{product.quantity} unidades</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold">{formatCurrency(product.total)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Listado de pedidos web</CardTitle>
          <CardDescription>Detalle de pedidos del período seleccionado</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Pago</TableHead>
                  <TableHead>Entrega</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.ordersList ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                      No hay pedidos web en este período.
                    </TableCell>
                  </TableRow>
                ) : (
                  (data?.ordersList ?? []).map((order) => {
                    const statusMeta = getStatusBadge(order.businessStatus)
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono font-medium">{order.code}</TableCell>
                        <TableCell>{new Date(order.createdAt).toLocaleDateString("es-BO")}</TableCell>
                        <TableCell>{order.customerName}</TableCell>
                        <TableCell>
                          <Badge variant={statusMeta.variant} className={statusMeta.className}>
                            {statusMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell>{order.paymentMethod}</TableCell>
                        <TableCell>{order.deliveryMethod === "pickup" ? "Recojo" : "Envío"}</TableCell>
                        <TableCell>{order.itemsCount}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(order.total)}</TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
