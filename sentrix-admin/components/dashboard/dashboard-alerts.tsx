"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency, formatDate, formatNumber, formatPaymentLabel } from "@/lib/format-utils";
import type { DashboardOperationalAlert, Sale, Product } from "@/lib/types";
import Link from "next/link";
import { AlertCircle, ExternalLink, Package } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardAlertsProps {
  recentSales: Sale[];
  lowStockProducts: Product[];
  operationalAlerts?: DashboardOperationalAlert[];
}

const STATUS_LABELS: Record<string, string> = {
  completada: "Completada",
  pendiente: "Pendiente",
  cancelada: "Cancelada",
};

const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  completada: "default",
  pendiente: "secondary",
  cancelada: "destructive",
};


// Desglose de métodos de pago de una venta (con pagos divididos)
function PaymentMethodSummary({ sale }: { sale: Sale }) {
  const hasSplit = sale.payments && sale.payments.length > 1;
  if (hasSplit) {
    return (
      <span>
        Mixto{" "}
        <span className="text-muted-foreground">
          ({sale.payments!.map((p) => `${formatPaymentLabel(p.method)} ${formatCurrency(p.amount)}`).join(" + ")})
        </span>
      </span>
    );
  }
  return <span>{formatPaymentLabel(sale.paymentMethod)}</span>;
}

function getStockStatus(stock: number, minimumStock: number) {
  const percentage = (stock / minimumStock) * 100;
  if (percentage <= 0)
    return {
      label: "Sin stock",
      variant: "destructive" as const,
      color: "text-red-600",
    };
  if (percentage <= 50)
    return {
      label: "Crítico",
      variant: "destructive" as const,
      color: "text-red-600",
    };
  if (percentage <= 100)
    return {
      label: "Bajo",
      variant: "secondary" as const,
      color: "text-orange-600",
    };
  return {
    label: "Normal",
    variant: "default" as const,
    color: "text-green-600",
  };
}

export function DashboardAlerts({
  recentSales,
  lowStockProducts,
  operationalAlerts = [],
}: DashboardAlertsProps) {
  return (
    <div className="space-y-4">
      {operationalAlerts.length > 0 && (
        <Card>
          <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <AlertCircle className="h-4 w-4 text-primary" />
              Alertas operativas
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 px-3 sm:px-6 pb-3 sm:pb-6 md:grid-cols-2 xl:grid-cols-4">
            {operationalAlerts.map((alert) => (
              <Link
                key={alert.id}
                href={alert.href || "#"}
                className="rounded-xl border border-border/60 bg-muted/20 p-4 transition hover:border-primary/40 hover:bg-muted/40"
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <Badge
                    variant={
                      alert.severity === "high"
                        ? "destructive"
                        : alert.severity === "medium"
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {alert.severity === "high" ? "Alta" : alert.severity === "medium" ? "Media" : "Info"}
                  </Badge>
                  {alert.metric !== undefined && (
                    <span className="text-lg font-semibold">{formatNumber(alert.metric)}</span>
                  )}
                </div>
                <p className="font-semibold">{alert.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{alert.description}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
      {/* Ventas Recientes */}
      <RecentSalesCard sales={recentSales} />

      {/* Alertas de Stock Bajo */}
      <LowStockCard products={lowStockProducts} />
      </div>
    </div>
  );
}

// Sub-componente: Ventas Recientes
function RecentSalesCard({ sales }: { sales: Sale[] }) {
  if (sales.length === 0) {
    return (
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
          <CardTitle className="text-sm sm:text-base">
            Ventas Recientes
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <p className="text-xs sm:text-sm text-muted-foreground text-center py-6 sm:py-8">
            No hay ventas registradas aún
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between px-3 sm:px-6 pt-3 sm:pt-6">
        <CardTitle className="text-sm sm:text-base">Ventas Recientes</CardTitle>
        <Link
          href="/sales"
          className="text-xs sm:text-sm text-primary hover:underline flex items-center gap-1"
        >
          Ver todas
          <ExternalLink className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
        {/* Mobile view */}
        <div className="block sm:hidden space-y-3">
          {sales.map((sale) => (
            <div key={sale.id} className="border rounded-lg p-3 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm">{sale.clientName}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(sale.date)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm">
                    {formatCurrency(sale.total)}
                  </p>
                  <Badge
                    variant={STATUS_VARIANTS[sale.status]}
                    className="text-xs"
                  >
                    {STATUS_LABELS[sale.status] || sale.status}
                  </Badge>
                </div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{sale.sellerName}</span>
                <span>
                  <PaymentMethodSummary sale={sale} />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop view */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-2 text-sm font-medium">
                  Fecha
                </th>
                <th className="text-left py-3 px-2 text-sm font-medium">
                  Cliente
                </th>
                <th className="text-left py-3 px-2 text-sm font-medium">
                  Vendedor
                </th>
                <th className="text-right py-3 px-2 text-sm font-medium">
                  Total
                </th>
                <th className="text-left py-3 px-2 text-sm font-medium">
                  Método
                </th>
                <th className="text-left py-3 px-2 text-sm font-medium">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale) => (
                <tr
                  key={sale.id}
                  className="border-b hover:bg-muted/50 transition-colors"
                >
                  <td className="py-3 px-2 text-sm">{formatDate(sale.date)}</td>
                  <td className="py-3 px-2 text-sm font-medium">
                    {sale.clientName}
                  </td>
                  <td className="py-3 px-2 text-sm text-muted-foreground">
                    {sale.sellerName}
                  </td>
                  <td className="py-3 px-2 text-sm font-semibold text-right">
                    {formatCurrency(sale.total)}
                  </td>
                  <td className="py-3 px-2 text-sm">
                    <PaymentMethodSummary sale={sale} />
                  </td>
                  <td className="py-3 px-2">
                    <Badge variant={STATUS_VARIANTS[sale.status]}>
                      {STATUS_LABELS[sale.status] || sale.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// Sub-componente: Alertas de Stock Bajo
function LowStockCard({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Package className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="hidden sm:inline">Alertas de Stock</span>
            <span className="sm:hidden">Stock</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <Alert>
            <AlertDescription className="text-xs sm:text-sm">
              Todos los productos tienen stock suficiente
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between px-3 sm:px-6 pt-3 sm:pt-6">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
          <span className="hidden sm:inline">Alertas de Stock Bajo</span>
          <span className="sm:hidden">Stock Bajo</span>
        </CardTitle>
        <Link
          href="/inventory"
          className="text-xs sm:text-sm text-primary hover:underline"
        >
          Ver inventario
        </Link>
      </CardHeader>
      <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
        <div className="space-y-2 sm:space-y-3">
          {products.map((product) => {
            const status = getStockStatus(product.stock, product.minimumStock);
            return (
              <div
                key={product.id}
                className="flex items-center justify-between p-2 sm:p-3 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-xs sm:text-sm truncate">
                      {product.name}
                    </p>
                    <Badge
                      variant={status.variant}
                      className="text-xs shrink-0"
                    >
                      {status.label}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    <span className="sm:hidden">{product.code}</span>
                    <span className="hidden sm:inline">
                      Código: {product.code} • {product.category?.name}
                    </span>
                  </p>
                </div>
                <div className="text-right ml-2 sm:ml-4 shrink-0">
                  <p
                    className={cn(
                      "text-xs sm:text-sm font-semibold",
                      status.color,
                    )}
                  >
                    {product.stock} {product.unit}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className="sm:hidden">
                      Min: {product.minimumStock}
                    </span>
                    <span className="hidden sm:inline">
                      Mínimo: {product.minimumStock}
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
