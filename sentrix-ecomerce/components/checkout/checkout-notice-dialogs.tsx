import { Loader2, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type {
  DeliveryConfirmationNotice,
  PendingOrderNotice,
  PickupConfirmationNotice,
} from "@/lib/checkout-types"

type CheckoutNoticeDialogsProps = {
  pickupNotice: PickupConfirmationNotice | null
  deliveryNotice: DeliveryConfirmationNotice | null
  pendingNotice: PendingOrderNotice | null
  isSyncingPending: boolean
  onAcknowledgePickup: () => void
  onAcknowledgeDelivery: () => void
  onAcknowledgePending: () => void
  onRetryPendingSync: () => void
}

export function CheckoutNoticeDialogs({
  pickupNotice,
  deliveryNotice,
  pendingNotice,
  isSyncingPending,
  onAcknowledgePickup,
  onAcknowledgeDelivery,
  onAcknowledgePending,
  onRetryPendingSync,
}: CheckoutNoticeDialogsProps) {
  return (
    <>
      <Dialog open={pickupNotice !== null} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-lg"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Compra realizada</DialogTitle>
            <DialogDescription>
              {pickupNotice?.requiresPayment
                ? "Tu pedido fue registrado. Pasá a pagar y recoger en la sucursal seleccionada."
                : "Tu pedido fue registrado para recojo en sucursal."}
            </DialogDescription>
          </DialogHeader>
          {pickupNotice ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm font-semibold text-foreground">
                  {pickupNotice.branchName}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {pickupNotice.branchAddress}
                </p>
              </div>
              <div className="overflow-hidden rounded-lg border border-border">
                <iframe
                  title={`Mapa de ${pickupNotice.branchName}`}
                  src={pickupNotice.mapsEmbedUrl}
                  className="h-64 w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <Button
                type="button"
                className="w-full bg-primary text-primary-foreground hover:opacity-90"
                onClick={() =>
                  window.open(
                    pickupNotice.mapsUrl,
                    "_blank",
                    "noopener,noreferrer",
                  )
                }
              >
                Abrir en Google Maps
              </Button>
            </div>
          ) : null}
          <DialogFooter className="justify-center sm:justify-center">
            <Button
              type="button"
              className="w-full bg-primary text-primary-foreground hover:opacity-90 sm:w-auto"
              onClick={onAcknowledgePickup}
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deliveryNotice !== null} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-lg"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Compra registrada</DialogTitle>
            <DialogDescription>
              Tu compra fue generada correctamente. Nos pondremos en contacto
              para coordinar la entrega.
            </DialogDescription>
          </DialogHeader>
          {deliveryNotice ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">
                  Pedido:{" "}
                  <span className="font-semibold text-foreground">
                    #{deliveryNotice.orderCode}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  También podés escribirnos para coordinar tu entrega.
                </p>
              </div>
              <Button
                type="button"
                className="w-full bg-primary text-primary-foreground hover:opacity-90"
                onClick={() => {
                  window.open(
                    `https://wa.me/59179960578?text=${encodeURIComponent(`Hola, realicé la compra #${deliveryNotice.orderCode} y deseo coordinar la entrega.`)}`,
                    "_blank",
                    "noopener,noreferrer",
                  )
                  onAcknowledgeDelivery()
                }}
              >
                <MessageCircle className="h-4 w-4" /> Escribir por WhatsApp
              </Button>
            </div>
          ) : null}
          <DialogFooter className="justify-center sm:justify-center">
            <Button
              type="button"
              className="w-full bg-primary text-primary-foreground hover:opacity-90 sm:w-auto"
              onClick={onAcknowledgeDelivery}
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pendingNotice !== null} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-lg"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Pedido guardado en este dispositivo</DialogTitle>
            <DialogDescription>
              Tu pedido todavía no llegó al dashboard. Se enviará
              automáticamente cuando recuperes conexión.
            </DialogDescription>
          </DialogHeader>
          {pendingNotice ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                <p className="font-semibold">Pedido en cola</p>
                <p className="mt-1 break-all">
                  Referencia local: {pendingNotice.localId}
                </p>
                <p className="mt-1">{pendingNotice.message}</p>
              </div>
              <Button
                type="button"
                className="w-full bg-primary text-primary-foreground hover:opacity-90"
                onClick={onRetryPendingSync}
                disabled={isSyncingPending}
              >
                {isSyncingPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                    Sincronizando...
                  </>
                ) : (
                  "Reintentar ahora"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={onAcknowledgePending}
              >
                Entendido
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
