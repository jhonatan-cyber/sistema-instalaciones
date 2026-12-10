import {  afterEach,  vi } from "vitest"
import { cleanup } from "@testing-library/react"
import "@testing-library/jest-dom"


afterEach(() => {
  cleanup()
})


vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
}))


vi.mock("next/image", async () => {
  const React = await import("react")
  return {
    default: ({ src, alt, onLoad, onError, fill, priority, unoptimized, ...rest }: any) => {
      void fill
      void priority
      void unoptimized
      return React.createElement("img", {
        ...rest,
        src: typeof src === "string" ? src : src?.src,
        alt,
        onLoad,
        onError,
      })
    },
  }
})


Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
})



class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver
}

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {}
}

if (typeof Element.prototype.hasPointerCapture !== "function") {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
}
