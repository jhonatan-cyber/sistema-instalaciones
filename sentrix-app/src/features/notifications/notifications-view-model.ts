import type { Href } from "expo-router"

export function getMobileNotificationDestination(link: string | null): Href | null {
  if (!link || !link.startsWith("/") || link.startsWith("//")) return null
  const path = link.split(/[?#]/, 1)[0]
  if (path === "/sales") return "/(app)/(tabs)/sales"
  if (path === "/quotations") return "/(app)/(tabs)/quotations"

  const saleMatch = path.match(/^\/sales\/([^/]+)$/)
  if (saleMatch) {
    try {
      const id = decodeURIComponent(saleMatch[1])
      if (!id || id.includes("/") || id.includes("\\")) return null
      return { pathname: "/sales/[id]", params: { id } }
    } catch {
      return null
    }
  }

  if (/^\/installations\/[^/]+$/.test(path)) {
    return { pathname: "/modules/[module]", params: { module: "installations" } }
  }
  if (path === "/payrolls") {
    return { pathname: "/modules/[module]", params: { module: "payrolls" } }
  }

  return null
}