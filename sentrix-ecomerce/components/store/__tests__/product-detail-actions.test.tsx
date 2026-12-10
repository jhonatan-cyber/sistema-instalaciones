import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { ProductDetailActions } from "@/components/store/product-detail-actions"
import type { Product } from "@/lib/types"

const { addItemMock } = vi.hoisted(() => ({ addItemMock: vi.fn() }))

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}))

vi.mock("@/lib/store/cart-store", () => ({
  useCartStore: (selector: (state: { addItem: typeof addItemMock }) => unknown) => selector({ addItem: addItemMock }),
}))

vi.mock("@/lib/store/recently-viewed", () => ({
  useRecentlyViewedStore: (selector: (state: { addItem: () => void }) => unknown) => selector({ addItem: vi.fn() }),
}))

const observerCallbacks: IntersectionObserverCallback[] = []
let observedTarget: Element | null = null

class MockIntersectionObserver {
  private callback: IntersectionObserverCallback
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    observerCallbacks.push(callback)
  }

  observe(target: Element) {
    observedTarget = target
    this.emit(false, 500)
  }

  emit(isIntersecting: boolean, top: number) {
    if (!observedTarget) return
    this.callback([
      { isIntersecting, boundingClientRect: { top } as DOMRectReadOnly, target: observedTarget } as IntersectionObserverEntry,
    ], this as unknown as IntersectionObserver)
  }

  disconnect() {}
}

const product: Product = {
  id: "cam-1",
  name: "Cámara exterior",
  price: 850,
  stock: 3,
  image_url: null,
  category: "Cámaras",
  description: null,
}

beforeEach(() => {
  addItemMock.mockReset()
  addItemMock.mockReturnValue(true)
  observerCallbacks.length = 0
  observedTarget = null
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver)
})

describe("ProductDetailActions", () => {
  it("muestra la compra fija solo cuando las acciones pasan por encima de la pantalla", async () => {
    render(<ProductDetailActions product={product} />)

    expect(screen.queryByRole("region", { name: "Compra rápida" })).not.toBeInTheDocument()
    act(() => {
      observerCallbacks[0]?.([
        { isIntersecting: false, boundingClientRect: { top: -100 } as DOMRectReadOnly, target: observedTarget! } as IntersectionObserverEntry,
      ], {} as IntersectionObserver)
    })

    const stickyRegion = await screen.findByRole("region", { name: "Compra rápida" })
    expect(stickyRegion).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Agregar Cámara exterior al carrito" }))
    expect(addItemMock).toHaveBeenCalledWith(product)
  })
})