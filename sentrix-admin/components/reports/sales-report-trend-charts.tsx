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
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  LazyAreaChart,
  LazyBarChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "@/components/charts/lazy-charts";

interface SalesByDayEntry {
  date: string;
  total: number;
  orders: number;
}

interface TopProductEntry {
  name: string;
  quantity: number;
  total: number;
  investment: number;
  profit: number;
}

interface SalesByHourEntry {
  hour: string;
  total: number;
  orders: number;
}

export function SalesTrendChart({ data }: { data: SalesByDayEntry[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tendencia de Ventas</CardTitle>
        <CardDescription>
          Ventas diarias en el período seleccionado
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                    <p className="font-semibold">{d.date}</p>
                    <p className="text-muted-foreground">
                      Total:{" "}
                      <span className="font-medium text-emerald-600">
                        {formatCurrency(d.total)}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Órdenes:{" "}
                      <span className="font-medium text-blue-600">
                        {d.orders}
                      </span>
                    </p>
                  </div>
                );
              }}
            />
            <Legend />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="total"
              fill="#10b98120"
              stroke="#10b981"
              name="Total (Bs)"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="orders"
              stroke="#3b82f6"
              name="Órdenes"
              strokeWidth={2}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function TopProductsChart({ data }: { data: TopProductEntry[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top 10 Productos</CardTitle>
        <CardDescription>Productos con mayor volumen de ventas</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LazyBarChart data={data.slice(0, 10)} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" width={100} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                    <p className="font-semibold">{d.name}</p>
                    <p className="text-muted-foreground">
                      Cantidad:{" "}
                      <span className="font-medium text-blue-600">
                        {d.quantity} unid.
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Ingresos:{" "}
                      <span className="font-medium text-emerald-600">
                        {formatCurrency(d.total)}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Inversión:{" "}
                      <span className="font-medium text-red-500">
                        {formatCurrency(d.investment)}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Ganancia:{" "}
                      <span className="font-medium text-foreground">
                        {formatCurrency(d.profit)}
                      </span>
                    </p>
                  </div>
                );
              }}
            />
            <Legend />
            <Bar dataKey="quantity" fill="#3b82f6" name="Cantidad" />
          </LazyBarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function SalesByHourChart({ data }: { data: SalesByHourEntry[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ventas por Hora del Día</CardTitle>
        <CardDescription>Horas pico de ventas</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LazyAreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="hour" />
            <YAxis />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-background border rounded-lg shadow-md p-3 text-sm space-y-1">
                    <p className="font-semibold">{d.hour}</p>
                    <p className="text-muted-foreground">
                      Total:{" "}
                      <span className="font-medium text-emerald-600">
                        {formatCurrency(d.total)}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Órdenes:{" "}
                      <span className="font-medium text-foreground">
                        {d.orders}
                      </span>
                    </p>
                  </div>
                );
              }}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#10b981"
              fill="#10b98140"
              name="Total (Bs)"
            />
          </LazyAreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
