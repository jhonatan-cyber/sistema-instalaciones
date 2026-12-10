


















import "server-only"

import { NextResponse } from "next/server"
import { fetchStoreRemote } from "./store-api-root"

const isDevelopment = process.env.NODE_ENV !== "production"

export interface BuildForwardedResponseOptions {





  cacheControl?: string
}








export async function buildForwardedResponse(
  response: Response,
  options: BuildForwardedResponseOptions = {},
): Promise<NextResponse> {
  const payload = await response.text()

  return new NextResponse(payload, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
      "Cache-Control": options.cacheControl ?? response.headers.get("cache-control") ?? "no-store",
    },
  })
}








export function buildProxyError(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 502 })
}

export async function proxyStoreGet(remoteUrl: string, errorMessage: string) {
  if (isDevelopment) {
    console.log(`[proxyStoreGet] Fetching from: ${remoteUrl}`)
  }
  try {
    const response = await fetchStoreRemote(remoteUrl)

    if (isDevelopment) {
      console.log(`[proxyStoreGet] Response status: ${response.status}`)
    }

    return buildForwardedResponse(response)
  } catch (error) {
    console.error(`[proxyStoreGet] ${errorMessage}`, error)
    return buildProxyError(errorMessage)
  }
}
