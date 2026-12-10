import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { StoreImage } from "@/components/store/store-image"
import { DEFAULT_PRODUCT_IMAGE } from "@/lib/product-images"

vi.mock("next/image", () => ({
  default: (props: any) => {
    const { onLoad, onError, src, alt, ...rest } = props
    // eslint-disable-next-line @next/next/no-img-element -- keep native image error events in this Next/Image test double
    return <img {...rest} src={src} alt={alt} onLoad={onLoad} onError={onError} data-testid="next-image" />
  },
}))

describe("StoreImage", () => {
  it("shows the default product image when src is null", () => {
    render(<StoreImage src={null} alt="test" />)
    expect(screen.getByTestId("next-image")).toHaveAttribute("src", DEFAULT_PRODUCT_IMAGE)
  })

  it("shows the default product image when src is undefined", () => {
    render(<StoreImage src={undefined} alt="test" />)
    expect(screen.getByTestId("next-image")).toHaveAttribute("src", DEFAULT_PRODUCT_IMAGE)
  })

  it("shows custom fallback text", () => {
    render(<StoreImage src={null} alt="test" fallbackText="No disponible" />)
    fireEvent.error(screen.getByTestId("next-image"))
    expect(screen.getByText("No disponible")).toBeInTheDocument()
  })

  it("renders image when src is provided", () => {
    render(<StoreImage src="/test.jpg" alt="test product" />)
    expect(screen.getByTestId("next-image")).toBeInTheDocument()
    expect(screen.getByTestId("next-image")).toHaveAttribute("src", "/test.jpg")
  })

  it("hides fallback icon when showFallbackIcon is false", () => {
    const { container } = render(
      <StoreImage src={null} alt="test" showFallbackIcon={false} />,
    )
    expect(container.querySelector("svg")).toBeNull()
  })

  it("calls onImageError and switches to the default image when the product image errors", async () => {
    const onError = vi.fn()
    const { container } = render(<StoreImage src="/bad.jpg" alt="test" onImageError={onError} />)
    const img = screen.getByTestId("next-image")
    fireEvent.error(img)
    await waitFor(() => {
      expect(screen.queryByTestId("next-image")).not.toBeInTheDocument()
    })
    expect(container.firstElementChild?.getAttribute("style")).toContain(DEFAULT_PRODUCT_IMAGE)
    expect(onError).toHaveBeenCalled()
  })
})
