import Link from "next/link"
import { CheckCircle2, ShieldCheck, ShoppingBag, Truck } from "lucide-react"
import { StoreHeader } from "@/components/store/header"
import { StoreFooter } from "@/components/store/footer"
import { Button } from "@/components/ui/button"
import { getOrderById } from "@/lib/api"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Confirmación de Pedido",
  description: "Tu pedido ha sido confirmado. Cámaras IP, grabadores NVR, kits de seguridad y más en SENTRIX.",
  alternates: { canonical: "/order-confirmation" },
  robots: { index: false },
  openGraph: {
    title: "Confirmación de Pedido | SENTRIX",
    description: "Pedido confirmado",
    url: "/order-confirmation",
    type: "website",
  },
}

function formatCurrency(value: number | null | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) return "A coordinar"
  return `BOB ${value.toLocaleString("es-BO")}`
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Pendiente"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString("es-BO", { dateStyle: "medium", timeStyle: "short" })
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const resolvedParams = await params
  const lookup = await getOrderById(resolvedParams.orderId)
  const order = lookup.ok ? lookup.order : null
  const displayCode =
    order?.code?.trim() ||
    order?.orderId?.slice(0, 8) ||
    order?.id?.slice(0, 8) ||
    resolvedParams.orderId.slice(0, 8)
  const shortId = displayCode.toUpperCase()

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />
      <main className="container mx-auto px-4 py-10 sm:py-16">
        <div className="mx-auto max-w-3xl">
          {/* Hero header */}
          <div className="border-b border-border pb-6 sm:pb-8">
            <CheckCircle2 className="h-10 w-10 text-emerald-700 sm:h-12 sm:w-12" />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              ¡Pedido recibido!
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground sm:mt-3 sm:text-base">
              Tu pedido quedó registrado como pendiente y ya entró al flujo de coordinación comercial.
            </p>
          </div>

          {/* Body */}
          <div className="pt-6 sm:pt-8">
            {/* Order number */}
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Número de pedido
            </p>
            <p className="mt-1.5 font-mono text-2xl font-black tracking-tight sm:text-3xl">
              #{shortId}
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Recibirás el detalle de tu pedido y el equipo de SENTRIX se comunicará contigo por WhatsApp para coordinar la atención.
            </p>

            {/* Info cards */}
            <div className="mt-5 grid gap-4 border-y border-border py-4 sm:grid-cols-2 sm:divide-x sm:divide-border">
              <div className="text-sm sm:pr-4">
                <p className="flex items-center gap-2 font-semibold text-foreground">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" /> Confirmación segura
                </p>
                <p className="mt-1.5 text-muted-foreground">Pedido registrado en estado pendiente y listo para seguimiento.</p>
              </div>
              <div className="border-t border-border pt-4 text-sm sm:border-t-0 sm:pl-4 sm:pt-0">
                <p className="flex items-center gap-2 font-semibold text-foreground">
                  <Truck className="h-4 w-4 text-muted-foreground" /> Próximo paso
                </p>
                <p className="mt-1.5 text-muted-foreground">Nos comunicaremos por WhatsApp para coordinar entrega, pago y seguimiento.</p>
              </div>
            </div>

            {/* Order detail */}
            {order && (
              <div className="mt-6 border-t border-border pt-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  Detalle del pedido
                </p>
                <div className="mt-3 grid gap-x-6 sm:grid-cols-2">
                  <div className="border-b border-border py-3 text-sm sm:border-b-0 sm:pr-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cliente</p>
                    <p className="mt-1.5 font-semibold text-foreground">{order.customer?.name || "Sin nombre"}</p>
                    <p className="text-muted-foreground">{order.customer?.email || "Sin email"}</p>
                    {order.customer?.phone && (
                      <p className="text-muted-foreground">{order.customer.phone}</p>
                    )}
                  </div>
                  <div className="border-b border-border py-3 text-sm sm:border-b-0 sm:pl-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Estado</p>
                    <p className="mt-1.5 font-semibold text-foreground">{order.status || "Pendiente"}</p>
                    <p className="text-muted-foreground">Creado: {formatDate(order.createdAt)}</p>
                    <p className="font-bold text-foreground">Total: {formatCurrency(order.total)}</p>
                  </div>
                </div>

                {order.items.length > 0 && (
                  <div className="mt-4 border-t border-border pt-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Productos
                    </p>
                    <div className="mt-2 space-y-2.5">
                      {order.items.map((item) => (
                        <div
                          key={`${item.productId}-${item.productName}`}
                          className="flex items-start justify-between gap-3 border-b border-dashed border-border/60 pb-2.5 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground">{item.productName}</p>
                            <p className="text-muted-foreground">× {item.quantity}</p>
                          </div>
                          <p className="shrink-0 font-bold text-foreground">
                            {formatCurrency(item.productPrice)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {lookup.error && !order && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                <p className="font-semibold">Detalle limitado</p>
                <p className="mt-1.5 leading-5">{lookup.error}</p>
              </div>
            )}

            {/* CTAs */}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="h-11 flex-1 rounded-xl">
                <Link href="/catalog">Seguir comprando</Link>
              </Button>
              <Button asChild variant="outline" className="h-11 flex-1 rounded-xl">
                <Link href="/cart">
                  <ShoppingBag className="mr-2 h-4 w-4" /> Ver carrito
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  )
}

