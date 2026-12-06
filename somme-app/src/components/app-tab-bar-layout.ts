export const APP_TAB_BAR_HEIGHT = 68
export const APP_TAB_BAR_MIN_BOTTOM = 12

export type AppTabHref = "/sales" | "/inventory" | "/dashboard" | "/cash" | "/quotations"

export function getAppTabBarContentPadding(bottomInset: number) {
  const barOverlap = Math.max(APP_TAB_BAR_MIN_BOTTOM - bottomInset, 0)
  return APP_TAB_BAR_HEIGHT + barOverlap + 16
}

export function getAppFabBottomOffset(bottomInset: number) {
  return APP_TAB_BAR_HEIGHT + Math.max(APP_TAB_BAR_MIN_BOTTOM, bottomInset) + 16
}

export function getActiveAppTab(pathname: string): AppTabHref | null {
  if (matchesPath(pathname, "/sales")) return "/sales"
  if (matchesPath(pathname, "/inventory")) return "/inventory"
  if (matchesPath(pathname, "/dashboard")) return "/dashboard"
  if (matchesPath(pathname, "/cash")) return "/cash"
  if (matchesPath(pathname, "/quotations")) return "/quotations"
  return null
}

function matchesPath(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`)
}