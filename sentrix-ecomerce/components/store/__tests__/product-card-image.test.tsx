import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { ProductCardImage } from "@/components/store/product-card-image"
import { DEFAULT_PRODUCT_IMAGE } from "@/lib/product-images"

const { preloadImages } = vi.hoisted(() => ({
  preloadImages: { current: false, complete: true, dropReactError: false },
}))

vi.mock("next/image", async () => {
  const React = await import("react")
  const MockImage = React.forwardRef<HTMLImageElement, any>((props, ref) => {
    React.useLayoutEffect(() => {
      const image = typeof ref === "function" ? null : ref?.current
      if (!image) return

      const isDefaultImage = props.src.endsWith("/product-default.svg")
      if (!preloadImages.current && !isDefaultImage) return

      Object.defineProperty(image, "complete", {
        configurable: true,
        value: isDefaultImage || preloadImages.complete,
      })
      Object.defineProperty(image, "naturalWidth", {
        configurable: true,
        value: isDefaultImage ? 150 : props.src.includes("missing.webp") ? 0 : 150,
      })
      Object.defineProperty(image, "currentSrc", {
        configurable: true,
        value: new URL(props.src, window.location.href).href,
      })
    }, [props.src, ref])

    return (
      // eslint-disable-next-line @next/next/no-img-element -- native image events exercise the fallback state
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        className={props.className}
        loading={props.loading}
        data-priority={props.priority ? "true" : "false"}
        onError={preloadImages.dropReactError ? undefined : props.onError}
        onLoad={props.onLoad}
        data-testid="product-card-image"
      />
    )
  })
  MockImage.displayName = "MockImage"

  return { default: MockImage }
})

vi.mock("embla-carousel-react", () => ({
  default: () => [vi.fn(), undefined],
}))

describe("ProductCardImage", () => {
  it("uses the Volt accent for image navigation buttons", () => {
    const { container } = render(
      <ProductCardImage images={["first.webp", "second.webp"]} name="Producto" />,
    )

    fireEvent.mouseEnter(container.firstElementChild as HTMLElement)

    for (const label of ["Imagen anterior", "Imagen siguiente"]) {
      const button = screen.getByRole("button", { name: label })
      expect(button).toHaveClass("bg-volt", "text-black")
      expect(button.querySelector("svg")).toHaveClass("text-black")
    }
  })

  it("shows the shared default image when a product has no photos", () => {
    render(<ProductCardImage images={[]} name="Producto" />)

    expect(screen.getByTestId("product-card-image")).toHaveAttribute("src", DEFAULT_PRODUCT_IMAGE)
    expect(screen.getByTestId("product-card-image").parentElement?.style.backgroundImage)
      .toContain(DEFAULT_PRODUCT_IMAGE)
  })

  it("does not render the default background behind a single product photo", () => {
    const { container } = render(
      <ProductCardImage images={["product.webp"]} name="Producto" />,
    )

    expect(container.firstElementChild).not.toHaveStyle({
      backgroundImage: `url("${DEFAULT_PRODUCT_IMAGE}")`,
    })
  })

  it("does not render the default background behind carousel photos", () => {
    const { container } = render(
      <ProductCardImage images={["first.webp", "second.webp"]} name="Producto" />,
    )

    expect(container.firstElementChild).not.toHaveStyle({
      backgroundImage: `url("${DEFAULT_PRODUCT_IMAGE}")`,
    })
  })

  it("eager-loads its image when it is marked as the leading product", () => {
    render(
      <ProductCardImage
        images={["/api/uploads/files/products/available.webp"]}
        name="Producto"
        priority
      />,
    )

    const image = screen.getByTestId("product-card-image")
    expect(image).toHaveAttribute("loading", "eager")
    expect(image).toHaveAttribute("data-priority", "true")
  })

  it("replaces a broken product photo with the shared default image", () => {
    const { container } = render(
      <ProductCardImage images={["/api/uploads/files/products/missing.webp"]} name="Producto" />,
    )

    fireEvent.error(screen.getByTestId("product-card-image"))

    expect(screen.queryByTestId("product-card-image")).not.toBeInTheDocument()
    expect(
      Array.from(container.querySelectorAll("div"))
        .some((element) => element.style.backgroundImage.includes(DEFAULT_PRODUCT_IMAGE)),
    ).toBe(true)
  })

  it("replaces an image that fails after the component mounts", async () => {
    preloadImages.current = true
    preloadImages.complete = false
    preloadImages.dropReactError = true

    try {
      const { container } = render(
        <ProductCardImage images={["/api/uploads/files/products/missing.webp"]} name="Producto" />,
      )

      const image = screen.getByTestId("product-card-image")
      Object.defineProperty(image, "complete", { configurable: true, value: true })
      Object.defineProperty(image, "naturalWidth", { configurable: true, value: 0 })
      fireEvent.error(image)

      await waitFor(() => {
        expect(screen.queryByTestId("product-card-image")).not.toBeInTheDocument()
      })
      expect(
        Array.from(container.querySelectorAll("div"))
          .some((element) => element.style.backgroundImage.includes(DEFAULT_PRODUCT_IMAGE)),
      ).toBe(true)
    } finally {
      preloadImages.current = false
      preloadImages.complete = true
      preloadImages.dropReactError = false
    }
  })

  it("keeps a preloaded photo visible when its load event predates hydration", () => {
    preloadImages.current = true
    vi.useFakeTimers()

    try {
      const { unmount } = render(
        <ProductCardImage images={["/api/uploads/files/products/available.webp"]} name="Producto" />,
      )

      const image = screen.getByTestId("product-card-image")
      act(() => vi.advanceTimersByTime(0))
      expect(image).toHaveAttribute("src", "/api/uploads/files/products/available.webp")
      expect(image).toHaveAttribute("data-image-loaded", "true")
      unmount()
    } finally {
      preloadImages.current = false
      preloadImages.complete = true
      vi.useRealTimers()
    }
  })
})