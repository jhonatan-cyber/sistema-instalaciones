// @ts-expect-error Bun provides the test module at runtime; app TypeScript omits Bun ambient types.
import { afterEach, describe, expect, it } from "bun:test"
import {
  deleteMobileNotification,
  getMobileNotifications,
  markAllMobileNotificationsAsRead,
  markMobileNotificationAsRead,
} from "./notifications-api"

const previousBaseUrl = process.env.EXPO_PUBLIC_API_URL
const previousFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = previousFetch
  if (previousBaseUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL
  else process.env.EXPO_PUBLIC_API_URL = previousBaseUrl
})

describe("mobile notifications API", () => {
  it("loads only display-safe notification fields with pagination and filters", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://somme.test/"
    let requestUrl = ""
    let requestHeaders: HeadersInit | undefined
    globalThis.fetch = async (input, init) => {
      requestUrl = String(input)
      requestHeaders = init?.headers
      return new Response(JSON.stringify({
        notifications: [{
          id: "notice-1",
          userId: "user-secret",
          title: "Instalación programada",
          body: "Mañana a las 10:00",
          type: "installation_assigned",
          link: "/installations/installation-1",
          data: { privateValue: "hidden" },
          read: false,
          createdAt: "2026-12-05T12:00:00.000Z",
        }],
        total: 1,
        unreadCount: 1,
      }), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    const result = await getMobileNotifications("session-token", { limit: 20, offset: 40, unreadOnly: true })

    expect(new URL(requestUrl).pathname).toBe("/api/notifications")
    expect(new URL(requestUrl).search).toBe("?limit=20&offset=40&unreadOnly=true")
    expect(new Headers(requestHeaders).get("Authorization")).toBe("Bearer session-token")
    expect(result.total).toBe(1)
    expect(result.unreadCount).toBe(1)
    expect(result.notifications[0]).toEqual({
      id: "notice-1",
      title: "Instalación programada",
      body: "Mañana a las 10:00",
      type: "installation_assigned",
      link: "/installations/installation-1",
      read: false,
      createdAt: "2026-12-05T12:00:00.000Z",
    })
  })

  it("uses user-scoped endpoints to mark and delete notifications", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://somme.test"
    const requests: { path: string; method: string; authorization: string | null }[] = []
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input))
      requests.push({
        path: `${url.pathname}${url.search}`,
        method: init?.method ?? "GET",
        authorization: new Headers(init?.headers).get("Authorization"),
      })
      return new Response(JSON.stringify({ success: true }), { status: 200 })
    }

    await markMobileNotificationAsRead("session-token", "notice / one")
    await markAllMobileNotificationsAsRead("session-token")
    await deleteMobileNotification("session-token", "notice / one")

    expect(requests).toEqual([
      { path: "/api/notifications/notice%20%2F%20one", method: "POST", authorization: "Bearer session-token" },
      { path: "/api/notifications/read-all", method: "POST", authorization: "Bearer session-token" },
      { path: "/api/notifications/notice%20%2F%20one", method: "DELETE", authorization: "Bearer session-token" },
    ])
  })
})