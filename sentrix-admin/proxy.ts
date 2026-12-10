import { NextRequest, NextResponse } from "next/server"

const allowedMethods = "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS"
const allowedHeaders = "Accept, Authorization, Content-Type"
const allowedHeaderNames = new Set(allowedHeaders.toLowerCase().split(", "))

function isAllowedOrigin(origin: string, request: NextRequest) {
  let parsedOrigin: URL
  try {
    parsedOrigin = new URL(origin)
  } catch {
    return false
  }

  if (parsedOrigin.origin !== origin || !["http:", "https:"].includes(parsedOrigin.protocol)) return false

  const configuredOrigins = (process.env.MOBILE_WEB_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
  if (configuredOrigins.includes(parsedOrigin.origin)) return true

  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(parsedOrigin.hostname.toLowerCase())
  if (process.env.NODE_ENV !== "production" && isLoopback) return true

  return parsedOrigin.protocol === request.nextUrl.protocol &&
    parsedOrigin.hostname.toLowerCase() === request.nextUrl.hostname.toLowerCase()
}

function addCorsHeaders(response: NextResponse, origin: string) {
  response.headers.set("Access-Control-Allow-Origin", origin)
  response.headers.set("Access-Control-Allow-Methods", allowedMethods)
  response.headers.set("Access-Control-Allow-Headers", allowedHeaders)
  response.headers.set("Access-Control-Max-Age", "600")
  response.headers.set("Vary", "Origin")
  return response
}

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin")
  if (!origin) return NextResponse.next()
  if (!isAllowedOrigin(origin, request)) return new NextResponse(null, { status: 403 })

  if (request.method === "OPTIONS") {
    const requestedHeaders = request.headers.get("access-control-request-headers")
      ?.split(",")
      .map((header) => header.trim().toLowerCase())
      .filter(Boolean) ?? []
    if (requestedHeaders.some((header) => !allowedHeaderNames.has(header))) {
      return new NextResponse(null, { status: 403 })
    }

    return addCorsHeaders(new NextResponse(null, { status: 204 }), origin)
  }

  return addCorsHeaders(NextResponse.next(), origin)
}

export const config = {
  matcher: "/api/:path*",
}