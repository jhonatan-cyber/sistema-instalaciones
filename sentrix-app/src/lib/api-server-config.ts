export const API_SERVER_STORAGE_KEY = "somme.mobile.api-server-url"

export type ApiServerStorage = {
  isAvailableAsync: () => Promise<boolean>
  getItemAsync: (key: string) => Promise<string | null>
  setItemAsync: (key: string, value: string) => Promise<void>
}

type ApiServerConfigOptions = {
  storage: ApiServerStorage
  isWeb: boolean
  applyApiBaseUrl: (apiUrl: string | null) => void
}

function parseIPv4(hostname: string): number[] | null {
  const octets = hostname.split(".")
  if (octets.length !== 4 || octets.some((octet) => !/^\d{1,3}$/.test(octet))) return null

  const parsed = octets.map(Number)
  return parsed.every((octet) => octet >= 0 && octet <= 255) ? parsed : null
}

function isPrivateIPv4([first, second]: number[]): boolean {
  return first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
}

export function normalizeLocalApiUrl(value: string): string {
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    throw new Error("Ingresa la dirección del servidor, por ejemplo http://192.168.1.20:5000.")
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("La dirección debe usar HTTP o HTTPS.")
  }

  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Ingresa solo el origen del servidor, sin usuario, ruta /api, parámetros ni fragmentos.")
  }

  const address = parseIPv4(url.hostname)
  if (!address || !isPrivateIPv4(address)) {
    throw new Error("Solo se permiten IP privadas de la red local (10.x, 172.16–31.x o 192.168.x).")
  }

  return url.origin
}

export function createApiServerConfig({ storage, isWeb, applyApiBaseUrl }: ApiServerConfigOptions) {
  async function initialize(): Promise<void> {
    let storedUrl: string | null = null

    if (!isWeb) {
      try {
        if (await storage.isAvailableAsync()) {
          const value = await storage.getItemAsync(API_SERVER_STORAGE_KEY)
          if (value) storedUrl = normalizeLocalApiUrl(value)
        }
      } catch {
        storedUrl = null
      }
    }

    applyApiBaseUrl(storedUrl)
  }

  async function save(value: string): Promise<string> {
    const apiUrl = normalizeLocalApiUrl(value)

    if (!isWeb) {
      if (!(await storage.isAvailableAsync())) {
        throw new Error("El almacenamiento seguro no está disponible en este dispositivo.")
      }
      await storage.setItemAsync(API_SERVER_STORAGE_KEY, apiUrl)
    }

    applyApiBaseUrl(apiUrl)
    return apiUrl
  }

  return { initialize, save }
}