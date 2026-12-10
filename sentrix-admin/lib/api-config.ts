




export function getApiBaseUrl(): string {


  return ""
}




export function getApiUrl(path: string): string {
  const baseUrl = getApiBaseUrl()
  const cleanPath = path.startsWith("/") ? path : `/${path}`

  if (baseUrl) {
    return `${baseUrl}${cleanPath}`
  }

  return cleanPath
}





export async function apiFetch(
  path: string,
  options?: RequestInit
): Promise<Response> {
  const url = getApiUrl(path)
  const timeoutMs = 15000
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  const requestSignal = options?.signal
  const onAbort = () => controller.abort()

  if (requestSignal) {
    if (requestSignal.aborted) {
      controller.abort()
    } else {
      requestSignal.addEventListener("abort", onAbort, { once: true })
    }
  }

  try {
    return await fetch(url, {
      ...options,
      credentials: "include",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    })
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Tiempo de espera agotado (${timeoutMs / 1000}s): ${path}`, { cause: error })
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
    if (requestSignal) {
      requestSignal.removeEventListener("abort", onAbort)
    }
  }
}




export async function apiFetchJson<T = unknown>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await apiFetch(path, options)

  if (!response.ok) {
    let error: {
      error?: string
      message?: string
      details?: string
      code?: string
      status?: number
      statusText?: string
    }
    try {
      error = await response.json()
    } catch {
      error = {
        error: `HTTP ${response.status}: ${response.statusText}`,
        status: response.status,
        statusText: response.statusText,
      }
    }

    if (response.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("currentUser")
      window.dispatchEvent(new CustomEvent("session-expired"))
    }

    const primaryMessage =
      error?.error || error?.message || `HTTP ${response.status}: ${response.statusText}`
    const message = error?.details
      ? `${primaryMessage}: ${error.details}`
      : primaryMessage
    const apiError = new Error(message) as Error & { code?: string; status?: number }
    apiError.code = error?.code
    apiError.status = response.status
    throw apiError
  }

  return response.json()
}
