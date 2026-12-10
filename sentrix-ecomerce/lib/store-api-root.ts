

























export interface ResolveStoreApiRootOptions {













  clientFallback?: boolean





  throwIfMissing?: boolean
}








function resolveConfiguredStoreRoot(): string | null {
  const explicitStoreRoot = process.env.NEXT_PUBLIC_STORE_API_URL?.trim()
  if (explicitStoreRoot) {
    return explicitStoreRoot.replace(/\/$/, "")
  }

  const apiRoot = process.env.NEXT_PUBLIC_API_URL?.trim()
  if (apiRoot) {
    const normalizedApiRoot = apiRoot.replace(/\/$/, "")

    if (normalizedApiRoot.endsWith("/store")) {
      return normalizedApiRoot
    }

    return `${normalizedApiRoot}/store`
  }

  if (process.env.NODE_ENV === "development") {
    return "http://localhost:5000/api/store"
  }

  return null
}

export function resolveStoreApiRoot(options: ResolveStoreApiRootOptions = {}): string {
  const { clientFallback = true, throwIfMissing = false } = options









  const explicitStoreRoot = process.env.NEXT_PUBLIC_STORE_API_URL?.trim()

  if (clientFallback && typeof window !== "undefined") {
    if (explicitStoreRoot) {
      return explicitStoreRoot.replace(/\/$/, "")
    }

    return "/api/store"
  }

  const configured = resolveConfiguredStoreRoot()
  if (configured) {
    return configured
  }

  if (throwIfMissing) {
    throw new Error(
      "No se configuró NEXT_PUBLIC_STORE_API_URL o NEXT_PUBLIC_API_URL para el proxy del storefront."
    )
  }

  return "/api/store"
}






export function resolveStoreApiRootOrNull(): string | null {
  return resolveConfiguredStoreRoot()
}








export function buildStoreApiUrl(
  path: string,
  options: ResolveStoreApiRootOptions = {},
  search?: string
): string {
  return joinStoreApiUrl(resolveStoreApiRoot(options), path, search)
}




















export async function fetchStoreRemote(url: string, init: RequestInit = {}): Promise<Response> {
  const { method, headers, cache, ...rest } = init




  const callerHeaders =
    headers instanceof Headers || Array.isArray(headers)
      ? Object.fromEntries(headers)
      : (headers ?? {})

  return fetch(url, {
    ...rest,
    method: method ?? "GET",
    cache: cache ?? "no-store",
    headers: {
      Accept: "application/json",
      "ngrok-skip-browser-warning": "true",
      ...callerHeaders,
    },
  })
}










export async function fetchStoreJson(url: string): Promise<{ data?: unknown[] } | null> {
  const response = await fetchStoreRemote(url)

  if (!response.ok) return null
  return (await response.json().catch(() => null)) as { data?: unknown[] } | null
}







export async function fetchFirstStoreData(candidates: string[]): Promise<unknown[] | null> {
  for (const url of candidates) {
    const payload = await fetchStoreJson(url)
    if (Array.isArray(payload?.data)) {
      return payload.data
    }
  }

  return null
}

export function joinStoreApiUrl(root: string, path: string, search?: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  const normalizedRoot = root.replace(/\/$/, "")

  let baseUrl: string
  if (normalizedRoot.startsWith("http://") || normalizedRoot.startsWith("https://")) {
    baseUrl = new URL(normalizedPath.slice(1), `${normalizedRoot}/`).toString()
  } else {
    baseUrl = `${normalizedRoot}${normalizedPath}`
  }

  if (!search) {
    return baseUrl
  }

  const normalizedSearch = search.startsWith("?") ? search : `?${search}`
  return `${baseUrl}${normalizedSearch}`
}
