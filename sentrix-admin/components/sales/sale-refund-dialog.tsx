"use client"

import { useMemo, useState } from "react"
import { RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import { formatCurrency } from "@/lib/format-utils"
import type { Sale } from "@/lib/types"
import { Input } from "@/components/ui/input"
import { ModalLayout } from "@/components/ui/modal-layout"

interface SaleRefundDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sale: Sale
  onSuccess?: () => void
}

export function SaleRefundDialog({ open, onOpenChange, sale, onSuccess }: SaleRefundDialogProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [reason, setReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const amount = useMemo(() => sale.items.reduce(
    (sum, item) => sum + (quantities[item.productId] || 0) * Number(item.price),
    0,
  ), [quantities, sale.items])

  async function submit() {
    const items = sale.items
      .map((item) => ({ productId: item.productId, quantity: quantities[item.productId] || 0 }))
      .filter((item) => item.quantity > 0)
    if (!items.length) {
      toast.error("Seleccione al menos un producto")
      return
    }
    try {
      setIsSubmitting(true)
      await apiFetchJson("/api/sales/refund", {
        method: "POST",
        body: JSON.stringify({
          saleId: sale.id,
          amount,
          reason,
          items,
          idempotencyKey: crypto.randomUUID(),
        }),
      })
      toast.success("Devolución registrada", { description: formatCurrency(amount) })
      setQuantities({})
      setReason("")
      onOpenChange(false)
      onSuccess?.()
    } catch (error) {
      toast.error("No se pudo registrar la devolución", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Devolución parcial"
      description="Seleccione exclusivamente las unidades que regresan al inventario."
      icon={<RotateCcw className="h-5 w-5" />}
      maxWidth="lg"
      headerColor="warning"
      onCancel={() => onOpenChange(false)}
      actions={[
        { label: "Cancelar", onClick: () => onOpenChange(false), variant: "outline", disabled: isSubmitting },
        { label: `Devolver ${formatCurrency(amount)}`, onClick: submit, disabled: isSubmitting || amount <= 0, loading: isSubmitting },
      ]}
    >
      <div className="space-y-4">
        <div className="divide-y rounded-xl border bg-muted/20">
          {sale.items.map((item) => (
            <label key={item.id} className="grid grid-cols-[1fr_88px] items-center gap-4 p-3">
              <span className="text-sm font-medium">
                {item.product?.name || item.productId}
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  Vendido: {item.quantity} · {formatCurrency(item.price)} c/u
                </span>
              </span>
              <Input
                type="number"
                min={0}
                max={item.quantity}
                value={quantities[item.productId] || ""}
                onChange={(event) => setQuantities((current) => ({
                  ...current,
                  [item.productId]: Math.min(item.quantity, Math.max(0, Number(event.target.value))),
                }))}
                aria-label={`Cantidad a devolver de ${item.product?.name || item.productId}`}
              />
            </label>
          ))}
        </div>
        <label className="block space-y-1.5 text-sm font-medium">
          Motivo
          <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Cambio, defecto, error de entrega…" />
        </label>
        <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
          <span className="text-sm">Monto calculado</span>
          <strong>{formatCurrency(amount)}</strong>
        </div>
      </div>
    </ModalLayout>
  )
}
