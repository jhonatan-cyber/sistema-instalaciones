"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/format-utils";
import {
  BRANCH_STATE_LEGEND,
  getBranchBarFill,
  getBranchState,
} from "@/lib/branch-state";
import {
  Bar,
  CartesianGrid,
  Cell,
  LazyBarChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "@/components/charts/lazy-charts";

export interface SalesBranchSummary {
  branch: string;
  total: number;
  count?: number;
}

interface SalesReportBranchChartProps {
  data: SalesBranchSummary[];
  totalSales: number;
  description: string;
  focusedBranch: string | null;
  globalBranchName: string | null;
  detailSaleBranch: string | null;
  onToggleFocusedBranch: (entry: unknown) => void;
  onBranchBarClick: (entry: unknown) => void;
  onClearFocusedBranch: () => void;
}

export function SalesReportBranchChart({
  data,
  totalSales,
  description,
  focusedBranch,
  globalBranchName,
  detailSaleBranch,
  onToggleFocusedBranch,
  onBranchBarClick,
  onClearFocusedBranch,
}: SalesReportBranchChartProps) {
  const hasBranchActiveState =
    focusedBranch !== null || detailSaleBranch !== null;
  const branchRows = focusedBranch
    ? data.filter(
        (item) =>
          item.branch === focusedBranch || item.branch === detailSaleBranch,
      )
    : data;

  function branchBarFill(branch: string) {
    return getBranchBarFill(
      { branch, focusedBranch, globalBranchName, detailSaleBranch },
      hasBranchActiveState,
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ventas por Sucursal</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="w-full lg:w-[56%]">
            <ResponsiveContainer width="100%" height={300}>
              <LazyBarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="branch" />
                <YAxis />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                        <p className="font-semibold">{item.branch}</p>
                        <p className="text-muted-foreground">
                          Total ventas:{" "}
                          <span className="font-medium text-emerald-600">
                            {formatCurrency(item.total)}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          Transacciones:{" "}
                          <span className="font-medium text-foreground">
                            {item.count}
                          </span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Legend />
                <Bar
                  dataKey="total"
                  name="Total (Bs)"
                  radius={[4, 4, 0, 0]}
                  fill="#10b981"
                  cursor="pointer"
                  onClick={onBranchBarClick}
                >
                  {data.map((entry) => (
                    <Cell
                      key={`branch-cell-${entry.branch}`}
                      fill={branchBarFill(entry.branch)}
                      opacity={hasBranchActiveState ? 0.9 : 1}
                      cursor="pointer"
                      onClick={() => onBranchBarClick(entry)}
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

          <div className="w-full lg:w-[44%] space-y-2">
            {focusedBranch && (
              <button
                type="button"
                onClick={onClearFocusedBranch}
                className="w-full rounded-md border border-emerald-600/50 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
              >
                Mostrar todas las sucursales
              </button>
            )}
            {branchRows
              .slice()
              .sort((left, right) => right.total - left.total)
              .map((item) => {
                const percentage =
                  totalSales > 0 ? (item.total / totalSales) * 100 : 0;
                const rowState = getBranchState({
                  branch: item.branch,
                  focusedBranch,
                  globalBranchName,
                  detailSaleBranch,
                });
                const isFiltered = rowState === "filtered";
                const isDetail = rowState === "detail";

                return (
                  <button
                    type="button"
                    key={`branch-${item.branch}`}
                    onClick={() => onToggleFocusedBranch(item)}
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
                );
              })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
