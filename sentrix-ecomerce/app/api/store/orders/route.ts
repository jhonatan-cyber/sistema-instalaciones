import { NextRequest, NextResponse } from "next/server"
import { getRemoteStoreOrdersUrl } from "@/lib/server-store-api"
import { buildForwardedResponse, buildProxyError } from "@/lib/server-store-proxy"
import { fetchStoreRemote } from "@/lib/store-api-root"
import { consumeRateLimit, getClientIpFromRequest } from "@/lib/server/rate-limit"
import {
  ORDER_BODY_MAX_BYTES,
  ORDER_RATE_BLOCK_MS,
  ORDER_RATE_MAX_ATTEMPTS,
  ORDER_RATE_WINDOW_MS,
} from "@/lib/server/order-limits"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIpFromRequest(request.headers)
    const attempt = consumeRateLimit({
          key: `store-order-create:${ip}`,
          windowMs: ORDER_RATE_WINDOW_MS,
          maxAttempts: ORDER_RATE_MAX_ATTEMPTS,
          blockMs: ORDER_RATE_BLOCK_MS,
        })

    if (!attempt.allowed) {
      return NextResponse.json(
        { error: "Demasiados pedidos. Intenta nuevamente mas tarde." },
        {
          status: 429,
          headers: { "Retry-After": String(attempt.retryAfterSeconds) },
        },
      )
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0")
    if (contentLength > ORDER_BODY_MAX_BYTES) {
      return NextResponse.json(
        { error: "El pedido es demasiado grande." },
        { status: 413, headers: { "Cache-Control": "no-store" } },
      )
    }

    const body = await request.text()
    if (body.length > ORDER_BODY_MAX_BYTES) {
      return NextResponse.json(
        { error: "El pedido es demasiado grande." },
        { status: 413, headers: { "Cache-Control": "no-store" } },
      )
    }

    const response = await fetchStoreRemote(getRemoteStoreOrdersUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body,
    })

    // cacheControl explícito: las respuestas de escritura nunca deben cachearse,
    // aunque el upstream envíe su propio cache-control.
    return buildForwardedResponse(response, { cacheControl: "no-store" })
  } catch (error) {
    console.error("Error proxying store order creation:", error)
    return buildProxyError("No se pudo conectar con el dashboard para crear el pedido.")
  }
}
