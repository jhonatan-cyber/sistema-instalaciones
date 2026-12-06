"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/format-utils";
import { Download, Package, AlertTriangle, TrendingUp, DollarSign, XCircle, RotateCcw, RefreshCw } from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
import { exportInventoryReportPDF } from "@/lib/export-inventory-report-pdf"
import { exportInventoryReportExcel } from "@/lib/export-inventory-report-excel";
import { useToast } from "@/hooks/use-toast";
import { ProductsExportButton } from "@/components/inventory/products-export-button";
import { KPICard } from "@/components/reports/kpi-card"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell,
} from "@/components/reports/lazy-charts";

interface Branch { id: string; name: string }
interface Category { id: string; name: string }

interface InventoryReportTabProps {
  branches: Branch[];
  isLoading: boolean;
}

interface InventoryData {
  totalProducts: number;
  totalValue: number;
  totalSaleValue: number;
  potentialProfit: number;
  lowStockCount: number;
  outOfStockCount: number;
  productsByCategory: { category: string; count: number; value: number; saleValue: number }[];
  productsByBranch: { branch: string; count: number; value: number }[];
  lowStockProducts: { name: string; code: string; category: string; branch: string; stock: number; minimumStock: number; purchasePrice: number; salePrice: number }[];
  outOfStockProducts: { name: string; code: string; category: string; branch: string; minimumStock: number; purchasePrice: number; salePrice: number }[];
  rotation: { name: string; code: string; category: string; branch: string; stock: number; soldQty90d: number; revenue90d: number; profit90d: number; purchasePrice: number; salePrice: number; marginPercent: number }[];
  profitability: { name: string; code: string; category: string; branch: string; stock: number; purchasePrice: number; salePrice: number; marginPercent: number; stockValue: number; potentialRevenue: number; potentialProfit: number }[];
  comparison?: { totalSoldQty: number; totalRevenue: number; totalProfit: number };
  productList: { name: string; code: string; category: string; branch: string; stock: number; minimumStock: number; purchasePrice: number; salePrice: number; stockValue: number; saleValue: number; status: string }[];
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

export function InventoryReportTab({ branches, isLoading: branchesLoading }: InventoryReportTabProps) {
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [inventoryData, setInventoryData] = useState<InventoryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [compareEnabled, setCompareEnabled] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    apiFetchJson<{ data: Category[] }>("/api/categories").then((r) =>
      setCategories(Array.isArray(r) ? r : r.data || [])
    );
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchInventoryData, 300);
    return () => clearTimeout(t);
  }, [selectedBranch, selectedCategory, compareEnabled]);

  async function fetchInventoryData() {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (selectedBranch !== "all") params.append("branchId", selectedBranch);
      if (selectedCategory !== "all") params.append("categoryId", selectedCategory);
      if (compareEnabled) params.append("compare", "true");
      const data = await apiFetchJson<InventoryData>(`/api/reports/inventory?${params.toString()}`);
      setInventoryData(data);
    } catch {
      toast({ title: "Error al cargar datos", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }

  function calculateTrend(current: number, previous?: number) {
    if (!previous || !compareEnabled) return undefined
    const value = previous === 0 ? 100 : ((current - previous) / previous) * 100
    return {
      value,
      isPositive: value >= 0,
      comparison: "vs período anterior",
    }
  }

  const handleExport = () => {
    if (!inventoryData) return;
    try {
      const branchName = selectedBranch === "all" ? "Todas las sucursales" : branches.find((b) => b.id === selectedBranch)?.name || "-";
      const categoryName = selectedCategory === "all" ? "Todas las categorías" : categories.find((c) => c.id === selectedCategory)?.name || "-";
      exportInventoryReportPDF(inventoryData, { branchName, categoryName });
      toast({ title: "PDF exportado correctamente" });
    } catch {
      toast({ title: "Error al exportar", variant: "destructive" });
    }
  };

  const handleExportExcel = async () => {
    if (!inventoryData) return;
    try {
      const branchName = selectedBranch === "all" ? "Todas las sucursales" : branches.find((b) => b.id === selectedBranch)?.name || "-";
      const categoryName = selectedCategory === "all" ? "Todas las categorías" : categories.find((c) => c.id === selectedCategory)?.name || "-";
      await exportInventoryReportExcel(inventoryData, { branchName, categoryName });
      toast({ title: "Excel exportado correctamente" });
    } catch {
      toast({ title: "Error al exportar Excel", variant: "destructive" });
    }
  };

  const statusBadge = (status: string) => {
    if (status === "agotado") return <Badge variant="destructive" className="text-xs">Agotado</Badge>;
    if (status === "bajo") return <Badge className="text-xs bg-amber-500 hover:bg-amber-600">Stock bajo</Badge>;
    return <Badge variant="secondary" className="text-xs">OK</Badge>;
  };

  return (
    <div className="space-y-6">

      {/* Filtros */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle>Filtros de Reporte</CardTitle>
              <CardDescription>Filtra por sucursal y categoría</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button onClick={fetchInventoryData} variant="outline" size="sm" className="rounded-full" disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} /> Actualizar
              </Button>
              <Button onClick={handleExport} size="sm" className="rounded-full" disabled={!inventoryData}>
                <Download className="h-4 w-4 mr-2" /> Exportar PDF
              </Button>
              <Button onClick={handleExportExcel} variant="outline" size="sm" className="rounded-full" disabled={!inventoryData}>
                <Download className="h-4 w-4 mr-2" /> Exportar Excel
              </Button>
              <ProductsExportButton
                categoryId={selectedCategory}
                branchId={selectedBranch}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label>Sucursal</Label>
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger className="mt-1 rounded-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las sucursales</SelectItem>
                  {branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Categoría</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="mt-1 rounded-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
                  {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <div className="flex items-center gap-2">
                <Label className="text-sm">Comparar períodos</Label>
                <Switch checked={compareEnabled} onCheckedChange={setCompareEnabled} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <KPICard title="Total Productos" value={inventoryData?.totalProducts || 0} icon={Package} format="number" />
        <KPICard title="Valor Inventario" value={inventoryData?.totalValue || 0} icon={DollarSign} format="currency" />
        <KPICard title="Valor de Venta" value={inventoryData?.totalSaleValue || 0} icon={TrendingUp} format="currency" />
        <KPICard title="Ganancia Potencial" value={inventoryData?.potentialProfit || 0} icon={TrendingUp} format="currency" trend={calculateTrend(inventoryData?.totalSaleValue || 0, inventoryData?.comparison?.totalRevenue)} />
        <KPICard title="Stock Bajo" value={inventoryData?.lowStockCount || 0} icon={AlertTriangle} format="number" />
        <KPICard title="Sin Stock" value={inventoryData?.outOfStockCount || 0} icon={XCircle} format="number" />
      </div>

      {/* Barra inversión vs ganancia potencial */}
      {inventoryData && inventoryData.totalValue > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Inversión vs Ganancia Potencial</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex rounded-full overflow-hidden h-4">
              <div
                className="bg-red-400 flex items-center justify-center text-white text-xs font-medium"
                style={{ width: `${(inventoryData.totalValue / (inventoryData.totalValue + inventoryData.potentialProfit)) * 100}%` }}
              >
                {((inventoryData.totalValue / (inventoryData.totalValue + inventoryData.potentialProfit)) * 100).toFixed(0)}%
              </div>
              <div
                className="bg-emerald-400 flex items-center justify-center text-white text-xs font-medium"
                style={{ width: `${(inventoryData.potentialProfit / (inventoryData.totalValue + inventoryData.potentialProfit)) * 100}%` }}
              >
                {((inventoryData.potentialProfit / (inventoryData.totalValue + inventoryData.potentialProfit)) * 100).toFixed(0)}%
              </div>
            </div>
            <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-400 inline-block" /> Inversión: {formatCurrency(inventoryData.totalValue)}</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" /> Ganancia potencial: {formatCurrency(inventoryData.potentialProfit)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gráficas */}
      <div className="grid gap-4 grid-cols-1">
        <Card>
          <CardHeader><CardTitle>Productos por Categoría</CardTitle><CardDescription>Cantidad de productos por categoría</CardDescription></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={inventoryData?.productsByCategory || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis dataKey="category" type="category" width={140} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.category}</p>
                        <p className="text-muted-foreground">Productos: <span className="font-medium text-foreground">{d.count}</span></p>
                      </div>
                    );
                  }}
                />
                <Legend />
                <Bar dataKey="count" name="Productos" radius={[0, 4, 4, 0]}>
                  {(inventoryData?.productsByCategory || []).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Valor por Categoría</CardTitle><CardDescription>Costo vs Venta potencial</CardDescription></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={inventoryData?.productsByCategory || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{d.category}</p>
                        <p className="text-muted-foreground">Costo: <span className="font-medium text-red-500">{formatCurrency(d.value)}</span></p>
                        <p className="text-muted-foreground">Venta potencial: <span className="font-medium text-emerald-600">{formatCurrency(d.saleValue)}</span></p>
                        <p className="text-muted-foreground">Ganancia: <span className="font-medium text-foreground">{formatCurrency(d.saleValue - d.value)}</span></p>
                      </div>
                    );
                  }}
                />
                <Legend />
                <Bar dataKey="value" fill="#ef4444" name="Costo" />
                <Bar dataKey="saleValue" fill="#10b981" name="Venta potencial" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {inventoryData?.productsByBranch && inventoryData.productsByBranch.length > 1 && (
          <Card>
            <CardHeader><CardTitle>Inventario por Sucursal</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={inventoryData.productsByBranch}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="branch" />
                  <YAxis />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                          <p className="font-semibold">{d.branch}</p>
                          <p className="text-muted-foreground">Productos: <span className="font-medium text-foreground">{d.count}</span></p>
                          <p className="text-muted-foreground">Valor inventario: <span className="font-medium text-blue-600">{formatCurrency(d.value)}</span></p>
                        </div>
                      );
                    }}
                  />
                  <Legend />
                  <Bar dataKey="value" fill="#3b82f6" name="Valor (Bs)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {inventoryData?.rotation && inventoryData.rotation.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Top Rotación — 90 días</CardTitle><CardDescription>Productos más vendidos</CardDescription></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={inventoryData.rotation.slice(0, 10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis dataKey="name" type="category" width={150} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                          <p className="font-semibold">{d.name}</p>
                          <p className="text-muted-foreground">Categoría: <span className="font-medium text-foreground">{d.category}</span></p>
                          <p className="text-muted-foreground">Vendido 90d: <span className="font-medium text-purple-600">{d.soldQty90d} unid.</span></p>
                          <p className="text-muted-foreground">Ingresos: <span className="font-medium text-foreground">{formatCurrency(d.revenue90d)}</span></p>
                          <p className="text-muted-foreground">Ganancia: <span className="font-medium text-emerald-600">{formatCurrency(d.profit90d)}</span></p>
                          <p className="text-muted-foreground">Stock actual: <span className="font-medium text-foreground">{d.stock}</span></p>
                        </div>
                      );
                    }}
                  />
                  <Legend />
                  <Bar dataKey="soldQty90d" fill="#8b5cf6" name="Unidades vendidas" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Rotación tabla */}
      {inventoryData?.rotation && inventoryData.rotation.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><RotateCcw className="h-4 w-4" /> Rotación de Productos — Últimos 90 días</CardTitle>
            <CardDescription>{inventoryData.rotation.length} productos con ventas en el período</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead className="text-center">Stock</TableHead>
                    <TableHead className="text-center">Vendido 90d</TableHead>
                    <TableHead className="text-right">Ingresos 90d</TableHead>
                    <TableHead className="text-right">Ganancia 90d</TableHead>
                    <TableHead className="text-right">Margen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData.rotation.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{r.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r.category}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{r.branch}</Badge></TableCell>
                      <TableCell className="text-center">{r.stock}</TableCell>
                      <TableCell className="text-center font-semibold text-purple-600">{r.soldQty90d}</TableCell>
                      <TableCell className="text-right">{formatCurrency(r.revenue90d)}</TableCell>
                      <TableCell className="text-right font-medium text-emerald-600">{formatCurrency(r.profit90d)}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={r.marginPercent >= 30 ? "default" : r.marginPercent >= 15 ? "secondary" : "destructive"} className="text-xs">
                          {r.marginPercent}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stock bajo */}
      {inventoryData?.lowStockProducts && inventoryData.lowStockProducts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600"><AlertTriangle className="h-4 w-4" /> Stock Bajo ({inventoryData.lowStockProducts.length})</CardTitle>
            <CardDescription>Productos que necesitan reabastecimiento</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead className="text-center">Stock</TableHead>
                    <TableHead className="text-center">Mínimo</TableHead>
                    <TableHead className="text-right">P. Costo</TableHead>
                    <TableHead className="text-right">P. Venta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData.lowStockProducts.map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{p.name}</TableCell>
                      <TableCell className="font-mono text-xs">{p.code}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.category}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{p.branch}</Badge></TableCell>
                      <TableCell className="text-center font-bold text-amber-600">{p.stock}</TableCell>
                      <TableCell className="text-center text-muted-foreground">{p.minimumStock}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.purchasePrice)}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.salePrice)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rentabilidad por producto */}
      {inventoryData?.profitability && inventoryData.profitability.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Rentabilidad por Producto</CardTitle>
            <CardDescription>Margen y ganancia potencial de todo el inventario</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead className="text-center">Stock</TableHead>
                    <TableHead className="text-right">P. Costo</TableHead>
                    <TableHead className="text-right">P. Venta</TableHead>
                    <TableHead className="text-right">Margen</TableHead>
                    <TableHead className="text-right">Valor Inv.</TableHead>
                    <TableHead className="text-right">Ganancia Pot.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData.profitability.slice(0, 50).map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{p.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.category}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{p.branch}</Badge></TableCell>
                      <TableCell className="text-center">{p.stock}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.purchasePrice)}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.salePrice)}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={p.marginPercent >= 30 ? "default" : p.marginPercent >= 15 ? "secondary" : "destructive"} className="text-xs">
                          {p.marginPercent}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.stockValue)}</TableCell>
                      <TableCell className="text-right font-medium text-emerald-600">{formatCurrency(p.potentialProfit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {inventoryData.profitability.length > 50 && (
              <p className="text-xs text-muted-foreground text-center py-2">
                Mostrando 50 de {inventoryData.profitability.length} productos
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sin stock */}
      {inventoryData?.outOfStockProducts && inventoryData.outOfStockProducts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600"><XCircle className="h-4 w-4" /> Productos Agotados ({inventoryData.outOfStockProducts.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead className="text-center">Stock Mín.</TableHead>
                    <TableHead className="text-right">P. Costo</TableHead>
                    <TableHead className="text-right">P. Venta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData.outOfStockProducts.map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{p.name}</TableCell>
                      <TableCell className="font-mono text-xs">{p.code}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.category}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{p.branch}</Badge></TableCell>
                      <TableCell className="text-center">{p.minimumStock}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.purchasePrice)}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.salePrice)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Listado completo */}
      {inventoryData?.productList && inventoryData.productList.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Listado Completo de Productos</CardTitle>
            <CardDescription>{inventoryData.productList.length} productos</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead className="text-center">Stock</TableHead>
                    <TableHead className="text-center">Mín.</TableHead>
                    <TableHead className="text-right">P. Costo</TableHead>
                    <TableHead className="text-right">P. Venta</TableHead>
                    <TableHead className="text-right">Val. Costo</TableHead>
                    <TableHead className="text-right">Val. Venta</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData.productList.map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{p.name}</TableCell>
                      <TableCell className="font-mono text-xs">{p.code}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.category}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{p.branch}</Badge></TableCell>
                      <TableCell className="text-center">{p.stock}</TableCell>
                      <TableCell className="text-center text-muted-foreground">{p.minimumStock}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.purchasePrice)}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.salePrice)}</TableCell>
                      <TableCell className="text-right text-sm">{formatCurrency(p.stockValue)}</TableCell>
                      <TableCell className="text-right text-sm text-emerald-600">{formatCurrency(p.saleValue)}</TableCell>
                      <TableCell>{statusBadge(p.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
