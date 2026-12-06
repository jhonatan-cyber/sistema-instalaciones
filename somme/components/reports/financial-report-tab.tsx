"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { formatCurrency, toLocalDateStr } from "@/lib/format-utils"
import { TrendingUp, TrendingDown, DollarSign, Receipt, Wallet, CreditCard, ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import { apiFetchJson } from "@/lib/api-config"
import { ReportFilters } from "@/components/reports/report-filters"
import { ReportSkeleton } from "@/components/reports/report-skeleton"
import { KPICard } from "@/components/reports/kpi-card"
import { useToast } from "@/hooks/use-toast"
import { Workbook } from 'exceljs'
import { saveAs } from 'file-saver'
import { exportFinancialReportPDF } from "@/lib/export-financial-report-pdf"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ComposedChart,
} from "@/components/reports/lazy-charts"

interface Branch {
  id: string
  name: string
}

interface FinancialReportTabProps {
  branches: Branch[]
  isLoading: boolean
}

interface FinancialData {
  totalIncome: number
  totalExpenses: number
  totalPurchases: number
  netProfit: number
  profitMargin: number
  roi: number
  accountsReceivable: number
  accountsPayable: number
  incomeByDay: { date: string; income: number; expenses: number; profit: number }[]
  expensesByCategory: { category: string; amount: number }[]
  incomeByPaymentMethod: { method: string; amount: number }[]
  cashFlow: { date: string; inflow: number; outflow: number; balance: number }[]
  profitByBranch: { branch: string; income: number; expenses: number; profit: number }[]
  comparison?: {
    totalIncome: number
    totalExpenses: number
    netProfit: number
    profitMargin: number
  }
}

const COLORS = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"]

export function FinancialReportTab({ branches, isLoading: branchesLoading }: FinancialReportTabProps) {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date()
    date.setDate(1)
    return toLocalDateStr(date)
  })
  const [endDate, setEndDate] = useState(() => toLocalDateStr())
  const [selectedBranch, setSelectedBranch] = useState("all")
  const [comparisonEnabled, setComparisonEnabled] = useState(false)
  const [financialData, setFinancialData] = useState<FinancialData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchFinancialData()
    }, 300)
    
    return () => clearTimeout(timeoutId)
  }, [startDate, endDate, selectedBranch, comparisonEnabled])

  async function fetchFinancialData() {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      params.append("startDate", startDate)
      params.append("endDate", endDate)
      if (selectedBranch !== "all") {
        params.append("branchId", selectedBranch)
      }
      if (comparisonEnabled) {
        params.append("compare", "true")
      }

      const data = await apiFetchJson<FinancialData>(`/api/reports/financial?${params.toString()}`)
      setFinancialData(data)
    } catch (error) {
      toast({
        title: "Error al cargar datos",
        description: "No se pudieron cargar los datos financieros",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const branchName = selectedBranch === "all" ? "Todas" : branches.find(b => b.id === selectedBranch)?.name || "-"

  const handleExportPDF = () => {
    if (!financialData) return
    try {
      exportFinancialReportPDF(financialData, { startDate, endDate, branchName })
      toast({ title: "PDF exportado correctamente" })
    } catch {
      toast({ title: "Error al exportar PDF", variant: "destructive" })
    }
  }

  const handleExportExcel = async () => {
    if (!financialData) return

    try {
      const wb = new Workbook()
      wb.creator = "Sistema Somme"

      // Hoja de resumen
      const summarySheet = wb.addWorksheet("Resumen")
      summarySheet.addRow(["Reporte Financiero"])
      summarySheet.addRow(["Período", `${startDate} al ${endDate}`])
      summarySheet.addRow(["Sucursal", branchName])
      summarySheet.addRow([])
      summarySheet.addRow(["Métrica", "Valor"])
      summarySheet.addRow(["Total Ingresos", formatCurrency(financialData.totalIncome)])
      summarySheet.addRow(["Total Gastos", formatCurrency(financialData.totalExpenses)])
      summarySheet.addRow(["Total Compras", formatCurrency(financialData.totalPurchases)])
      summarySheet.addRow(["Ganancia Neta", formatCurrency(financialData.netProfit)])
      summarySheet.addRow(["Margen de Ganancia", `${financialData.profitMargin.toFixed(2)}%`])
      summarySheet.addRow(["ROI", `${financialData.roi.toFixed(2)}%`])

      // Hoja de flujo diario
      const dailySheet = wb.addWorksheet("Flujo Diario")
      dailySheet.addRow(["Fecha", "Ingresos", "Gastos", "Ganancia"])
      financialData.incomeByDay.forEach(d => {
        dailySheet.addRow([d.date, d.income, d.expenses, d.profit])
      })

      // Descargar
      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })
      saveAs(blob, `reporte-financiero-${startDate}-${endDate}.xlsx`)

      toast({ title: "Excel exportado correctamente" })
    } catch {
      toast({ title: "Error al exportar Excel", variant: "destructive" })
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

  if (isLoading && !financialData) {
    return <ReportSkeleton />
  }

  const isProfit = (financialData?.netProfit || 0) >= 0

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <ReportFilters
        viewKey="financial"
        startDate={startDate}
        endDate={endDate}
        selectedBranch={selectedBranch}
        branches={branches}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onBranchChange={setSelectedBranch}
        onExport={handleExportPDF}
        onExportExcel={handleExportExcel}
        onRefresh={fetchFinancialData}
        showComparison
        comparisonEnabled={comparisonEnabled}
        onComparisonToggle={() => setComparisonEnabled(!comparisonEnabled)}
        isLoading={isLoading}
      />

      {/* KPIs Principales */}
      <div className="grid gap-4 md:grid-cols-4">
        <KPICard
          title="Ingresos Totales"
          value={financialData?.totalIncome || 0}
          icon={ArrowUpCircle}
          format="currency"
          trend={calculateTrend(financialData?.totalIncome || 0, financialData?.comparison?.totalIncome)}
        />
        <KPICard
          title="Gastos Totales"
          value={financialData?.totalExpenses || 0}
          icon={ArrowDownCircle}
          format="currency"
          trend={calculateTrend(financialData?.totalExpenses || 0, financialData?.comparison?.totalExpenses)}
        />
        <KPICard
          title="Ganancia Neta"
          value={financialData?.netProfit || 0}
          icon={isProfit ? TrendingUp : TrendingDown}
          format="currency"
          trend={calculateTrend(financialData?.netProfit || 0, financialData?.comparison?.netProfit)}
        />
        <KPICard
          title="Margen de Ganancia"
          value={financialData?.profitMargin || 0}
          icon={DollarSign}
          format="percent"
          trend={calculateTrend(financialData?.profitMargin || 0, financialData?.comparison?.profitMargin)}
        />
      </div>

      {/* KPIs Secundarios */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compras</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(financialData?.totalPurchases || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">Inversión en inventario</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cuentas por Cobrar</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{formatCurrency(financialData?.accountsReceivable || 0)}</div>
            <p className="mt-1 text-xs text-muted-foreground">Crédito utilizado por clientes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cuentas por Pagar</CardTitle>
            <ArrowDownCircle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{formatCurrency(financialData?.accountsPayable || 0)}</div>
            <p className="mt-1 text-xs text-muted-foreground">Compras aún no pagadas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROI</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{financialData?.roi.toFixed(1) || 0}%</div>
            <p className="text-xs text-muted-foreground mt-1">Retorno de inversión</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ratio I/G</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {financialData && financialData.totalExpenses > 0
                ? `${(financialData.totalIncome / financialData.totalExpenses).toFixed(2)}:1`
                : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Ingresos por cada Bs gastado</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos Mejorados */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Ingresos vs Gastos con área */}
        <Card>
          <CardHeader>
            <CardTitle>Ingresos vs Gastos</CardTitle>
            <CardDescription>Evolución de ingresos y gastos</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={financialData?.incomeByDay || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.date}</p>
                        <p className="text-muted-foreground">Ingresos: <span className="font-medium text-emerald-600">{formatCurrency(d.income)}</span></p>
                        <p className="text-muted-foreground">Gastos: <span className="font-medium text-red-500">{formatCurrency(d.expenses)}</span></p>
                        <p className="text-muted-foreground">Ganancia: <span className="font-medium text-blue-600">{formatCurrency(d.profit)}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="income" fill="#10b98120" stroke="#10b981" name="Ingresos" />
                <Area type="monotone" dataKey="expenses" fill="#ef444420" stroke="#ef4444" name="Gastos" />
                <Line type="monotone" dataKey="profit" stroke="#3b82f6" strokeWidth={2} name="Ganancia" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Flujo de caja */}
        <Card>
          <CardHeader>
            <CardTitle>Flujo de Caja</CardTitle>
            <CardDescription>Entradas y salidas acumuladas</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={financialData?.cashFlow || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.date}</p>
                        <p className="text-muted-foreground">Entradas: <span className="font-medium text-emerald-600">{formatCurrency(d.inflow)}</span></p>
                        <p className="text-muted-foreground">Salidas: <span className="font-medium text-red-500">{formatCurrency(d.outflow)}</span></p>
                        <p className="text-muted-foreground">Balance: <span className="font-medium text-blue-600">{formatCurrency(d.balance)}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="balance" fill="#3b82f620" stroke="#3b82f6" name="Balance" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gastos por categoría */}
        <Card>
          <CardHeader>
            <CardTitle>Distribución de Gastos</CardTitle>
            <CardDescription>Gastos categorizados</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={financialData?.expensesByCategory || []}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => {
                    const e = entry as unknown as { category?: string; amount?: number };
                    return `${e.category}: ${formatCurrency(e.amount ?? 0)}`;
                  }}
                >
                  {(financialData?.expensesByCategory || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    const total = (financialData?.expensesByCategory || []).reduce((s, e) => s + e.amount, 0)
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.category}</p>
                        <p className="text-muted-foreground">Monto: <span className="font-medium text-foreground">{formatCurrency(d.amount)}</span></p>
                        <p className="text-muted-foreground">% del total: <span className="font-medium text-foreground">{total > 0 ? ((d.amount / total) * 100).toFixed(1) : 0}%</span></p>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Ingresos por método de pago */}
        <Card>
          <CardHeader>
            <CardTitle>Ingresos por Método de Pago</CardTitle>
            <CardDescription>Distribución de métodos de cobro</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={financialData?.incomeByPaymentMethod || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="method" />
                <YAxis />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    const total = (financialData?.incomeByPaymentMethod || []).reduce((s, m) => s + m.amount, 0)
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold capitalize">{d.method}</p>
                        <p className="text-muted-foreground">Monto: <span className="font-medium text-emerald-600">{formatCurrency(d.amount)}</span></p>
                        <p className="text-muted-foreground">% del total: <span className="font-medium text-foreground">{total > 0 ? ((d.amount / total) * 100).toFixed(1) : 0}%</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Bar dataKey="amount" fill="#10b981" name="Monto" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Comparación por sucursal */}
      {selectedBranch === "all" && financialData?.profitByBranch && financialData.profitByBranch.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Rendimiento por Sucursal</CardTitle>
            <CardDescription>Comparación de ingresos, gastos y ganancias</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <ComposedChart data={financialData.profitByBranch}>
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
                        <p className="text-muted-foreground">Ingresos: <span className="font-medium text-emerald-600">{formatCurrency(d.income)}</span></p>
                        <p className="text-muted-foreground">Gastos: <span className="font-medium text-red-500">{formatCurrency(d.expenses)}</span></p>
                        <p className="text-muted-foreground">Ganancia: <span className="font-medium text-blue-600">{formatCurrency(d.profit)}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Bar dataKey="income" fill="#10b981" name="Ingresos" />
                <Bar dataKey="expenses" fill="#ef4444" name="Gastos" />
                <Line type="monotone" dataKey="profit" stroke="#3b82f6" strokeWidth={3} name="Ganancia" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
