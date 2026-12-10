"use client"

import { ArrowRight, Calculator, MessageCircle, ShieldCheck, Zap } from "lucide-react"
import Link from "next/link"

import { QuoteGenerator } from "@/components/store/quote-generator"
import { useToast } from "@/hooks/use-toast"
import { createQuoteRequest } from "@/lib/api"
import type { Product, QuoteRequest } from "@/lib/types"

function formatSource(source: string) {
  return source
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" / ")
}

export function QuoteGeneratorPage({
  products,
  selectedProductIds,
  source,
}: {
  products: Product[]
  selectedProductIds: string[]
  source: string
}) {
  const { toast } = useToast()
  const selectedProducts = selectedProductIds
    .map((productId) => products.find((product) => product.id === productId))
    .filter((product): product is Product => product !== undefined)
    .map((product) => ({ product, quantity: 1 }))

  const handleQuoteSubmit = async (quote: QuoteRequest) => {
    const result = await createQuoteRequest({
      ...quote,
      source,
    })

    toast({
      title: "Solicitud registrada",
      description: `Tu solicitud ${result.request.code} ya esta disponible para el equipo comercial.`,
    })

    return result
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-border bg-card px-6 py-6 text-card-foreground sm:px-8 lg:px-10 lg:py-8">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <h1 className="font-display max-w-4xl text-3xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-4xl lg:text-5xl">
              Construye una propuesta comercial lista para cerrar negocio.
            </h1>
            <p className="mt-2 text-xs font-medium text-muted-foreground">Cotizacion por volumen</p>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Selecciona productos, define cantidades y registra una solicitud clara para que ventas responda con precio especial, reserva de stock o propuesta integral.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground transition hover:bg-secondary/80"
              >
                Ir al catalogo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/promotions"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Ver promociones
                <Zap className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-border">
            <div className="lg:py-3 lg:first:pt-0">
              <dt className="text-xs font-medium text-muted-foreground">Precargados</dt>
              <dd className="mt-1 text-lg font-semibold text-foreground">{selectedProducts.length}</dd>
              <dd className="mt-1 text-xs text-muted-foreground">items listos desde tu flujo actual</dd>
            </div>
            <div className="lg:py-3">
              <dt className="text-xs font-medium text-muted-foreground">Catalogo</dt>
              <dd className="mt-1 text-lg font-semibold text-foreground">{products.length}</dd>
              <dd className="mt-1 text-xs text-muted-foreground">productos disponibles para cotizar</dd>
            </div>
            <div className="lg:py-3 lg:last:pb-0">
              <dt className="text-xs font-medium text-muted-foreground">Origen</dt>
              <dd className="mt-1 text-base font-semibold text-foreground">{formatSource(source)}</dd>
              <dd className="mt-1 text-xs text-muted-foreground">la solicitud queda etiquetada para ventas</dd>
            </div>
          </dl>
        </div>
      </section>

      <ol className="divide-y border-y border-border lg:grid lg:grid-cols-3 lg:divide-x lg:divide-y-0 lg:border-y-0">
        <li className="flex gap-3 py-4 lg:pr-5">
          <Calculator aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold text-foreground">1. Arma la mezcla</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              Selecciona referencias, suma cantidades y deja notas por item para evitar ida y vuelta innecesaria.
            </p>
          </div>
        </li>
        <li className="flex gap-3 py-4 lg:px-5">
          <MessageCircle aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold text-foreground">2. Contexto comercial</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              Completa cliente, empresa, direccion y tipo de proyecto para que la respuesta ya salga mejor encaminada.
            </p>
          </div>
        </li>
        <li className="flex gap-3 py-4 lg:pl-5">
          <ShieldCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold text-foreground">3. Salida lista</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              La solicitud queda guardada en dashboard con subtotal referencial, unidades, notas y detalle del proyecto.
            </p>
          </div>
        </li>
      </ol>

      <section>
        <QuoteGenerator
          products={products}
          selectedProducts={selectedProducts}
          onQuoteSubmit={handleQuoteSubmit}
        />
      </section>
    </div>
  )
}
