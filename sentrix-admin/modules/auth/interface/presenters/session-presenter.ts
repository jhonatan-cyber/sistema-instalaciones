import { formatRelativeTime, getSimulatedLocation } from "@/modules/auth/domain/services/SessionDomainService"
import type { ActiveSession } from "../../domain/auth"

function parseDeviceInfo(deviceInfo: unknown): Record<string, unknown> {
  if (!deviceInfo) return {}

  if (typeof deviceInfo === "string") {
    try {
      return JSON.parse(deviceInfo) as Record<string, unknown>
    } catch {
      return {}
    }
  }

  if (typeof deviceInfo === "object") {
    return deviceInfo as Record<string, unknown>
  }

  return {}
}

export function presentActiveSession(
  session: ActiveSession,
  currentSessionId?: string | null,
) {
  const deviceInfo = parseDeviceInfo(session.deviceInfo)
  const browser = typeof deviceInfo.browser === "string" ? deviceInfo.browser : null
  const version = typeof deviceInfo.version === "string" ? deviceInfo.version : null

  return {
    id: session.id,
    sessionId: session.sessionId,
    device:
      typeof deviceInfo.device === "string"
        ? deviceInfo.device
        : "Dispositivo desconocido",
    browser: browser
      ? `${browser}${version ? ` ${version}` : ""}`
      : "Navegador desconocido",
    location: getSimulatedLocation(session.ipAddress || "127.0.0.1"),
    lastActive: formatRelativeTime(session.lastSeenAt),
    ipAddress: session.ipAddress || "127.0.0.1",
    current: session.sessionId === currentSessionId,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    deviceInfo,
  }
}
