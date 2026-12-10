import Image from "next/image"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FinalizeOrderOptions } from "@/lib/checkout-types"

type CheckoutPaymentDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  createdOrderDeliveryMethod: "pickup" | "delivery" | null
  checkoutQrImageUrl: string | null
  qrReadDetected: boolean
  setQrReadDetected: (detected: boolean) => void
  voucherFile: File | null
  voucherPreviewUrl: string | null
  isDraggingVoucher: boolean
  setIsDraggingVoucher: (dragging: boolean) => void
  onVoucherFileSelect: (file: File | null) => void
  finalizeOrder: (options: FinalizeOrderOptions) => Promise<void>
  isCreatingOrder: boolean
}

export function CheckoutPaymentDialog({
  open,
  onOpenChange,
  createdOrderDeliveryMethod,
  checkoutQrImageUrl,
  qrReadDetected,
  setQrReadDetected,
  voucherFile,
  voucherPreviewUrl,
  isDraggingVoucher,
  setIsDraggingVoucher,
  onVoucherFileSelect,
  finalizeOrder,
  isCreatingOrder,
}: CheckoutPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-lg">
        <div className="overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle>Escaneá el QR para pagar</DialogTitle>
            <DialogDescription>
              Realizá el pago y luego continuá para ver el detalle de tu pedido.
            </DialogDescription>
          </DialogHeader>

          {!qrReadDetected && checkoutQrImageUrl ? (
            <Image
              src={checkoutQrImageUrl}
              alt="QR de pago"
              width={720}
              height={1102}
              className="mx-auto mt-4 h-auto w-full max-w-[340px]"
              priority
              unoptimized
            />
          ) : !qrReadDetected ? (
            <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4 text-center">
              <p className="text-base font-semibold">Próximamente</p>
              <p className="mt-1 text-sm text-muted-foreground">
                El pago con QR estará disponible en breve.
              </p>
            </div>
          ) : null}

          {qrReadDetected ? (
            <div className="mt-5 space-y-2">
              <Label htmlFor="voucher-upload">Subir voucher de pago</Label>
              <label
                htmlFor="voucher-upload"
                onDragOver={(event) => {
                  event.preventDefault()
                  setIsDraggingVoucher(true)
                }}
                onDragLeave={() => setIsDraggingVoucher(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setIsDraggingVoucher(false)
                  onVoucherFileSelect(event.dataTransfer.files?.[0] ?? null)
                }}
                className={`flex min-h-28 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed px-4 py-5 text-center transition ${
                  isDraggingVoucher
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    Arrastrá tu imagen aquí
                  </p>
                  <p className="text-xs text-muted-foreground">
                    o hacé clic para seleccionar desde tu dispositivo
                  </p>
                </div>
              </label>
              <Input
                id="voucher-upload"
                type="file"
                accept="image/*"
                onChange={(event) =>
                  onVoucherFileSelect(event.target.files?.[0] ?? null)
                }
                className="hidden"
              />
              <p className="text-xs text-muted-foreground">
                {voucherFile
                  ? `Imagen seleccionada: ${voucherFile.name}`
                  : "Adjuntá una imagen del pago."}
              </p>
              {voucherPreviewUrl ? (
                <div className="rounded-lg border border-border bg-card p-2">
                  <Image
                    src={voucherPreviewUrl}
                    alt="Previsualización del voucher"
                    width={1200}
                    height={900}
                    className="h-auto max-h-64 w-full rounded-xl object-contain"
                    unoptimized
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">
              Escaneá el QR y presioná{" "}
              <span className="font-semibold">Ya pagué</span> para cargar tu
              voucher.
            </p>
          )}
        </div>

        <DialogFooter className="justify-center border-t px-6 py-4 sm:justify-center">
          {!qrReadDetected ? (
            <>
              {createdOrderDeliveryMethod === "pickup" ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCreatingOrder}
                  className="w-full border-transparent bg-primary text-primary-foreground hover:opacity-90 sm:w-auto"
                  onClick={() =>
                    void finalizeOrder({ allowWithoutPayment: true })
                  }
                >
                  Continuar sin pagar
                </Button>
              ) : null}
              {checkoutQrImageUrl ? (
                <Button
                  type="button"
                  disabled={isCreatingOrder}
                  className="w-full bg-primary text-primary-foreground hover:opacity-90 sm:w-auto"
                  onClick={() => setQrReadDetected(true)}
                >
                  Ya pagué
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-lg sm:w-auto"
                  onClick={() => onOpenChange(false)}
                >
                  Entendido
                </Button>
              )}
            </>
          ) : (
            <Button
              type="button"
              disabled={isCreatingOrder || !voucherFile}
              className="w-full bg-primary text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              onClick={() => void finalizeOrder({ allowWithoutPayment: false })}
            >
              {isCreatingOrder ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                  Procesando...
                </>
              ) : (
                "Confirmar"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
