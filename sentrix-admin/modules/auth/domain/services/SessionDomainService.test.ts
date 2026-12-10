import { describe, expect, it } from "vitest"
import {
  generateSessionId,
  extractDeviceInfo,
  formatRelativeTime,
  isSessionExpired,
  getSimulatedLocation,
} from "./SessionDomainService"

describe("SessionDomainService", () => {
  describe("generateSessionId", () => {
    it("generates unique IDs", () => {
      const id1 = generateSessionId()
      const id2 = generateSessionId()
      expect(id1).not.toBe(id2)
    })

    it("has correct prefix", () => {
      expect(generateSessionId()).toMatch(/^sess_/)
    })
  })

  describe("extractDeviceInfo", () => {
    it("detects Chrome on Windows", () => {
      const info = extractDeviceInfo(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
      )
      expect(info.browser).toBe("Chrome")
      expect(info.version).toBe("120")
      expect(info.os).toBe("Windows")
      expect(info.desktop).toBe(true)
    })

    it("detects Firefox", () => {
      const info = extractDeviceInfo(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/119.0",
      )
      expect(info.browser).toBe("Firefox")
    })

    it("detects Safari on iPhone", () => {
      const info = extractDeviceInfo(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1",
      )
      expect(info.browser).toBe("Safari")
      expect(info.device).toBe("iPhone")
      expect(info.mobile).toBe(true)
    })

    it("detects Android device", () => {
      const info = extractDeviceInfo(
        "Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0",
      )
      expect(info.os).toBe("Android")
      expect(info.mobile).toBe(true)
    })

    it("detects Edge on macOS", () => {
      const info = extractDeviceInfo(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Edge/120.0.0.0",
      )
      expect(info.browser).toBe("Edge")
      expect(info.os).toBe("macOS")
    })

    it("returns defaults for empty UA", () => {
      const info = extractDeviceInfo("")
      expect(info.browser).toBe("Unknown")
      expect(info.os).toBe("Unknown")
    })
  })

  describe("formatRelativeTime", () => {
    it("returns 'Ahora mismo' for < 1 minute", () => {
      const now = new Date()
      expect(formatRelativeTime(now)).toBe("Ahora mismo")
    })

    it("returns minutes format", () => {
      const ago = new Date()
      ago.setMinutes(ago.getMinutes() - 5)
      expect(formatRelativeTime(ago)).toBe("Hace 5 minutos")
    })

    it("returns singular minute", () => {
      const ago = new Date()
      ago.setMinutes(ago.getMinutes() - 1)
      expect(formatRelativeTime(ago)).toBe("Hace 1 minuto")
    })

    it("returns hours format", () => {
      const ago = new Date()
      ago.setHours(ago.getHours() - 3)
      expect(formatRelativeTime(ago)).toBe("Hace 3 horas")
    })

    it("returns days format", () => {
      const ago = new Date()
      ago.setDate(ago.getDate() - 2)
      expect(formatRelativeTime(ago)).toBe("Hace 2 días")
    })

    it("returns date for older than 7 days", () => {
      const oldDate = new Date("2025-01-15")
      const result = formatRelativeTime(oldDate)
      expect(result).not.toContain("Hace")
    })
  })

  describe("isSessionExpired", () => {
    it("returns true for past date", () => {
      const past = new Date()
      past.setHours(past.getHours() - 1)
      expect(isSessionExpired(past)).toBe(true)
    })

    it("returns false for future date", () => {
      const future = new Date()
      future.setHours(future.getHours() + 1)
      expect(isSessionExpired(future)).toBe(false)
    })
  })

  describe("getSimulatedLocation", () => {
    it("returns La Paz for default", () => {
      expect(getSimulatedLocation("")).toBe("La Paz, Bolivia")
    })

    it("returns a Bolivian city", () => {
      const location = getSimulatedLocation("192.168.1.1")
      expect(location).toMatch(/, Bolivia$/)
    })
  })
})
