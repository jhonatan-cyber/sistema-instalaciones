import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GET } from "@/app/api/uploads/files/[...path]/route"

const originalEnv = { ...process.env }
const originalFetch = global.fetch

beforeEach(() => {
  process.env = { ...originalEnv, NEXT_PUBLIC_API_URL: "https://dashboard.example.com/api" }
  delete process.env.NEXT_PUBLIC_UPLOADS_URL
  global.fetch = vi.fn()
})

afterEach(() => {
  process.env = { ...originalEnv }
  global.fetch = originalFetch
  vi.restoreAllMocks()
})

describe("GET /api/uploads/files/[...path]", () => {
  it("forwards the image request to the configured ERP and preserves image headers", async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response("image-bytes", {
        status: 200,
        headers: {
          "content-type": "image/webp",
          "cache-control": "public, max-age=31536000, immutable",
        },
      }),
    ) as any

    const response = await GET(new Request("http://localhost:5001/api/uploads/files/products/item.webp"), {
      params: Promise.resolve({ path: ["products", "item.webp"] }),
    })

    expect(global.fetch).toHaveBeenCalledWith(
      "https://dashboard.example.com/img/products/item.webp",
      { cache: "no-store" },
    )
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/webp")
    expect(await response.text()).toBe("image-bytes")
  })

  it("uses the local ERP as the development fallback", async () => {
    process.env = { ...process.env, NODE_ENV: "development" }
    delete process.env.NEXT_PUBLIC_API_URL
    global.fetch = vi.fn().mockResolvedValue(new Response("image-bytes")) as any

    await GET(new Request("http://localhost:5001/api/uploads/files/item.webp"), {
      params: Promise.resolve({ path: ["item.webp"] }),
    })

    expect(global.fetch).toHaveBeenCalledWith("http://localhost:5000/api/uploads/files/item.webp", {
      cache: "no-store",
    })
  })

  it("forwards public image buckets to the local ERP img directory in development", async () => {
    process.env = { ...process.env, NODE_ENV: "development" }
    delete process.env.NEXT_PUBLIC_API_URL
    global.fetch = vi.fn().mockResolvedValue(new Response("image-bytes")) as any

    await GET(new Request("http://localhost:5001/api/uploads/files/slides/hero.webp"), {
      params: Promise.resolve({ path: ["slides", "hero.webp"] }),
    })

    expect(global.fetch).toHaveBeenCalledWith("http://localhost:5000/img/slide/hero.webp", {
      cache: "no-store",
    })
  })

  it("retries missing local public images against the hosted image service", async () => {
    process.env = {
      ...process.env,
      NODE_ENV: "development",
      NEXT_PUBLIC_UPLOADS_URL: "http://localhost:5000",
    }
    global.fetch = vi.fn()
      .mockResolvedValueOnce(new Response("not found", { status: 404 }))
      .mockResolvedValueOnce(new Response("image-bytes", { headers: { "content-type": "image/webp" } })) as any

    const response = await GET(new Request("http://localhost:5001/api/uploads/files/products/item.webp"), {
      params: Promise.resolve({ path: ["products", "item.webp"] }),
    })

    expect(global.fetch).toHaveBeenNthCalledWith(1, "http://localhost:5000/img/products/item.webp", {
      cache: "no-store",
    })
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      "https://dashboard.sommetechnology.com/img/products/item.webp",
      { cache: "no-store" },
    )
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/webp")
    expect(await response.text()).toBe("image-bytes")
  })

  it("retries public images against the ERP port when the configured local image service is unavailable", async () => {
    process.env = {
      ...process.env,
      NODE_ENV: "development",
      NEXT_PUBLIC_API_URL: "http://localhost:8000/api",
      NEXT_PUBLIC_UPLOADS_URL: "http://localhost:8000",
    }
    global.fetch = vi.fn()
      .mockRejectedValueOnce(new Error("ECONNREFUSED"))
      .mockResolvedValueOnce(new Response("image-bytes", { headers: { "content-type": "image/webp" } })) as any

    const response = await GET(new Request("http://localhost:5001/api/uploads/files/products/item.webp"), {
      params: Promise.resolve({ path: ["products", "item.webp"] }),
    })

    expect(global.fetch).toHaveBeenNthCalledWith(1, "http://localhost:8000/img/products/item.webp", {
      cache: "no-store",
    })
    expect(global.fetch).toHaveBeenNthCalledWith(2, "http://localhost:5000/img/products/item.webp", {
      cache: "no-store",
    })
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/webp")
    expect(await response.text()).toBe("image-bytes")
  })

  it("keeps private warranty files on the uploads API endpoint", async () => {
    global.fetch = vi.fn().mockResolvedValue(new Response("warranty-file")) as any

    await GET(new Request("http://localhost:5001/api/uploads/files/warranties/contract.pdf"), {
      params: Promise.resolve({ path: ["warranties", "contract.pdf"] }),
    })

    expect(global.fetch).toHaveBeenCalledWith(
      "https://dashboard.example.com/api/uploads/files/warranties/contract.pdf",
      { cache: "no-store" },
    )
  })

  it("does not retry private files against the public ERP image directory", async () => {
    process.env = {
      ...process.env,
      NODE_ENV: "development",
      NEXT_PUBLIC_UPLOADS_URL: "http://localhost:8000",
    }
    global.fetch = vi.fn().mockRejectedValue(new Error("ECONNREFUSED")) as any

    const response = await GET(new Request("http://localhost:5001/api/uploads/files/warranties/contract.pdf"), {
      params: Promise.resolve({ path: ["warranties", "contract.pdf"] }),
    })

    expect(global.fetch).toHaveBeenCalledTimes(1)
    expect(global.fetch).toHaveBeenCalledWith("http://localhost:8000/api/uploads/files/warranties/contract.pdf", {
      cache: "no-store",
    })
    expect(response.status).toBe(502)
  })

  it("rejects unsafe path segments without contacting the ERP", async () => {
    const response = await GET(new Request("http://localhost:5001/api/uploads/files/../secret"), {
      params: Promise.resolve({ path: ["..", "secret"] }),
    })

    expect(response.status).toBe(400)
    expect(global.fetch).not.toHaveBeenCalled()
  })
})