export function toUploadsApiPath(src?: string | null) {
  if (!src) return null

  const match = src.match(/^\/img\/(products|brands|warranties)\/(.+)$/)
  if (!match) return null

  const [, bucket, fileName] = match
  return `/api/uploads/files/${bucket}/${fileName}`
}
