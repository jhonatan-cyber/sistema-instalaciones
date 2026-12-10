function getUploadsBaseUrl(): URL | null {
  const configuredBase =
    process.env.NEXT_PUBLIC_UPLOADS_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim()
  const rawBase = configuredBase || (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "")

  if (!rawBase) return null

  try {
    const url = new URL(rawBase)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null

    url.pathname = url.pathname.replace(/\/+$/, "").replace(/\/api$/i, "")
    url.search = ""
    url.hash = ""
    return url
  } catch {
    return null
  }
}

function getLocalErpFallbackUrl(upstreamUrl: URL, isPublicImage: boolean): URL | null {
  if (
    process.env.NODE_ENV !== "development" ||
    !isPublicImage ||
    !["localhost", "127.0.0.1"].includes(upstreamUrl.hostname) ||
    upstreamUrl.port === "5000"
  ) {
    return null
  }

  const fallbackUrl = new URL(upstreamUrl)
  fallbackUrl.port = "5000"
  return fallbackUrl
}

function getHostedImageFallbackUrl(upstreamUrl: URL, isPublicImage: boolean): URL | null {
  if (
    process.env.NODE_ENV !== "development" ||
    !isPublicImage ||
    !["localhost", "127.0.0.1"].includes(upstreamUrl.hostname)
  ) {
    return null
  }

  return new URL(upstreamUrl.pathname, "https://dashboard.sommetechnology.com")
}

export const dynamic = "force-dynamic"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params
  const hasInvalidPathSegment = path.some(
    (segment) => !segment || segment === "." || segment === ".." || /[\\/\u0000-\u001f\u007f]/.test(segment),
  )
  if (!path.length || hasInvalidPathSegment) {
    return Response.json({ error: "Invalid upload path" }, { status: 400 })
  }

  const upstreamUrl = getUploadsBaseUrl()
  if (!upstreamUrl) {
    return Response.json({ error: "Image storage is not configured" }, { status: 503 })
  }

  const bucket = path[0]?.toLowerCase() ?? ""
  const isPublicImage = ["products", "brands", "ads", "storefront", "slide", "slides"].includes(bucket)
  const upstreamPath = isPublicImage
    ? ["img", bucket === "slides" ? "slide" : bucket, ...path.slice(1)]
    : ["api", "uploads", "files", ...path]
  upstreamUrl.pathname = `${upstreamUrl.pathname.replace(/\/+$/, "")}/${upstreamPath.map(encodeURIComponent).join("/")}`

  try {
    let upstream: Response
    try {
      upstream = await fetch(upstreamUrl.toString(), { cache: "no-store" })
    } catch (error) {
      const localErpFallbackUrl = getLocalErpFallbackUrl(upstreamUrl, isPublicImage)
      if (!localErpFallbackUrl) throw error

      upstream = await fetch(localErpFallbackUrl.toString(), { cache: "no-store" })
    }

    if (upstream.status === 404) {
      const hostedImageFallbackUrl = getHostedImageFallbackUrl(upstreamUrl, isPublicImage)
      if (hostedImageFallbackUrl) {
        try {
          const hostedImage = await fetch(hostedImageFallbackUrl.toString(), { cache: "no-store" })
          if (hostedImage.status !== 404) upstream = hostedImage
        } catch {
          // Keep the original 404 when the hosted image service is unavailable.
        }
      }
    }

    const headers = new Headers()
    for (const name of ["content-type", "cache-control", "etag", "last-modified"]) {
      const value = upstream.headers.get(name)
      if (value) headers.set(name, value)
    }

    return new Response(upstream.body, { status: upstream.status, headers })
  } catch {
    return Response.json({ error: "Image service is unavailable" }, { status: 502 })
  }
}