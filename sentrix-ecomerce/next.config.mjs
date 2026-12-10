import { networkInterfaces } from "os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { withSerwist } from "@serwist/turbopack"

const localDevOrigins = Object.values(networkInterfaces())
  .flat()
  .filter((network) => network && network.family === "IPv4" && !network.internal)
  .map((network) => network.address)




const useOptimizedImages = true

let nextConfig = {
  experimental: {
    goRoutes: true,
  },
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  allowedDevOrigins: localDevOrigins,
  poweredByHeader: false,


  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ]
  },
  images: {
    unoptimized: !useOptimizedImages,


    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "**.sommetechnology.com" },
      { protocol: "https", hostname: "sommetechnology.com" },
      { protocol: "https", hostname: "**.sommetechnology.com" },
    ],
    formats: useOptimizedImages ? ["image/avif", "image/webp"] : undefined,
  },
}

export default withSerwist(nextConfig)
