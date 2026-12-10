import { act, cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const currentRoute = vi.hoisted(() => ({ pathname: "/", search: "" }))

vi.mock("next/navigation", () => ({
  usePathname: () => currentRoute.pathname,
  useSearchParams: () => new URLSearchParams(currentRoute.search),
}))

import { PageTransitionOverlay } from "../page-transition-overlay"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  currentRoute.pathname = "/"
  currentRoute.search = ""
})

describe("PageTransitionOverlay", () => {
  it("wipes up after route changes for 600ms, but not on initial load", () => {
    vi.useFakeTimers()
    const { container, rerender } = render(<PageTransitionOverlay />)
    const getPanel = () => container.querySelector(".sentrix-page-transition-panel")

    expect(getPanel()).not.toBeInTheDocument()

    act(() => {
      currentRoute.pathname = "/catalog"
      rerender(<PageTransitionOverlay />)
    })
    expect(getPanel()).toHaveAttribute("aria-hidden", "true")

    act(() => vi.advanceTimersByTime(400))
    act(() => {
      currentRoute.pathname = "/catalog"
      currentRoute.search = "search=camera"
      rerender(<PageTransitionOverlay />)
    })
    act(() => vi.advanceTimersByTime(200))
    expect(getPanel()).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(400))
    expect(getPanel()).not.toBeInTheDocument()
  })
})