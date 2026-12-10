import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { CheckoutFormValues } from "@/lib/checkout-types"

type CheckoutOrderItem = {
  id: string
  name: string
  price: number
  quantity: number
}

type CheckoutOrderSummaryProps = {
  items: CheckoutOrderItem[]
  subtotal: number
  finalTotal: number
  deliveryMethod: CheckoutFormValues["deliveryMethod"]
}

export function CheckoutOrderSummary({
  items,
  subtotal,
  finalTotal,
  deliveryMethod,
}: CheckoutOrderSummaryProps) {
  return (
    <Card className="h-fit rounded-xl border-border shadow-none xl:sticky xl:top-32">
      <CardHeader>
        <CardTitle className="text-2xl font-black tracking-tight">
          Resumen del pedido
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 border-b border-border py-3 text-sm last:border-0"
            >
              <div>
                <p className="font-semibold text-foreground">{item.name}</p>
                <p className="text-muted-foreground">
                  Cantidad: {item.quantity}
                </p>
              </div>
              <span className="font-bold">
                BOB {(item.price * item.quantity).toLocaleString("es-BO")}
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold">
              BOB {subtotal.toLocaleString("es-BO")}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Entrega</span>
            <span className="font-semibold">
              {deliveryMethod === "delivery"
                ? "Con envio"
                : "Recoge el cliente"}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Cargo por envio</span>
            <span className="font-semibold text-amber-600">
              {deliveryMethod === "delivery"
                ? "No incluido · a coordinar"
                : "Sin recargo"}
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between border-t pt-4">
            <span className="text-base font-semibold">Total de productos</span>
            <span className="text-2xl font-black">
              BOB {finalTotal.toLocaleString("es-BO")}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
