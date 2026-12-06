"use client"

import { useState } from "react"
import { ModalLayout } from "@/components/ui/modal-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { PackageCheck, Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import { formatCurrency } from "@/lib/format-utils"
import type { Purchase } from "@/lib/types"

interface ReceivePurchaseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  purchase: Purchase | null
  onSuccess: () => void
}

export function ReceivePurchaseDialog({
  open,
  onOpenChange,
  purchase,
  onSuccess,
}: ReceivePurchaseDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [receiveMode, setReceiveMode] = useState<"full" | "partial">("full")
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  if (!purchase) return null

  const total = Number(purchase.total)
  const isPartial = purchase.status === "parcial"
  const canPartialReceive = purchase.status === "borrador" || purchase.status === "pendiente"

  async function handleReceive() {
    if (!purchase) return
    try {
      setIsSubmitting(true)

      const items = (purchase.items || [])
        .map((item) => ({
          purchaseItemId: item.id,
          quantity: receiveMode === "full"
            ? item.quantity - (item.receivedQuantity || 0)
            : (quantities[item.id] || 0),
        }))
        .filter((item) => item.quantity > 0)

      if (items.length === 0) {
        toast.error("Ingrese al menos una cantidad a recibir")
        return
      }

      await apiFetchJson(`/api/purchases/${purchase.id}/receive`, {
        method: "POST",
        body: JSON.stringify({ items }),
      })

      toast.success(
        receiveMode === "full"
          ? "Compra recibida completamente"
          : "Compra marcada como recepción parcial",
        {
          description: `${purchase.supplier?.name || "Proveedor"} — ${formatCurrency(total)}`,
          icon: <CheckCircle2 className="h-5 w-5" />,
        },
      )

      onSuccess()
      onOpenChange(false)
      setReceiveMode("full")
      setQuantities({})
    } catch (error) {
      toast.error("Error al recibir la compra", {
        description: error instanceof Error ? error.message : "Error desconocido",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const statusBadge = isPartial ? (
    <Badge variant="secondary" className="bg-amber-100 text-amber-700">Parcial</Badge>
  ) : purchase.status === "borrador" || purchase.status === "pendiente" ? (
    <Badge variant="outline" className="border-orange-500 text-orange-500">Borrador</Badge>
  ) : null

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Recibir Compra"
      description={`Proveedor: ${purchase.supplier?.name || "Desconocido"}`}
      icon={<PackageCheck className="h-5 w-5" />}
      maxWidth="md"
      headerColor="success"
      onCancel={() => onOpenChange(false)}
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: isSubmitting,
          className: "rounded-full",
        },
        {
          label: isSubmitting ? "Recibiendo..." : receiveMode === "full" ? "Recibir Todo" : "Marcar Parcial",
          onClick: handleReceive,
          disabled: isSubmitting,
          loading: isSubmitting,
          type: "button",
          className: "rounded-full bg-green-600 hover:bg-green-700",
        },
      ]}
    >
      <div className="space-y-4 p-1">
        {/* Purchase info */}
        <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total:</span>
            <span className="font-semibold">{formatCurrency(total)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Estado actual:</span>
            {statusBadge}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Productos:</span>
            <span className="text-sm">{purchase.items?.length || 0} ítems</span>
          </div>
        </div>

        {/* Receive mode */}
        {canPartialReceive && !isPartial && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Tipo de recepción:</p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={receiveMode === "full" ? "default" : "outline"}
                size="sm"
                onClick={() => setReceiveMode("full")}
                className="rounded-full flex-1"
              >
                Recibir Todo
              </Button>
              <Button
                type="button"
                variant={receiveMode === "partial" ? "default" : "outline"}
                size="sm"
                onClick={() => setReceiveMode("partial")}
                className="rounded-full flex-1"
              >
                Recepción Parcial
              </Button>
            </div>

            {receiveMode === "partial" && (
              <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Indique cuántas unidades llegaron de cada producto.
                </p>
                {purchase.items?.map((item) => {
                  const pending = item.quantity - (item.receivedQuantity || 0)
                  if (pending <= 0) return null
                  return (
                    <label key={item.id} className="grid grid-cols-[1fr_90px] items-center gap-3 text-sm">
                      <span>
                        {item.product?.name || item.productId}
                        <span className="block text-xs text-muted-foreground">Pendiente: {pending}</span>
                      </span>
                      <Input
                        type="number"
                        min={0}
                        max={pending}
                        value={quantities[item.id] || ""}
                        onChange={(event) => setQuantities((current) => ({
                          ...current,
                          [item.id]: Math.min(pending, Math.max(0, Number(event.target.value))),
                        }))}
                        aria-label={`Cantidad recibida de ${item.product?.name || item.productId}`}
                      />
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {isPartial && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Esta compra ya fue parcialmente recibida. Puede recibir el resto para marcarla como completa.
            </p>
          </div>
        )}
      </div>
    </ModalLayout>
  )
}
