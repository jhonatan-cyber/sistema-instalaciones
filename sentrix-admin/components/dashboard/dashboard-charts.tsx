"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "@/components/reports/lazy-charts";
import { formatCurrency, formatPaymentLabel } from "@/lib/format-utils";
import {
  getHiddenPaymentPercentage,
  getPaymentBarColor,
  getPaymentBarOpacity,
  hasHiddenMethods,
  toggleHiddenMethod,
} from "@/lib/payment-method-state";

interface ChartData {
  salesByDay: { date: string; total: number }[];
  topProducts: { name: string; quantity: number; total: number }[];
  salesByCategory: { category: string; total: number }[];
  paymentMethods: { method: string; count: number; total?: number }[];
}

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

export function DashboardCharts({
  salesByDay,
  topProducts,
  salesByCategory,
  paymentMethods,
}: ChartData) {
  const [hiddenPaymentMethods, setHiddenPaymentMethods] = useState<Set<string>>(
    () => new Set(),
  );

  // Formatear datos de ventas por día
  const formattedSalesByDay = salesByDay.map((item) => ({
    ...item,
    date: new Date(item.date).toLocaleDateString("es-CO", {
      month: "short",
      day: "numeric",
    }),
  }));

  // Formatear métodos de pago con labels legibles
  const formattedPaymentMethods = paymentMethods.map((item) => ({
    ...item,
    name: formatPaymentLabel(item.method),
  }));

  // Total por método para la leyenda (monto y porcentaje)
  const totalPaymentAmount = formattedPaymentMethods.reduce(
    (sum, item) => sum + (item.total || 0),
    0,
  );

  const sortedSalesByCategory = [...salesByCategory].sort(
    (a, b) => b.total - a.total,
  );
  const totalCategorySales = sortedSalesByCategory.reduce(
    (sum, item) => sum + item.total,
    0,
  );

  return (
    <div className="hidden md:grid gap-3 sm:gap-4 md:grid-cols-2">
      {/* Ventas por Día */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2">
          <CardTitle className="text-sm sm:text-base">
            Ventas por Día (Últimos 7 días)
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={formattedSalesByDay}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={10} stroke="var(--muted-foreground)" />
              <YAxis
                fontSize={10}
                stroke="var(--muted-foreground)"
                tickFormatter={(value) => formatCurrency(value)}
              />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "var(--radius)",
                  color: "var(--popover-foreground)",
                }}
                labelStyle={{ color: "var(--popover-foreground)" }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--chart-1)"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Top Productos */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2">
          <CardTitle className="text-sm sm:text-base">
            Top 5 Productos Más Vendidos
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={topProducts.slice(0, 5)} layout="vertical">
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis
                type="number"
                fontSize={10}
                stroke="var(--muted-foreground)"
                tickFormatter={(value) => formatCurrency(value)}
              />
              <YAxis dataKey="name" type="category" width={80} fontSize={9} stroke="var(--muted-foreground)" />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "var(--radius)",
                  color: "var(--popover-foreground)",
                }}
                labelStyle={{ color: "var(--popover-foreground)" }}
              />
              <Bar dataKey="total" fill="var(--chart-1)" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Ventas por Categoría */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2">
          <CardTitle className="text-sm sm:text-base">
            Ventas por Categoría
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={sortedSalesByCategory}
                cx="50%"
                cy="50%"
                labelLine={false}
                innerRadius={46}
                outerRadius={78}
                paddingAngle={2}
                dataKey="total"
              >
                {sortedSalesByCategory.map((entry, index) => (
                  <Cell
                    key={`cell-${entry.category}-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(
                  value: number,
                  _name,
                  payload: { payload?: { category?: string } },
                ) => {
                  const percent =
                    totalCategorySales > 0
                      ? (value / totalCategorySales) * 100
                      : 0;
                  return [
                    `${formatCurrency(value)} (${percent.toFixed(1)}%)`,
                    payload?.payload?.category ?? "Categoría",
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Métodos de Pago */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2">
          <CardTitle className="text-sm sm:text-base">
            Métodos de Pago
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="w-full lg:w-[56%]">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={formattedPaymentMethods}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={10} />
                  <YAxis fontSize={10} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as {
                        name?: string;
                        count?: number;
                        total?: number;
                      };
                      const percentage =
                        totalPaymentAmount > 0 && d.total
                          ? (d.total / totalPaymentAmount) * 100
                          : 0;
                      const hiddenPercentage = getHiddenPaymentPercentage(
                        formattedPaymentMethods,
                        hiddenPaymentMethods,
                        totalPaymentAmount,
                      );
                      return (
                        <div className="bg-popover text-popover-foreground border rounded-lg shadow-md p-3 text-sm space-y-1">
                          <p className="font-semibold">
                            {label ?? d.name ?? ""}
                          </p>
                          <p className="text-muted-foreground">
                            Transacciones:{" "}
                            <span className="font-medium text-foreground">
                              {d.count ?? 0}
                            </span>
                          </p>
                          <p className="text-muted-foreground">
                            Total:{" "}
                            <span className="font-medium text-foreground">
                              {formatCurrency(d.total || 0)} (
                              {percentage.toFixed(1)}%)
                            </span>
                          </p>
                          {hasHiddenMethods(hiddenPaymentMethods) && (
                            <p className="text-muted-foreground">
                              Oculto:{" "}
                              <span className="font-medium text-foreground">
                                {hiddenPercentage.toFixed(1)}% del total
                              </span>
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" fill="#94a3b8">
                    {formattedPaymentMethods.map((entry) => (
                      <Cell
                        key={`cell-payment-${entry.method}`}
                        fill={getPaymentBarColor(
                          entry.method,
                          hiddenPaymentMethods.has(entry.method),
                        )}
                        opacity={getPaymentBarOpacity(
                          hiddenPaymentMethods.has(entry.method),
                        )}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              {/* Leyenda de estados: la barra de un método oculto
                                queda atenuada, sincronizada con su fila */}
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#d1d5db]" />
                  Oculto (atenuado)
                </span>
              </div>
            </div>

            {/* Leyenda interactiva: click para ocultar/mostrar métodos en el BarChart */}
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
              {formattedPaymentMethods
                .map((item) => ({
                  ...item,
                  percentage:
                    totalPaymentAmount > 0 && item.total
                      ? (item.total / totalPaymentAmount) * 100
                      : 0,
                }))
                .sort((a, b) => (b.total || 0) - (a.total || 0))
                .map((item) => {
                  const isHidden = hiddenPaymentMethods.has(item.method);
                  return (
                    <button
                      type="button"
                      key={`legend-${item.method}`}
                      onClick={() => {
                        setHiddenPaymentMethods((prev) =>
                          toggleHiddenMethod(prev, item.method),
                        );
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
                          style={{
                            backgroundColor: getPaymentBarColor(
                              item.method,
                              isHidden,
                            ),
                          }}
                        />
                        <span
                          className={`truncate text-xs ${
                            isHidden
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }`}
                        >
                          {item.name}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium leading-none">
                          {formatCurrency(item.total || 0)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.percentage.toFixed(1)}%
                        </p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
