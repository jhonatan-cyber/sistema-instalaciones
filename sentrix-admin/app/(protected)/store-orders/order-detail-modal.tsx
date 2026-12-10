"use client";

import Image from "next/image";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Package2,
  User,
  CreditCard,
  QrCode,
} from "lucide-react";
import type { StoreAdminOrder } from "./types";
import {
  formatCurrency,
  formatDate,
  getBusinessStatusMeta,
  getPaymentStatusMeta,
  isNotDeliveredByStock,
  isPartialDelivery,
  parseDeliveryDifferences,
  buildWhatsAppUrl,
  buildOrderWhatsAppMessage,
  openOrderPdf,
} from "./utils";

interface OrderDetailModalProps {
  order: StoreAdminOrder | null;
  onClose: () => void;
}

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
  return (
    <ModalLayout
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={order ? `Pedido ${order.code}` : "Detalle del pedido"}
      description={
        order
          ? `${order.customerName} · ${formatDate(order.createdAt)}`
          : "Informacion del pedido"
      }
      icon={<Package2 className="h-5 w-5" />}
      maxWidth="3xl"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      actions={[
        {
          label: "Cerrar",
          onClick: onClose,
          variant: "outline",
          className: "min-w-[120px] rounded-full",
        },
      ]}
    >
      {order ? (
        <div className="space-y-4">
          {/* Cliente */}
          <div className="rounded-xl border p-4">
            <div className="mb-3 flex items-center gap-2 border-b pb-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Cliente</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="text-xs font-medium text-muted-foreground">Nombre</span>
                <p className="text-sm font-medium">{order.customerName}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">Email</span>
                <p className="text-sm font-medium">{order.customerEmail}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">Telefono</span>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-sm font-medium">{order.customerPhone || "Sin telefono"}</p>
                  {order.businessStatus !== "completed" && order.businessStatus !== "cancelled" && buildWhatsAppUrl(order.customerPhone) ? (
                    <Button asChild variant="outline" size="sm" className="h-8 rounded-full">
                      <a
                        href={buildWhatsAppUrl(
                          order.customerPhone,
                          buildOrderWhatsAppMessage(order),
                        ) || "#"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    </Button>
                  ) : null}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">Documento</span>
                <div className="mt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full"
                    onClick={() => openOrderPdf(order)}
                  >
                    Generar PDF
                  </Button>
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">Entrega</span>
                <p className="text-sm font-medium">{order.deliveryMethod === "delivery" ? "Envio a domicilio" : "Recojo en tienda"}</p>
              </div>
              {order.customerAddress ? (
                <div className="sm:col-span-2">
                  <span className="text-xs font-medium text-muted-foreground">Direccion</span>
                  <p className="text-sm font-medium">{order.customerAddress}</p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Productos */}
          <div className="rounded-xl border p-4">
            <div className="mb-3 flex items-center gap-2 border-b pb-2">
              <Package2 className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Productos ({order.itemsCount})</h3>
            </div>
            <div className="space-y-2">
              {(order.items ?? []).map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity}x {formatCurrency(item.subtotal / item.quantity)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Resumen */}
          <div className="rounded-xl border p-4">
            <div className="mb-3 flex items-center gap-2 border-b pb-2">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Resumen</h3>
              <Badge
                variant={getBusinessStatusMeta(order.businessStatus).variant}
                className={getBusinessStatusMeta(order.businessStatus).className}
              >
                {getBusinessStatusMeta(order.businessStatus).label}
              </Badge>
              {isNotDeliveredByStock(order) ? (
                <Badge variant="destructive">
                  No entregado por falta de stock
                </Badge>
              ) : null}
              {isPartialDelivery(order) ? (
                <Badge
                  variant="secondary"
                  className="bg-amber-500/15 text-amber-700 dark:text-amber-300"
                >
                  Entrega parcial
                </Badge>
              ) : null}
            </div>
            <div className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {isNotDeliveredByStock(order) ? (
                <div className="sm:col-span-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  Este pedido no fue entregado porque no habia stock suficiente en inventario.
                </div>
              ) : null}
              {isPartialDelivery(order) ? (
                <div className="sm:col-span-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  Este pedido fue entregado parcialmente por falta de stock.
                </div>
              ) : null}
              <div className="flex justify-between sm:contents">
                <span className="text-muted-foreground">Estado de pago</span>
                <span className="font-medium">{getPaymentStatusMeta(order.paymentStatus).label}</span>
              </div>
              <div className="flex justify-between sm:contents">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between sm:contents">
                <span className="text-muted-foreground">Envio</span>
                <span className="font-medium">{formatCurrency(order.tax)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between sm:contents">
                  <span className="text-muted-foreground">Descuento</span>
                  <span className="font-medium text-red-500">-{formatCurrency(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between sm:contents border-t pt-2">
                <span className="font-semibold">Total</span>
                <span className="font-semibold text-lg">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>

          {(() => {
            const differences = parseDeliveryDifferences(order);
            if (differences.partial.length === 0 && differences.notDelivered.length === 0) {
              return null;
            }

            return (
              <div className="rounded-xl border p-4">
                <div className="mb-3 flex items-center gap-2 border-b pb-2">
                  <Package2 className="h-4 w-4 text-muted-foreground" />
                  <h3 className="font-semibold">Detalle de entrega por stock</h3>
                </div>

                <div className="space-y-3">
                  {differences.partial.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                        Entregados parcialmente
                      </p>
                      {differences.partial.map((item) => (
                        <div key={`partial-${item.productName}`} className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm">
                          <span className="font-medium">{item.productName}</span>
                          <p className="text-xs text-muted-foreground">
                            Pedido: {item.requested} · Entregado: {item.delivered}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {differences.notDelivered.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">
                        No entregados por falta de stock
                      </p>
                      {differences.notDelivered.map((productName) => (
                        <div key={`not-delivered-${productName}`} className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm">
                          <span className="font-medium">{productName}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })()}

          {order.voucherImageUrl ? (
            <div className="rounded-xl border p-4">
              <div className="mb-3 flex items-center gap-2 border-b pb-2">
                <QrCode className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold">Voucher de pago</h3>
              </div>
              <a
                href={order.voucherImageUrl}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                <Image
                  src={order.voucherImageUrl}
                  alt="Voucher de pago"
                  width={960}
                  height={720}
                  className="max-h-[360px] w-full rounded-lg border object-contain"
                />
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </ModalLayout>
  );
}
