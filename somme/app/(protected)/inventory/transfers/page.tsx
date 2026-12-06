"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Package,
  Plus,
  Route,
  User,
} from "lucide-react";

import { CreateTransferDialog } from "@/components/inventory/create-transfer-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useStockTransfers } from "@/hooks/use-stock-transfers";

function SummaryCard({
  title,
  value,
  hint,
  icon,
}: {
  title: string;
  value: string;
  hint: string;
  icon: ReactNode;
}) {
  return (
    <Card className="overflow-hidden border-border/60 bg-gradient-to-br from-background via-background to-muted/40 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {title}
            </p>
            <p className="text-2xl font-semibold tracking-tight text-foreground">{value}</p>
            <p className="text-sm text-muted-foreground">{hint}</p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-muted/70 p-3 text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function StockTransfersPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const {
    transfers,
    isLoading,
    formOpen,
    setFormOpen,
    handleNew,
    handleSuccess,
    totalTransfers,
    totalItemsMoved,
    uniqueBranches,
    latestTransferAt,
  } = useStockTransfers();

  const topRoute = useMemo(() => {
    const routeMap = new Map<string, number>();

    for (const transfer of transfers) {
      const from = transfer.fromBranch?.name ?? "Origen no definido";
      const to = transfer.toBranch?.name ?? "Destino no definido";
      const key = `${from} -> ${to}`;
      routeMap.set(key, (routeMap.get(key) ?? 0) + 1);
    }

    const [route, count] =
      [...routeMap.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];

    return route ? { route, count } : null;
  }, [transfers]);

  const latestTransferLabel = latestTransferAt
    ? format(new Date(latestTransferAt), "dd MMM yyyy, HH:mm", { locale: es })
    : "Sin movimientos recientes";

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="relative overflow-hidden rounded-[28px] border border-border/60 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.14),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.22),transparent_26%)]" />
        <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-end md:justify-between md:p-8">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-emerald-100">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Transferencias internas
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Mueve inventario con contexto, trazabilidad y menos fricción.
              </h1>
              <p className="max-w-xl text-sm text-slate-200 md:text-base">
                Consulta el historial, detecta rutas frecuentes y crea nuevas transferencias con un flujo
                más claro para origen, destino y cantidades.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-slate-100 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-300">Ultimo movimiento</p>
              <p className="mt-1 font-medium">{latestTransferLabel}</p>
            </div>
            <Button
              onClick={handleNew}
              className="rounded-full bg-white text-slate-950 shadow-lg transition hover:bg-emerald-100"
            >
              <Plus className="mr-2 h-4 w-4" />
              Nueva transferencia
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Transferencias"
          value={String(totalTransfers)}
          hint="Movimientos registrados en el historial"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <SummaryCard
          title="Unidades movidas"
          value={String(totalItemsMoved)}
          hint="Suma total de cantidades transferidas"
          icon={<Package className="h-5 w-5" />}
        />
        <SummaryCard
          title="Ubicaciones"
          value={String(uniqueBranches)}
          hint="Sucursales y depositos involucrados"
          icon={<Route className="h-5 w-5" />}
        />
        <SummaryCard
          title="Ruta principal"
          value={topRoute ? String(topRoute.count) : "0"}
          hint={topRoute ? topRoute.route : "Aun no hay una ruta dominante"}
          icon={<ArrowRight className="h-5 w-5" />}
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <ArrowLeftRight className="h-5 w-5 text-primary" />
              Historial de movimientos
            </h2>
            <p className="text-sm text-muted-foreground">
              Revisa origen, destino, responsable y el detalle de productos incluidos en cada transferencia.
            </p>
          </div>
          <div className="rounded-full border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {totalTransfers} registros disponibles
          </div>
        </div>

        <div className="space-y-4">
          <div className="hidden overflow-hidden rounded-2xl border border-border/60 md:block">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-[180px]">Fecha</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Notas</TableHead>
                  <TableHead className="text-right">Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="ml-auto h-8 w-20" /></TableCell>
                    </TableRow>
                  ))
                ) : transfers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      No hay transferencias registradas todavia.
                    </TableCell>
                  </TableRow>
                ) : (
                  transfers.flatMap((transfer) => {
                    const isExpanded = expandedId === transfer.id;
                    const units = transfer.items.reduce((sum, item) => sum + item.quantity, 0);

                    return [
                      <TableRow key={transfer.id} className="align-top">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            {format(new Date(transfer.createdAt), "dd MMM yyyy, HH:mm", { locale: es })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-amber-50 text-amber-800">
                              {transfer.fromBranch?.name ?? "Origen no definido"}
                            </Badge>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            <Badge variant="outline" className="bg-sky-50 text-sky-800">
                              {transfer.toBranch?.name ?? "Destino no definido"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="text-sm font-medium">{transfer.items.length} productos</p>
                            <p className="text-xs text-muted-foreground">{units} unidades movidas</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            {transfer.user?.firstName} {transfer.user?.lastName}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[260px]">
                          <p className="truncate text-sm text-muted-foreground">
                            {transfer.notes?.trim() || "Sin observaciones"}
                          </p>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="rounded-full"
                            onClick={() => setExpandedId(isExpanded ? null : transfer.id)}
                          >
                            {isExpanded ? (
                              <>
                                Ocultar <ChevronUp className="ml-2 h-4 w-4" />
                              </>
                            ) : (
                              <>
                                Ver detalle <ChevronDown className="ml-2 h-4 w-4" />
                              </>
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>,
                      ...(isExpanded
                        ? [
                            <TableRow key={`${transfer.id}-detail`} className="bg-muted/20">
                              <TableCell colSpan={6}>
                                <div className="grid gap-4 p-2 lg:grid-cols-[1.2fr_0.8fr]">
                                  <div className="rounded-2xl border border-border/60 bg-background p-4">
                                    <div className="mb-3 flex items-center gap-2">
                                      <Package className="h-4 w-4 text-primary" />
                                      <h3 className="font-medium">Productos transferidos</h3>
                                    </div>
                                    <div className="space-y-2">
                                      {transfer.items.map((item) => (
                                        <div
                                          key={item.id}
                                          className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-2"
                                        >
                                          <div>
                                            <p className="text-sm font-medium">{item.product?.name}</p>
                                            <p className="text-xs text-muted-foreground">{item.product?.code}</p>
                                          </div>
                                          <Badge variant="secondary">{item.quantity} u.</Badge>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="rounded-2xl border border-border/60 bg-background p-4">
                                    <div className="space-y-4">
                                      <div>
                                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                                          Responsable
                                        </p>
                                        <p className="mt-1 text-sm font-medium">
                                          {transfer.user?.firstName} {transfer.user?.lastName}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                                          Observaciones
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                          {transfer.notes?.trim() || "No se registraron notas para este movimiento."}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                                          Estado operativo
                                        </p>
                                        <Badge className="mt-2 rounded-full bg-emerald-600 hover:bg-emerald-600">
                                          {transfer.status ?? "completed"}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>,
                          ]
                        : []),
                    ];
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-4 md:hidden">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Card key={index} className="border-border/60">
                  <CardContent className="space-y-4 p-4">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : transfers.length === 0 ? (
              <Card className="border-dashed border-border/60">
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                  No hay transferencias registradas todavia.
                </CardContent>
              </Card>
            ) : (
              transfers.map((transfer) => {
                const units = transfer.items.reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <Card key={transfer.id} className="border-border/60">
                    <CardContent className="space-y-4 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {format(new Date(transfer.createdAt), "dd MMM yyyy, HH:mm", { locale: es })}
                        </div>
                        <Badge className="rounded-full bg-emerald-600 hover:bg-emerald-600">
                          {transfer.status ?? "completed"}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2 text-sm">
                        <Badge variant="outline" className="bg-amber-50 text-amber-800">
                          {transfer.fromBranch?.name ?? "Origen no definido"}
                        </Badge>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="outline" className="bg-sky-50 text-sky-800">
                          {transfer.toBranch?.name ?? "Destino no definido"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="rounded-xl bg-muted/40 p-3">
                          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Productos</p>
                          <p className="mt-1 font-medium">{transfer.items.length}</p>
                        </div>
                        <div className="rounded-xl bg-muted/40 p-3">
                          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Unidades</p>
                          <p className="mt-1 font-medium">{units}</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {transfer.items.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2"
                          >
                            <div>
                              <p className="text-sm font-medium">{item.product?.name}</p>
                              <p className="text-xs text-muted-foreground">{item.product?.code}</p>
                            </div>
                            <Badge variant="secondary">{item.quantity} u.</Badge>
                          </div>
                        ))}
                        {transfer.items.length > 3 && (
                          <p className="text-xs text-muted-foreground">
                            +{transfer.items.length - 3} productos mas
                          </p>
                        )}
                      </div>

                      <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <User className="h-3.5 w-3.5" />
                          {transfer.user?.firstName} {transfer.user?.lastName}
                        </div>
                        <p className="text-muted-foreground">
                          {transfer.notes?.trim() || "Sin observaciones"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </section>

      <CreateTransferDialog open={formOpen} onOpenChange={setFormOpen} onSuccess={handleSuccess} />
    </div>
  );
}
