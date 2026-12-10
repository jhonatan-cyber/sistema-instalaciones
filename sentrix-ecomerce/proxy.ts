import { NextResponse } from "next/server"







function buildReportOnlyCsp(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://*.pusher.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https: wss:",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ")
}

export default function proxy() {
  const response = NextResponse.next()
  response.headers.set("Content-Security-Policy-Report-Only", buildReportOnlyCsp())
  return response
}

export const config = {

  matcher: ["/((?!api|_next/static|_next/image|sw.js|serwist/|workbox-.*|manifest.json|icons|img).*)"],
}
