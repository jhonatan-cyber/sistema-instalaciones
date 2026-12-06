import { test, expect } from "@playwright/test"

const baseUrl = "http://localhost:8000"

test("critical auth: protected endpoint rejects unauthenticated access", async ({ request }) => {
  const response = await request.get(`${baseUrl}/api/sessions/active`)
  expect(response.status()).toBe(401)
})

test("critical auth: lockout after repeated invalid login attempts", async ({ request }) => {
  const email = `critical-lockout-${Date.now()}@example.com`
  const statuses: number[] = []

  for (let i = 0; i < 5; i += 1) {
    const response = await request.post(`${baseUrl}/api/auth/login`, {
      data: {
        email,
        password: `wrong-pass-${i}`,
      },
      headers: { "content-type": "application/json" },
    })
    statuses.push(response.status())
  }

  const blocked = await request.post(`${baseUrl}/api/auth/login`, {
    data: {
      email,
      password: "wrong-pass-final",
    },
    headers: { "content-type": "application/json" },
  })

  expect(statuses).toEqual([401, 401, 401, 401, 401])
  expect(blocked.status()).toBe(429)
})

