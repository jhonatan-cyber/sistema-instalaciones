const PRIVATE_IP_RE =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?\//

const PRODUCT_IMAGE_FALLBACKS: Record<string, string> = {
  "Electrificador-Para-Cerca-1782425173440-972e009ff412.webp":
    "Aislador-Negro-Tipo-Rosca-1796397959787-4e50f73840d8.webp",
  "Camara-Hdcvi-Cooper-Bala-Metalica-2mp-Largo-Alcance-80m-1778696268047-43ab3f9bf055.webp":
    "Camara-Hdcvi-Cooper-Bala-Metalica-Con-Audio-2mp-1777311468320-b495c8a800b4.webp",
  "Camara-Hdcvi-Cooper-Bala-Metalica-2mp-Largo-Alcance-80m-1778696268957-6320542f9c75.webp":
    "Camara-Hdcvi-Cooper-Bala-Metalica-Con-Audio-2mp-1777311494046-8a4eba9af76a.webp",
  "Camara-Hdcvi-Cooper-Bala-Metalica-2mp-Largo-Alcance-80m-1778696269691-7ed8a3a28fe4.webp":
    "Camara-Hdcvi-Cooper-Bala-Metalica-Con-Audio-2mp-1777311468320-b495c8a800b4.webp",
  "Camara-Hdcvi-Cooper-Bala-Metalica-2mp-Largo-Alcance-80m-1778696269897-10a0c841a2f0.webp":
    "Camara-Hdcvi-Cooper-Bala-Metalica-Con-Audio-2mp-1777311494046-8a4eba9af76a.webp",
}

function rewriteMissingProductImageUrl(url: string): string | null {
  try {
    const parsedUrl = new URL(url, "http://storefront.local")
    const productImage =
      parsedUrl.pathname.match(/^\/img\/products\/(.+)$/) ??
      parsedUrl.pathname.match(/^\/api\/uploads\/files\/products\/(.+)$/)
    const replacement = productImage
      ? PRODUCT_IMAGE_FALLBACKS[productImage[1]!]
      : null

    if (!replacement) return null

    return `/api/uploads/files/products/${replacement}${parsedUrl.search}${parsedUrl.hash}`
  } catch {
    return null
  }
}

function rewritePublicUploadUrl(url: string): string {
  try {
    const parsedUrl = new URL(url, "http://storefront.local")
    const publicImage = parsedUrl.pathname.match(
      /^\/img\/(products|brands|ads|storefront|slide)\/(.+)$/,
    )
    const legacyR2Image = parsedUrl.pathname.match(
      /^\/(products|brands|ads|storefront|slide)\/(.+)$/,
    )
    const publicUpload = parsedUrl.pathname.match(
      /^\/api\/uploads\/files\/(products|brands|ads|storefront)\/(.+)$/,
    )
    const slideUpload = parsedUrl.pathname.match(
      /^\/api\/uploads\/files\/slides\/(.+)$/,
    )

    const imagePath = publicImage ?? legacyR2Image
    const bucket =
      imagePath?.[1] === "slide"
        ? "slides"
        : (imagePath?.[1] ??
          publicUpload?.[1] ??
          (slideUpload ? "slides" : null))
    const filename = imagePath?.[2] ?? publicUpload?.[2] ?? slideUpload?.[1]

    if (bucket && filename) {
      return `/api/uploads/files/${bucket}/${filename}${parsedUrl.search}${parsedUrl.hash}`
    }
  } catch {
    return url
  }

  return url
}

export function rewriteImageUrl(url: string | null | undefined): string | null {
  const rawUploadsBase =
    process.env.NEXT_PUBLIC_UPLOADS_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim()
  if (!url) return null
  const trimmedUrl = url.trim()

  if (!trimmedUrl) return null

  const replacementUrl = rewriteMissingProductImageUrl(trimmedUrl)
  if (replacementUrl) return replacementUrl

  const publicImageProxyUrl = rewritePublicUploadUrl(trimmedUrl)
  if (publicImageProxyUrl !== trimmedUrl) return publicImageProxyUrl

  if (!/^https?:\/\//i.test(trimmedUrl)) {
    const relativePublicImageProxyUrl = rewritePublicUploadUrl(trimmedUrl)
    if (relativePublicImageProxyUrl !== trimmedUrl)
      return relativePublicImageProxyUrl
  }

  const normalizedRawBase = rawUploadsBase?.replace(/\/+$/, "") ?? ""
  const normalizedBase = normalizedRawBase.endsWith("/api")
    ? normalizedRawBase.slice(0, -4)
    : normalizedRawBase

  if (/^https?:\/\/somme\.nuwesomme\.cloud(?:\/|$)/i.test(trimmedUrl)) {
    const uploadsBase =
      normalizedBase || "https://dashboard.sommetechnology.com"
    return rewritePublicUploadUrl(
      trimmedUrl.replace(/^https?:\/\/somme\.nuwesomme\.cloud/i, uploadsBase),
    )
  }

  if (!rawUploadsBase) {
    const localUploadPath = trimmedUrl.replace(PRIVATE_IP_RE, "/")
    if (localUploadPath !== trimmedUrl) {
      const publicImageProxyUrl = rewritePublicUploadUrl(localUploadPath)
      if (publicImageProxyUrl !== localUploadPath) return publicImageProxyUrl
      if (localUploadPath.startsWith("/api/uploads/files/"))
        return localUploadPath
    }
    return url
  }

  if (trimmedUrl.startsWith("/img/")) {
    return rewritePublicUploadUrl(`${normalizedBase}${trimmedUrl}`)
  }

  if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://")) {
    const normalizedPath = trimmedUrl.startsWith("/")
      ? trimmedUrl
      : `/${trimmedUrl}`
    return rewritePublicUploadUrl(`${normalizedBase}${normalizedPath}`)
  }

  const uploadsUrl = trimmedUrl.replace(PRIVATE_IP_RE, `${normalizedBase}/`)
  return uploadsUrl === trimmedUrl
    ? uploadsUrl
    : rewritePublicUploadUrl(uploadsUrl)
}
