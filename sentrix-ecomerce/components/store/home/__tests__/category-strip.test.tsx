import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { CategoryStrip } from "@/components/store/home/category-strip"
import type { Category } from "@/lib/types"

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

const categories: Category[] = [
  {
    id: "cameras",
    name: "Cámaras",
    icon: null,
    description: null,
    active: true,
    parentId: null,
    children: [],
  },
  {
    id: "ip-cameras",
    name: "Cámaras IP",
    icon: null,
    description: null,
    active: true,
    parentId: "cameras",
  },
  {
    id: "inactive",
    name: "Categoría inactiva",
    icon: null,
    description: null,
    active: false,
    parentId: null,
  },
  {
    id: "recorders",
    name: "Grabadores",
    icon: null,
    description: null,
    active: true,
    parentId: null,
    children: [],
  },
]

describe("CategoryStrip", () => {
  it("shows active root categories as links to the catalog", () => {
    render(<CategoryStrip categories={categories} />)

    const navigation = screen.getByRole("navigation", { name: "Categorías de productos" })

    expect(navigation).toHaveClass("store-marquee", "overflow-hidden")
    expect(screen.getByRole("link", { name: "Cámaras" })).toHaveAttribute(
      "href",
      "/catalog?category=cameras",
    )
    expect(screen.getByRole("link", { name: "Grabadores" })).toHaveAttribute(
      "href",
      "/catalog?category=recorders",
    )
    expect(navigation.querySelectorAll("ul")).toHaveLength(2)
    expect(navigation.querySelector('ul[aria-hidden="true"] a')).toHaveAttribute("tabindex", "-1")
    expect(screen.getAllByRole("link")).toHaveLength(2)
    expect(screen.queryByRole("link", { name: "Cámaras IP" })).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Categoría inactiva" })).not.toBeInTheDocument()
  })

  it("keeps a single root category static and manually scrollable", () => {
    render(<CategoryStrip categories={categories.filter((category) => category.id === "cameras")} />)

    const navigation = screen.getByRole("navigation", { name: "Categorías de productos" })

    expect(navigation).toHaveClass("overflow-x-auto")
    expect(navigation).not.toHaveClass("store-marquee")
    expect(navigation.querySelectorAll("ul")).toHaveLength(1)
  })

  it("renders the marquee without client-side visibility gating", () => {
    render(<CategoryStrip categories={categories} />)

    const navigation = screen.getByRole("navigation", { name: "Categorías de productos" })
    expect(navigation).not.toHaveAttribute("data-marquee-active")
    expect(navigation.querySelector(".store-marquee__track")).toBeInTheDocument()
  })

  it("renders nothing when no active root category is available", () => {
    const { container } = render(<CategoryStrip categories={categories.slice(1, 3)} />)

    expect(container).toBeEmptyDOMElement()
  })
})