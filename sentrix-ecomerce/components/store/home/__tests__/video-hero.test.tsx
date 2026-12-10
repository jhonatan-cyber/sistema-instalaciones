import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { VideoHero } from "@/components/store/home/video-hero"

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

function setMotionPreference(matches: boolean) {
  const addEventListener = vi.fn()
  const removeEventListener = vi.fn()
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({ matches, addEventListener, removeEventListener }),
  )
  return { addEventListener, removeEventListener }
}

describe("VideoHero", () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("shows the local hero images and catalog link below its copy", () => {
    setMotionPreference(false)
    const { container } = render(<VideoHero catalogHref="/catalog?category=cameras" />)
    const hero = screen.getByRole("region", {
      name: "Imágenes destacadas",
    })
    const currentImage = container.querySelector('[data-hero-layer="current"]')
    const nextImage = container.querySelector('[data-hero-layer="next"]')

    expect(hero).toHaveClass("w-full", "h-[320px]", "sm:h-[380px]", "lg:h-[440px]")
    expect(hero).not.toHaveClass("border", "rounded-xl")
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Encuentra equipos para tu instalación",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Cámaras, grabadores, kits de seguridad y accesorios para videovigilancia."),
    ).toBeInTheDocument()
    expect(hero.querySelectorAll(".hero-letter").length).toBeGreaterThan(90)
    expect(container.querySelector("video")).not.toBeInTheDocument()
    expect(currentImage).toHaveAttribute("data-hero-image-index", "0")
    expect(currentImage).toHaveAttribute("alt", "")
    expect(currentImage).toHaveAttribute("src", expect.stringContaining("1.webp"))
    expect(nextImage).toHaveAttribute("data-hero-image-index", "1")
    expect(nextImage).toHaveAttribute("src", expect.stringContaining("1.1.webp"))
    const description = screen.getByText(
      "Cámaras, grabadores, kits de seguridad y accesorios para videovigilancia.",
    )
    const catalogLink = screen.getByRole("link", { name: /Ver catálogo completo/ })
    expect(catalogLink).toHaveAttribute("href", "/catalog?category=cameras")
    expect(hero).toContainElement(catalogLink)
    expect(description.compareDocumentPosition(catalogLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("crossfades to the following image and prepares the next one", () => {
    vi.useFakeTimers()
    setMotionPreference(false)
    const { container } = render(<VideoHero />)

    act(() => vi.advanceTimersByTime(6000))

    expect(container.querySelector('[data-hero-layer="current"]')).toHaveClass("opacity-0")
    expect(container.querySelector('[data-hero-layer="next"]')).toHaveClass("opacity-100")

    act(() => vi.advanceTimersByTime(1000))

    expect(container.querySelector('[data-hero-layer="current"]')).toHaveAttribute(
      "data-hero-image-index",
      "1",
    )
    expect(container.querySelector('[data-hero-layer="next"]')).toHaveAttribute(
      "data-hero-image-index",
      "2",
    )
  })

  it("keeps the slideshow active without playback controls", () => {
    vi.useFakeTimers()
    setMotionPreference(true)
    const { container } = render(<VideoHero />)

    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(7000))
    expect(container.querySelector('[data-hero-layer="current"]')).toHaveAttribute(
      "data-hero-image-index",
      "1",
    )
  })
})