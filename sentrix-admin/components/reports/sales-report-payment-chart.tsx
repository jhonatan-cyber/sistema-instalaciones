"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getPaymentBarColor,
  getPaymentBarOpacity,
  hasHiddenMethods,
} from "@/lib/payment-method-state";
import { formatCurrency, formatPaymentLabel } from "@/lib/format-utils";
import {
  Cell,
  LazyPieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
} from "@/components/charts/lazy-charts";

export interface SalesPaymentMethod {
  method: string;
  total: number;
  count: number;
  percentage?: number;
}

interface SalesReportPaymentChartProps {
  methods: SalesPaymentMethod[];
  hiddenMethods: Set<string>;
  hiddenPercentage: number;
  onToggleMethod: (method: string) => void;
  onShowAllMethods: () => void;
}

export function SalesReportPaymentChart({
  methods,
  hiddenMethods,
  hiddenPercentage,
  onToggleMethod,
  onShowAllMethods,
}: SalesReportPaymentChartProps) {
  return (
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
                  data={methods.map((method) => ({ ...method }))}
                  dataKey="total"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => {
                    const item = entry as unknown as {
                      method?: string;
                      total?: number;
                    };
                    return `${formatPaymentLabel(item.method ?? "")}: ${formatCurrency(item.total ?? 0)}`;
                  }}
                >
                  {methods.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={getPaymentBarColor(
                        entry.method,
                        hiddenMethods.has(entry.method),
                      )}
                      opacity={getPaymentBarOpacity(
                        hiddenMethods.has(entry.method),
                      )}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">
                          {formatPaymentLabel(item.method)}
                        </p>
                        <p className="text-muted-foreground">
                          Total:{" "}
                          <span className="font-medium text-foreground">
                            {formatCurrency(item.total)}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          Transacciones:{" "}
                          <span className="font-medium text-foreground">
                            {item.count}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          % del total:{" "}
                          <span className="font-medium text-foreground">
                            {item.percentage?.toFixed(1)}%
                          </span>
                        </p>
                        {hasHiddenMethods(hiddenMethods) && (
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
              </LazyPieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 lg:w-[44%]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                Click en un método para ocultarlo/mostrarlo
              </span>
              {hasHiddenMethods(hiddenMethods) && (
                <button
                  type="button"
                  onClick={onShowAllMethods}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Mostrar todos
                </button>
              )}
            </div>
            {[...methods]
              .sort((left, right) => right.total - left.total)
              .map((item) => {
                const isHidden = hiddenMethods.has(item.method);
                return (
                  <button
                    type="button"
                    key={`legend-${item.method}`}
                    onClick={() => onToggleMethod(item.method)}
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
                        {formatPaymentLabel(item.method)}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium leading-none">
                        {formatCurrency(item.total)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.percentage?.toFixed(1)}%
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
