import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { BrandsCarousel } from "@/components/store/home/brands-carousel"

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

vi.mock("next/image", () => ({
  default: (props: any) => (
    <span
      data-testid="next-image"
      data-src={props.src}
      data-class-name={props.className}
      data-sizes={props.sizes}
      role={props.alt ? "img" : undefined}
      aria-label={props.alt || undefined}
    />
  ),
}))

const brands = [
  { id: "b1", name: "Hikvision", logo: "/img/hik.png", active: true },
  { id: "b2", name: "Dahua", logo: "/img/dahua.png", active: true },
  { id: "b3", name: "NoLogo", logo: null, active: true },
]

describe("BrandsCarousel", () => {
  it("returns null when no active brands are available", () => {
    const { container } = render(
      <BrandsCarousel brands={[{ id: "b1", name: "Test", logo: null, active: false }]} />,
    )
    expect(container.innerHTML).toBe("")
  })

  it("returns null when active brands do not have logos", () => {
    const { container } = render(
      <BrandsCarousel brands={[{ id: "b3", name: "NoLogo", logo: null, active: true }]} />,
    )

    expect(container.innerHTML).toBe("")
  })

  it("renders logo-only cards without a section heading or all-brands link", () => {
    render(<BrandsCarousel brands={brands} />)

    expect(screen.queryByRole("heading", { name: "Marcas" })).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /todas las marcas/i })).not.toBeInTheDocument()
    const images = screen.getAllByTestId("next-image")
    expect(images.length).toBe(4)
    expect(images[0]).toHaveAttribute("data-class-name", "object-cover")
    expect(images[0]).toHaveAttribute("data-sizes", "(min-width: 640px) 128px, 112px")
    expect(screen.queryByText("Hikvision")).not.toBeInTheDocument()
    expect(screen.queryByText("NoLogo")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Ver productos de Hikvision" })).toHaveClass("h-14", "w-28")
  })

  it("renders a duplicated, accessible marquee and links brands to their pages", () => {
    render(<BrandsCarousel brands={brands} />)
    const navigation = screen.getByRole("navigation", { name: "Marcas disponibles" })
    expect(navigation).toHaveClass("store-marquee", "overflow-hidden")
    expect(navigation.querySelectorAll("ul")).toHaveLength(2)
    expect(navigation.querySelector('ul[aria-hidden="true"] a')).toHaveAttribute("tabindex", "-1")

    const links = navigation.querySelectorAll('ul:not([aria-hidden="true"]) a')
    expect(Array.from(links, (link) => link.getAttribute("href"))).toEqual([
      "/brands/b1",
      "/brands/b2",
    ])
  })

  it("keeps a single active brand static", () => {
    render(<BrandsCarousel brands={brands.slice(0, 1)} />)

    const navigation = screen.getByRole("navigation", { name: "Marcas disponibles" })
    expect(navigation).toHaveClass("overflow-x-auto")
    expect(navigation).not.toHaveClass("store-marquee")
    expect(navigation.querySelector(".store-marquee__track")).not.toBeInTheDocument()
  })

  it("renders an animated marquee without client-side visibility gating", () => {
    render(<BrandsCarousel brands={brands} />)

    const navigation = screen.getByRole("navigation", { name: "Marcas disponibles" })
    expect(navigation).not.toHaveAttribute("data-marquee-active")
    expect(navigation.querySelector(".store-marquee__track")).toBeInTheDocument()
  })
})
