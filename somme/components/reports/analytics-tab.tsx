"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, toLocalDateStr } from "@/lib/format-utils";
import {
  TrendingUp,
  Users,
  ShoppingCart,
  Package,
  Target,
  Zap,
} from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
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
  Area,
  AreaChart,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  PieChart,
  Pie,
  Cell,
} from "@/components/reports/lazy-charts";

interface Branch {
  id: string;
  name: string;
}

interface AnalyticsTabProps {
  branches: Branch[];
  isLoading: boolean;
}

interface AnalyticsData {
  customerRetention: number;
  averageOrderValue: number;
  conversionRate: number;
  topSellingHours: { hour: string; sales: number }[];
  salesTrend: { date: string; sales: number; forecast: number }[];
  customerSegments: { segment: string; count: number; value: number }[];
  productPerformance: {
    product: string;
    sales: number;
    profit: number;
    stock: number;
  }[];
  branchPerformance: {
    branch: string;
    sales: number;
    customers: number;
    orders: number;
  }[];
  withdrawalStats: {
    total: number;
    items: number;
    byReason: { reason: string; quantity: number }[];
  };
}

export function AnalyticsTab({
  branches,
  isLoading: branchesLoading,
}: AnalyticsTabProps) {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return toLocalDateStr(date);
  });
  const [endDate, setEndDate] = useState(() => toLocalDateStr());
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchAnalyticsData();
    }, 300); // Debounce de 300ms

    return () => clearTimeout(timeoutId);
  }, [startDate, endDate, selectedBranch]);

  async function fetchAnalyticsData() {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      params.append("startDate", startDate);
      params.append("endDate", endDate);
      if (selectedBranch !== "all") {
        params.append("branchId", selectedBranch);
      }

      const data = await apiFetchJson<AnalyticsData>(
        `/api/reports/analytics?${params.toString()}`,
      );
      setAnalyticsData(data);
    } catch (error) {
      // Error fetching analytics data
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>Análisis Avanzado</CardTitle>
          <CardDescription>Métricas y tendencias de negocio</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label>Fecha Inicio</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Fecha Fin</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Sucursal</Label>
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las sucursales</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs Avanzados */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Retención de Clientes
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsData
                ? `${analyticsData.customerRetention.toFixed(1)}%`
                : "-"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Clientes recurrentes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Valor Promedio
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsData
                ? formatCurrency(analyticsData.averageOrderValue)
                : "-"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Por orden</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Tasa de Conversión
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsData
                ? `${analyticsData.conversionRate.toFixed(1)}%`
                : "-"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Ventas / Cotizaciones
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos Avanzados */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tendencia y Pronóstico de Ventas</CardTitle>
            <CardDescription>Proyección basada en datos históricos</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analyticsData?.salesTrend || []}>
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
                        <p className="text-muted-foreground">Ventas reales: <span className="font-medium text-emerald-600">{formatCurrency(d.sales)}</span></p>
                        <p className="text-muted-foreground">Pronóstico: <span className="font-medium text-blue-600">{formatCurrency(d.forecast)}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="sales" stroke="#10b981" fill="#10b981" fillOpacity={0.6} name="Ventas Reales" />
                <Area type="monotone" dataKey="forecast" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} strokeDasharray="5 5" name="Pronóstico" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Horas Pico de Ventas</CardTitle>
            <CardDescription>Mejores horarios para ventas</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData?.topSellingHours || []}>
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
                        <p className="text-muted-foreground">Ventas: <span className="font-medium text-purple-600">{formatCurrency(d.sales)}</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
                <Bar dataKey="sales" fill="#8b5cf6" name="Ventas (Bs)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Análisis de Retiros */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Motivos de Retiro</CardTitle>
            <CardDescription>Distribución de productos retirados por razón</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analyticsData?.withdrawalStats?.byReason || []}
                  dataKey="quantity"
                  nameKey="reason"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => {
                    const e = entry as unknown as { reason?: string; quantity?: number };
                    return `${e.reason}: ${e.quantity}`;
                  }}
                >
                  {(analyticsData?.withdrawalStats?.byReason || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={["#3b82f6","#10b981","#f59e0b","#ef4444","#8b5cf6"][index % 5]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    const total = (analyticsData?.withdrawalStats?.byReason || []).reduce((s, r) => s + r.quantity, 0)
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.reason}</p>
                        <p className="text-muted-foreground">Cantidad: <span className="font-medium text-foreground">{d.quantity}</span></p>
                        <p className="text-muted-foreground">% del total: <span className="font-medium text-foreground">{total > 0 ? ((d.quantity / total) * 100).toFixed(1) : 0}%</span></p>
                      </div>
                    )
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen de Salidas</CardTitle>
            <CardDescription>Estadísticas generales de retiros</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col justify-center h-[300px] space-y-8">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Total de Retiros</p>
              <p className="text-4xl font-bold text-primary">{analyticsData?.withdrawalStats?.total || 0}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Items Retirados</p>
              <p className="text-4xl font-bold text-amber-600">{analyticsData?.withdrawalStats?.items || 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rendimiento de Productos */}
      <Card>
        <CardHeader>
          <CardTitle>Rendimiento de Productos</CardTitle>
          <CardDescription>Análisis de ventas, ganancia y stock</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData?.productPerformance || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="product" />
              <YAxis />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0].payload
                  return (
                    <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                      <p className="font-semibold">{d.product}</p>
                      <p className="text-muted-foreground">Ventas: <span className="font-medium text-emerald-600">{formatCurrency(d.sales)}</span></p>
                      <p className="text-muted-foreground">Ganancia: <span className="font-medium text-blue-600">{formatCurrency(d.profit)}</span></p>
                      <p className="text-muted-foreground">Stock: <span className="font-medium text-amber-600">{d.stock} unid.</span></p>
                    </div>
                  )
                }}
              />
              <Legend />
              <Bar dataKey="sales" fill="#10b981" name="Ventas" radius={[4, 4, 0, 0]} />
              <Bar dataKey="profit" fill="#3b82f6" name="Ganancia" radius={[4, 4, 0, 0]} />
              <Bar dataKey="stock" fill="#f59e0b" name="Stock" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Rendimiento por Sucursal */}
      {selectedBranch === "all" && analyticsData && analyticsData.branchPerformance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Rendimiento por Sucursal</CardTitle>
            <CardDescription>Comparativa de métricas clave</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={analyticsData.branchPerformance}>
                <PolarGrid />
                <PolarAngleAxis dataKey="branch" />
                <PolarRadiusAxis />
                <Radar name="Ventas" dataKey="sales" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
                <Radar name="Clientes" dataKey="customers" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                <Radar name="Órdenes" dataKey="orders" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.6} />
                <Legend />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.branch}</p>
                        <p className="text-muted-foreground">Ventas: <span className="font-medium text-emerald-600">{formatCurrency(d.sales)}</span></p>
                        <p className="text-muted-foreground">Clientes: <span className="font-medium text-blue-600">{d.customers}</span></p>
                        <p className="text-muted-foreground">Órdenes: <span className="font-medium text-amber-600">{d.orders}</span></p>
                      </div>
                    )
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Insights */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-blue-200 dark:border-blue-900">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-sm">Insight Clave</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Las ventas son más altas entre las 10:00 y 14:00. Considera
              aumentar el personal en estos horarios.
            </p>
          </CardContent>
        </Card>

        <Card className="border-green-200 dark:border-green-900">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <CardTitle className="text-sm">Oportunidad</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Los clientes recurrentes generan 40% más ingresos. Implementa un
              programa de fidelización.
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-200 dark:border-amber-900">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-amber-600" />
              <CardTitle className="text-sm">Recomendación</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Productos con alta rotación necesitan reabastecimiento frecuente.
              Optimiza tu inventario.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
