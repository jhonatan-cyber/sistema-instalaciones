"use client";

import { type ComponentType, type FormEvent } from "react";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import { UsersPagination } from "@/components/users/users-pagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Clock3,
  Mail,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";
import { useStoreOrdersData } from "./use-store-orders-data";
import { OrderDetailModal } from "./order-detail-modal";
import { OrderProcessModal } from "./order-process-modal";
import { OrderListTable } from "./order-list-table";
import { FILTER_OPTIONS } from "./types";
import type { StoreAdminOrder } from "./types";
import {
  formatCurrency,
  formatPercent,
  parsePickupBranchId,
  buildWhatsAppUrl,
  buildOrderCancellationWhatsAppMessage,
} from "./utils";

function StatsCard({
  title,
  value,
  icon: Icon,
  subtitle,
}: {
  title: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
  subtitle: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between p-5">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-semibold">{value}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="rounded-2xl bg-primary/10 p-3 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function StoreOrdersPage() {
  const { canView, canEdit } = usePermissions();
  const {
    orders,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    isLoading,
    isRefreshing,
    updatingOrderId,
    setUpdatingOrderId,
    selectedOrder,
    setSelectedOrder,
    processingOrder,
    setProcessingOrder,
    paymentMethod,
    setPaymentMethod,
    shippingCost,
    setShippingCost,
    branchId,
    setBranchId,
    branches,
    branchStock,
    setBranchStock,
    isLoadingBranchStock,
    setIsLoadingBranchStock,
    confirmDialogOpen,
    setConfirmDialogOpen,
    confirmDialogConfig,
    setConfirmDialogConfig,
    itemsPerPageNumber,
    totalPages,
    paginatedOrders,
    loadOrders,
  } = useStoreOrdersData();

  const canViewModule = canView("sales");
  const canEditModule = canEdit("sales");

  const handleSearchSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCurrentPage(1);
    await loadOrders();
  };

  const handleCancelOrder = async (order: StoreAdminOrder) => {
    if (!canEditModule) return;

    setConfirmDialogConfig({
      title: "Cancelar pedido",
      description: "El pedido sera marcado como cancelado. Podras ver el estado en la lista.",
      variant: "warning",
      onConfirm: async () => {
        setUpdatingOrderId(order.id);
        try {
          await apiFetchJson(`/api/store-admin/orders/${order.id}/cancel`, {
            method: "POST",
          });

          const cancelMessage = buildOrderCancellationWhatsAppMessage(order);
          const whatsappUrl = buildWhatsAppUrl(order.customerPhone, cancelMessage);
          if (whatsappUrl) {
            window.open(whatsappUrl, "_blank", "noopener,noreferrer");
          }

          toast.success("Pedido cancelado");
          setConfirmDialogOpen(false);
          setConfirmDialogConfig(null);
          await loadOrders({ silent: true });
        } catch (error) {
          toast.error("No se pudo cancelar el pedido", {
            description:
              error instanceof Error ? error.message : "Intenta nuevamente",
          });
        } finally {
          setUpdatingOrderId(null);
        }
      },
    });
    setConfirmDialogOpen(true);
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!canEditModule) return;

    setConfirmDialogConfig({
      title: "Eliminar pedido",
      description: "Esta accion no se puede deshacer. El pedido sera eliminado permanentemente.",
      variant: "danger",
      onConfirm: async () => {
        setUpdatingOrderId(orderId);
        try {
          await apiFetchJson(`/api/store-admin/orders/${orderId}`, {
            method: "DELETE",
          });

          toast.success("Pedido eliminado");
          setConfirmDialogOpen(false);
          setConfirmDialogConfig(null);
          await loadOrders({ silent: true });
        } catch (error) {
          toast.error("No se pudo eliminar el pedido", {
            description:
              error instanceof Error ? error.message : "Intenta nuevamente",
          });
        } finally {
          setUpdatingOrderId(null);
        }
      },
    });
    setConfirmDialogOpen(true);
  };

  const handleProcessOrder = async () => {
    if (!processingOrder || !canEditModule) return;

    if (processingOrder.deliveryMethod === "delivery" && !branchId) {
      toast.error("Selecciona la sucursal o almacen para el envio");
      return;
    }

    setUpdatingOrderId(processingOrder.id);
    try {
      await apiFetchJson(`/api/store-admin/orders/${processingOrder.id}/process`, {
        method: "POST",
        body: JSON.stringify({
          branchId: processingOrder.deliveryMethod === "delivery" ? branchId : null,
          paymentMethod,
          paymentReference: `Pago registrado el ${new Date().toLocaleDateString()}`,
          tax: processingOrder.deliveryMethod === "delivery" ? shippingCost : processingOrder.tax,
        }),
      });

      toast.success(
        processingOrder.deliveryMethod === "delivery"
          ? "Envio procesado y stock descontado"
          : "Entrega procesada y stock descontado",
      );
      setProcessingOrder(null);
      await loadOrders({ silent: true });
    } catch (error) {
      toast.error("No se pudo procesar el pedido", {
        description:
          error instanceof Error ? error.message : "Intenta nuevamente",
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleOpenProcess = (order: StoreAdminOrder) => {
    setProcessingOrder(order);
    setPaymentMethod(order.paymentMethod || "cash");
    setShippingCost(order.deliveryMethod === "delivery" ? Number(order.tax) || 0 : 0);
    setBranchId(order.deliveryMethod === "pickup" ? parsePickupBranchId(order.notes) || "" : "");
    setBranchStock({});
  };

  const handleCloseProcess = () => {
    setProcessingOrder(null);
    setBranchId("");
    setBranchStock({});
    setIsLoadingBranchStock(false);
  };

  if (!canViewModule) {
    return (
      <NoPermission message="No tienes permisos para revisar los pagos del ecommerce." />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between items-start">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Pedidos web</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona los pedidos del e-commerce con estados operativos simples
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatsCard title="Total" value={stats.total ?? 0} icon={QrCode} subtitle="Pedidos en el sistema" />
        <StatsCard title="Pendientes" value={stats.pending ?? 0} icon={Clock3} subtitle="Pedidos por cerrar" />
        <StatsCard title="Completados" value={stats.completed ?? 0} icon={Mail} subtitle="Confirmados y entregados" />
        <StatsCard title="Cancelados" value={stats.cancelled ?? 0} icon={ShieldCheck} subtitle="Pedidos anulados" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ventas completadas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(stats.completedRevenue ?? 0)}</p>
            <p className="text-sm text-muted-foreground">Importe acumulado de pedidos cerrados con exito</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ticket promedio</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(stats.completedAverageTicket ?? 0)}</p>
            <p className="text-sm text-muted-foreground">Promedio por pedido completado</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tasa de cancelacion</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatPercent(stats.cancellationRate ?? 0)}</p>
            <p className="text-sm text-muted-foreground">Porcentaje de pedidos cancelados sobre el total</p>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex w-full flex-col gap-3 md:flex-row md:items-center xl:flex-1">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por código, cliente o correo"
              className="rounded-full md:max-w-md"
            />
            <Button type="submit" variant="outline" disabled={isRefreshing} className="rounded-full">
              Buscar
            </Button>
          </form>
          <div className="flex w-full flex-col gap-3 md:flex-row xl:w-auto xl:justify-end">
            <div className="w-full md:w-[220px] xl:w-[220px]">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full rounded-full">
                  <SelectValue placeholder="Filtrar por estado" />
                </SelectTrigger>
                <SelectContent>
                  {FILTER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full md:w-[180px] xl:w-[180px]">
              <Select value={itemsPerPage} onValueChange={setItemsPerPage}>
                <SelectTrigger className="w-full rounded-full">
                  <SelectValue placeholder="Datos por pagina" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 por pagina</SelectItem>
                  <SelectItem value="10">10 por pagina</SelectItem>
                  <SelectItem value="20">20 por pagina</SelectItem>
                  <SelectItem value="50">50 por pagina</SelectItem>
                  <SelectItem value="100">100 por pagina</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <OrderListTable
        orders={orders}
        paginatedOrders={paginatedOrders}
        isLoading={isLoading}
        canEditModule={canEditModule}
        updatingOrderId={updatingOrderId}
        onView={setSelectedOrder}
        onProcess={handleOpenProcess}
        onCancel={handleCancelOrder}
        onDelete={handleDeleteOrder}
      />

      {!isLoading && orders.length > 0 ? (
        <div className="mt-4 flex w-full justify-center">
          <UsersPagination currentPage={currentPage} totalPages={totalPages} setCurrentPage={setCurrentPage} />
        </div>
      ) : null}

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />

      <OrderProcessModal
        processingOrder={processingOrder}
        updatingOrderId={updatingOrderId}
        paymentMethod={paymentMethod}
        shippingCost={shippingCost}
        branchId={branchId}
        branches={branches}
        branchStock={branchStock}
        isLoadingBranchStock={isLoadingBranchStock}
        onClose={handleCloseProcess}
        onPaymentMethodChange={setPaymentMethod}
        onShippingCostChange={setShippingCost}
        onBranchIdChange={setBranchId}
        onBranchStockReset={() => setBranchStock({})}
        onProcess={() => void handleProcessOrder()}
      />

      <ConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={(open) => {
          setConfirmDialogOpen(open);
          if (!open) setConfirmDialogConfig(null);
        }}
        title={confirmDialogConfig?.title || ""}
        description={confirmDialogConfig?.description}
        variant={confirmDialogConfig?.variant || "danger"}
        confirmLabel={confirmDialogConfig?.variant === "danger" ? "Eliminar" : "Confirmar"}
        onConfirm={() => {
          if (confirmDialogConfig?.onConfirm) void confirmDialogConfig.onConfirm();
        }}
        isLoading={Boolean(updatingOrderId)}
      />
    </div>
  );
}
