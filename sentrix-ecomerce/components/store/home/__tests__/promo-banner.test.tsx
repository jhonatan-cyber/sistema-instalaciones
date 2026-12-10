import { afterEach, describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import { PromoBanner } from "@/components/store/home/promo-banner"

vi.mock("@/lib/store-api-root", () => ({
  buildStoreApiUrl: vi.fn(),
  fetchStoreRemote: vi.fn(),
}))

describe("PromoBanner", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("does not render a placeholder when there are no ads", () => {
    vi.stubEnv("NEXT_PUBLIC_PUSHER_KEY", "")
    const { container } = render(<PromoBanner ads={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it("renders ad banners edge-to-edge", () => {
    vi.stubEnv("NEXT_PUBLIC_PUSHER_KEY", "")
    const { container } = render(
      <PromoBanner ads={[{ url: "/banner.webp", alt: "Promoción" }]} />,
    )

    const section = container.querySelector("section")
    const carousel = section?.firstElementChild
    expect(section).toHaveClass("w-full")
    expect(section).not.toHaveClass("container", "px-4")
    expect(carousel).toHaveClass("w-full")
    expect(carousel).not.toHaveClass("rounded-xl", "border")
  })
})