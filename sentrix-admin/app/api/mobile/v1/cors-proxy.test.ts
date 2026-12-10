import { NextRequest } from "next/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { proxy } from "../../../../proxy"

const originalAllowedOrigins = process.env.MOBILE_WEB_ORIGINS
afterEach(() => {
  vi.unstubAllEnvs()
  if (originalAllowedOrigins === undefined) {
    delete process.env.MOBILE_WEB_ORIGINS
  } else {
    process.env.MOBILE_WEB_ORIGINS = originalAllowedOrigins
  }
})

describe("mobile web API CORS proxy", () => {
  it("answers preflight for localhost web development with auth and JSON headers", () => {
    const response = proxy(new NextRequest("http://192.168.1.20:5000/api/mobile/v1/auth/login", {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:8081",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    }))

    expect(response.status).toBe(204)
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:8081")
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("Authorization")
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("Content-Type")
    expect(response.headers.get("Access-Control-Allow-Methods")).toContain("POST")
  })

  it("allows an explicitly configured deployed web origin", () => {
    process.env.MOBILE_WEB_ORIGINS = "https://mobile.somme.app"
    const response = proxy(new NextRequest("https://api.somme.app/api/mobile/v1/auth/session", {
      headers: { Origin: "https://mobile.somme.app" },
    }))

    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://mobile.somme.app")
  })

  it("rejects an unconfigured cross-origin request", () => {
    delete process.env.MOBILE_WEB_ORIGINS
    const response = proxy(new NextRequest("https://api.somme.app/api/mobile/v1/auth/session", {
      headers: { Origin: "https://attacker.example" },
    }))

    expect(response.status).toBe(403)
  })

  it("does not allow localhost origins in production unless configured", () => {
    vi.stubEnv("NODE_ENV", "production")
    delete process.env.MOBILE_WEB_ORIGINS
    const response = proxy(new NextRequest("https://api.somme.app/api/mobile/v1/auth/session", {
      headers: { Origin: "http://localhost:8081" },
    }))

    expect(response.status).toBe(403)
  })
})