/**
 * SessionDomainService - Pure domain logic for session operations
 * Migrated from lib/session-utils.ts
 * NO framework imports - pure business logic
 */

// ========== CONFIGURACIÓN ==========

const CONFIG = {
  SESSION_ID_PREFIX: "sess_",
  SESSION_ID_LENGTH: 9,
  BOLIVIAN_CITIES: [
    "La Paz, Bolivia",
    "Santa Cruz de la Sierra, Bolivia",
    "Cochabamba, Bolivia",
    "Sucre, Bolivia",
    "Potosí, Bolivia",
    "Oruro, Bolivia",
    "Tarija, Bolivia",
    "Beni, Bolivia",
    "Pando, Bolivia",
  ],
} as const

// ========== INTERFACES ==========

export interface DeviceInfo {
  browser: string
  version: string
  os: string
  device: string
  mobile: boolean
  desktop: boolean
}

// ========== PRIVATE HELPERS ==========

function createDefaultDeviceInfo(): DeviceInfo {
  return {
    browser: "Unknown",
    version: "",
    os: "Unknown",
    device: "Unknown",
    mobile: false,
    desktop: false,
  }
}

function detectBrowser(ua: string): { browser: string; version: string } {
  if (!ua) return { browser: "Unknown", version: "" }

  if (ua.includes("Chrome") && !ua.includes("Edge")) {
    const match = ua.match(/Chrome\/(\d+)/)
    return { browser: "Chrome", version: match?.[1] ?? "" }
  }
  if (ua.includes("Firefox")) {
    const match = ua.match(/Firefox\/(\d+)/)
    return { browser: "Firefox", version: match?.[1] ?? "" }
  }
  if (ua.includes("Safari") && !ua.includes("Chrome")) {
    const match = ua.match(/Version\/(\d+)/)
    return { browser: "Safari", version: match?.[1] ?? "" }
  }
  if (ua.includes("Edge")) {
    const match = ua.match(/Edge\/(\d+)/)
    return { browser: "Edge", version: match?.[1] ?? "" }
  }

  return { browser: "Unknown", version: "" }
}

function detectOSAndDevice(ua: string): {
  os: string
  device: string
  mobile: boolean
  desktop: boolean
} {
  if (!ua) {
    return { os: "Unknown", device: "Unknown", mobile: false, desktop: false }
  }

  if (ua.includes("Windows")) {
    return { os: "Windows", device: "Windows PC", mobile: false, desktop: true }
  }
  if (ua.includes("Mac")) {
    return { os: "macOS", device: "Mac", mobile: false, desktop: true }
  }
  if (ua.includes("Linux") && !ua.includes("Android")) {
    return { os: "Linux", device: "Linux Desktop", mobile: false, desktop: true }
  }

  if (ua.includes("iPhone")) {
    return { os: "iOS", device: "iPhone", mobile: true, desktop: false }
  }
  if (ua.includes("iPad")) {
    return { os: "iOS", device: "iPad", mobile: true, desktop: false }
  }
  if (ua.includes("Android")) {
    return { os: "Android", device: "Android Device", mobile: true, desktop: false }
  }

  return { os: "Unknown", device: "Unknown", mobile: false, desktop: false }
}

function validateIP(ip: string): boolean {
  if (!ip) return false
  const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/
  if (!ipPattern.test(ip)) return false
  const octets = ip.split(".").map(Number)
  return octets.every((octet) => octet >= 0 && octet <= 255)
}

// ========== SESSION ID GENERATION ==========

export function generateSessionId(): string {
  const webCrypto = globalThis.crypto

  if (webCrypto?.randomUUID) {
    const compactUuid = webCrypto.randomUUID().replace(/-/g, "")
    return `${CONFIG.SESSION_ID_PREFIX}${compactUuid}`
  }

  if (webCrypto?.getRandomValues) {
    const randomBytes = new Uint8Array(16)
    webCrypto.getRandomValues(randomBytes)
    const hex = Array.from(randomBytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("")
    return `${CONFIG.SESSION_ID_PREFIX}${hex}`
  }

  throw new Error("No secure crypto API available for session ID generation")
}

// ========== DEVICE INFO ==========

export function extractDeviceInfo(userAgent?: string): DeviceInfo {
  const ua = userAgent || ""
  if (!ua) return createDefaultDeviceInfo()

  const { browser, version } = detectBrowser(ua)
  const { os, device, mobile, desktop } = detectOSAndDevice(ua)

  return { browser, version, os, device, mobile, desktop }
}

// ========== TIME FORMATTING ==========

export function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffInMs = now.getTime() - date.getTime()
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
  const diffInHours = Math.floor(diffInMinutes / 60)
  const diffInDays = Math.floor(diffInHours / 24)

  if (diffInMinutes < 1) return "Ahora mismo"
  if (diffInMinutes < 60) return `Hace ${diffInMinutes} minuto${diffInMinutes > 1 ? "s" : ""}`
  if (diffInHours < 24) return `Hace ${diffInHours} hora${diffInHours > 1 ? "s" : ""}`
  if (diffInDays < 7) return `Hace ${diffInDays} día${diffInDays > 1 ? "s" : ""}`

  return date.toLocaleDateString("es-BO", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  })
}

// ========== SESSION EXPIRATION ==========

export function isSessionExpired(expiresAt: Date): boolean {
  return new Date() > expiresAt
}

// ========== LOCATION ==========

export function getSimulatedLocation(ip: string): string {
  if (!ip || !validateIP(ip)) return CONFIG.BOLIVIAN_CITIES[0]

  const lastOctet = parseInt(ip.split(".").pop() || "0", 10)
  if (isNaN(lastOctet)) return CONFIG.BOLIVIAN_CITIES[0]

  const index = lastOctet % CONFIG.BOLIVIAN_CITIES.length
  return CONFIG.BOLIVIAN_CITIES[index]
}
