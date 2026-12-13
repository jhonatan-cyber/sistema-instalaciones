import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KPICard } from "@/components/reports/kpi-card";
import {
  DollarSign,
  Package2,
  Percent,
  ShoppingCart,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

interface SalesReportTrend {
  value: number;
  isPositive: boolean;
  comparison: string;
}

interface SalesReportKpisProps {
  totalSales: number;
  totalOrders: number;
  averageTicket: number;
  totalCustomers: number;
  totalItems: number;
  cancelledSales: number;
  totalSalesTrend?: SalesReportTrend;
  totalOrdersTrend?: SalesReportTrend;
  averageTicketTrend?: SalesReportTrend;
  totalCustomersTrend?: SalesReportTrend;
}

export function SalesReportKpis({
  totalSales,
  totalOrders,
  averageTicket,
  totalCustomers,
  totalItems,
  cancelledSales,
  totalSalesTrend,
  totalOrdersTrend,
  averageTicketTrend,
  totalCustomersTrend,
}: SalesReportKpisProps) {
  const conversionRate =
    totalOrders > 0
      ? `${((totalOrders / (totalOrders + cancelledSales)) * 100).toFixed(1)}%`
      : "0%";

  return (
    <>
      <div className="grid gap-4 md:grid-cols-4">
        <KPICard
          title="Total Ventas"
          value={totalSales}
          icon={DollarSign}
          format="currency"
          trend={totalSalesTrend}
        />
        <KPICard
          title="Total Órdenes"
          value={totalOrders}
          icon={ShoppingCart}
          format="number"
          trend={totalOrdersTrend}
        />
        <KPICard
          title="Ticket Promedio"
          value={averageTicket}
          icon={TrendingUp}
          format="currency"
          trend={averageTicketTrend}
        />
        <KPICard
          title="Clientes"
          value={totalCustomers}
          icon={Users}
          format="number"
          trend={totalCustomersTrend}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Items Vendidos
            </CardTitle>
            <Package2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Unidades totales
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Ventas Canceladas
            </CardTitle>
            <Target className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {cancelledSales}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Órdenes anuladas
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Tasa de Conversión
            </CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversionRate}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Órdenes exitosas
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
