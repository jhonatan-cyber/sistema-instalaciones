export class MobileApiError extends Error {
  readonly status: number
  readonly code: "network" | "configuration" | "http"

  constructor(message: string, status: number, code: "network" | "configuration" | "http" = "http") {
    super(message)
    this.name = "MobileApiError"
    this.status = status
    this.code = code
  }
}

let apiServerOverride: string | null = null

export function applyApiServerOverride(apiUrl: string | null): void {
  apiServerOverride = apiUrl?.trim().replace(/\/+$/, "") || null
}

export function getApiBaseUrl(): string | null {
  const configuredUrl = apiServerOverride ?? process.env.EXPO_PUBLIC_API_URL?.trim()
  return configuredUrl ? configuredUrl.replace(/\/+$/, "") : null
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) {
    throw new MobileApiError(
      "Configura el servidor local de SENTRIX desde la pantalla de inicio de sesión.",
      0,
      "configuration",
    )
  }

  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...((init.headers || {}) as Record<string, string>),
      },
    })
  } catch {
    throw new MobileApiError("No se pudo conectar con SENTRIX. Comprueba tu conexión.", 0, "network")
  }

  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok) {
    const message = (body as { error?: unknown } | null)?.error
    throw new MobileApiError(
      typeof message === "string" ? message : "No se pudo completar la solicitud.",
      response.status,
    )
  }

  return body as T
}