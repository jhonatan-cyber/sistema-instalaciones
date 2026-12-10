const UPLOAD_PATH_BASE = "https://upload-path.local"

export function toPublicUploadPath(src?: string | null) {
  if (!src?.trim()) return null

  const trimmedSrc = src.trim()

  try {
    const url = new URL(trimmedSrc, UPLOAD_PATH_BASE)
    const publicUpload = url.pathname.match(
      /^\/api\/uploads\/files\/(products|brands|ads|storefront)\/(.+)$/,
    )
    const slideUpload = url.pathname.match(/^\/api\/uploads\/files\/slides\/(.+)$/)
    const publicImage = url.pathname.match(/^\/img\/(products|brands|ads|storefront|slide)\/(.+)$/)
    const legacyR2Image = url.pathname.match(/^\/(products|brands|ads|storefront|slide)\/(.+)$/)

    if (publicUpload) {
      url.pathname = `/img/${publicUpload[1]}/${publicUpload[2]}`
    } else if (slideUpload) {
      url.pathname = `/img/slide/${slideUpload[1]}`
    } else if (publicImage) {
      url.pathname = `/img/${publicImage[1]}/${publicImage[2]}`
    } else if (legacyR2Image) {
      url.pathname = `/img/${legacyR2Image[1]}/${legacyR2Image[2]}`
    } else {
      return src
    }

    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return src
  }
}

export function toUploadsApiPath(src?: string | null) {
  if (!src) return null

  const match = src.match(/^\/img\/(products|brands|warranties|ads|storefront)\/(.+)$/)
  if (!match) return null

  const [, bucket, fileName] = match
  return `/api/uploads/files/${bucket}/${fileName}`
}
