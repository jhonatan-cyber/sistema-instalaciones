"use client";

import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreditCard } from "lucide-react";
import type { StoreAdminOrder } from "./types";
import {
  formatCurrency,
  getBusinessStatusMeta,
  
  parsePickupBranchName,
} from "./utils";

interface OrderProcessModalProps {
  processingOrder: StoreAdminOrder | null;
  updatingOrderId: string | null;
  paymentMethod: string;
  shippingCost: number;
  branchId: string;
  branches: Array<{ id: string; name: string; type: string }>;
  branchStock: Record<string, number>;
  isLoadingBranchStock: boolean;
  onClose: () => void;
  onPaymentMethodChange: (v: string) => void;
  onShippingCostChange: (v: number) => void;
  onBranchIdChange: (v: string) => void;
  onBranchStockReset: () => void;
  onProcess: () => void;
}

export function OrderProcessModal({
  processingOrder,
  updatingOrderId,
  paymentMethod,
  shippingCost,
  branchId,
  branches,
  branchStock,
  isLoadingBranchStock,
  onClose,
  onPaymentMethodChange,
  onShippingCostChange,
  onBranchIdChange,
  onBranchStockReset,
  onProcess,
}: OrderProcessModalProps) {
  return (
    <ModalLayout
      open={processingOrder !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={processingOrder ? `Procesar pedido - ${processingOrder.code}` : "Procesar pedido"}
      description={
        processingOrder
          ? `${processingOrder.customerName} · Total: ${formatCurrency(processingOrder.total)}`
          : "Confirma envio o entrega y descuenta stock"
      }
      icon={<CreditCard className="h-5 w-5" />}
      maxWidth="6xl"
      height="lg"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      actions={[
        {
          label: "Cancelar",
          onClick: onClose,
          variant: "outline",
          disabled: Boolean(updatingOrderId),
          className: "min-w-[120px] rounded-full",
        },
        {
          label: updatingOrderId ? "Procesando..." : "Procesar pedido",
          onClick: onProcess,
          disabled: Boolean(updatingOrderId),
          className: "min-w-[160px] rounded-full",
        },
      ]}
    >
      {processingOrder ? (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.7fr)_minmax(360px,0.8fr)]">
          <section className="min-w-0">
            <div className="mb-4 flex items-end justify-between gap-4 border-b pb-3">
              <div>
                <h3 className="text-base font-semibold">Productos del pedido</h3>
                <p className="text-sm text-muted-foreground">
                  {processingOrder.itemsCount} producto{processingOrder.itemsCount === 1 ? "" : "s"}
                </p>
              </div>
              {branchId ? (
                <span className="text-xs font-medium text-muted-foreground">
                  Stock segun sucursal seleccionada
                </span>
              ) : null}
            </div>

            <div className="grid gap-3">
              {(processingOrder.items ?? []).map((item) => {
                const productId = item.productCatalogId || item.productId || "";
                const stock = branchStock[productId] ?? 0;
                const hasStock = stock >= item.quantity;
                const unitPrice = item.quantity > 0 ? item.subtotal / item.quantity : 0;

                return (
                  <article
                    key={item.id}
                    className="rounded-xl border px-4 py-4"
                  >
                    <div className="mb-3">
                      <h4 className="whitespace-normal break-words text-sm font-semibold leading-5">
                        {item.productName}
                      </h4>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Cantidad
                        </div>
                        <div className="text-sm">{item.quantity}</div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Precio
                        </div>
                        <div className="text-sm">{formatCurrency(unitPrice)}</div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Total
                        </div>
                        <div className="text-sm font-medium">{formatCurrency(item.subtotal)}</div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Stock
                        </div>
                        <div className="text-sm">
                          {branchId
                            ? isLoadingBranchStock
                              ? "Consultando..."
                              : `${stock} u.`
                            : "-"}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Estado
                        </div>
                        {branchId ? (
                          isLoadingBranchStock ? (
                            <span className="text-xs text-muted-foreground">Cargando</span>
                          ) : (
                            <span className={hasStock ? "text-xs text-primary" : "text-xs text-red-500"}>
                              {hasStock ? "Stock suficiente" : `Faltan ${item.quantity - stock} u.`}
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-muted-foreground">Sin sucursal</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="space-y-6 border-l pl-0 xl:pl-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <span id="order-payment-method-label" className="text-sm font-medium">Metodo de pago</span>
                <Select value={paymentMethod} onValueChange={onPaymentMethodChange}>
                  <SelectTrigger aria-labelledby="order-payment-method-label" className="w-full rounded-full">
                    <SelectValue placeholder="Selecciona metodo de pago" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Efectivo</SelectItem>
                    <SelectItem value="transfer">Transferencia</SelectItem>
                    <SelectItem value="qr">QR</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {processingOrder.deliveryMethod === "delivery" && (
                <>
                  <div className="space-y-2">
                    <label htmlFor="order-shipping-cost" className="text-sm font-medium">Costo de envio</label>
                    <Input
                      id="order-shipping-cost"
                      type="number"
                      value={shippingCost}
                      onChange={(e) => onShippingCostChange(Number(e.target.value))}
                      placeholder="Monto del envio"
                      className="w-full rounded-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <span id="order-branch-label" className="text-sm font-medium">Sucursal de retiro</span>
                    <Select
                      value={branchId}
                      onValueChange={(value) => {
                        onBranchIdChange(value);
                        onBranchStockReset();
                      }}
                    >
                      <SelectTrigger aria-labelledby="order-branch-label" className="w-full rounded-full">
                        <SelectValue placeholder="Selecciona sucursal" />
                      </SelectTrigger>
                      <SelectContent>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {processingOrder.deliveryMethod === "pickup" ? (
                <div className="space-y-2">
                  <span className="text-sm font-medium">Sucursal de recojo</span>
                  <div className="rounded-lg border px-3 py-3 text-sm">
                    {parsePickupBranchName(processingOrder.notes)
                      ?? processingOrder.customerAddress
                      ?? "Sin sucursal registrada"}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-3 border-t pt-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">Resumen</h3>
                <Badge
                  variant={getBusinessStatusMeta(processingOrder.businessStatus).variant}
                  className={getBusinessStatusMeta(processingOrder.businessStatus).className}
                >
                  {getBusinessStatusMeta(processingOrder.businessStatus).label}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(processingOrder.subtotal)}</span>
              </div>
              {processingOrder.deliveryMethod === "delivery" && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Envio</span>
                  <span className="font-medium">{formatCurrency(shippingCost)}</span>
                </div>
              )}
              {processingOrder.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Descuento</span>
                  <span className="font-medium text-red-500">-{formatCurrency(processingOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-3 font-semibold">
                <span>Total</span>
                <span className="text-lg">{formatCurrency(processingOrder.subtotal + shippingCost - processingOrder.discount)}</span>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </ModalLayout>
  );
}
