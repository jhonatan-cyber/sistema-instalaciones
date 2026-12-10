export function getStorefrontBaseUrl(fallbackUrl?: string): string {
  const appUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim()?.replace(/\/api\/?$/, "") ||
    process.env.NEXTAUTH_URL?.trim() ||
    fallbackUrl?.trim() ||
    "http://localhost:3000"

  return appUrl.replace(/\/$/, "")
}
