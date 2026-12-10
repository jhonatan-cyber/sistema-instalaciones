import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import { StoreFooter } from "@/components/store/footer"

vi.mock("next/image", () => ({
  default: (props: any) => (
    <span
      data-testid="next-image"
      data-src={props.src}
      role={props.alt ? "img" : undefined}
      aria-label={props.alt || undefined}
    />
  ),
}))

const ORIGINAL_ENV = { ...process.env }

function mockFetchSettings(facebookUrl: string) {
  return vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ data: { facebookUrl } }),
  })
}

describe("StoreFooter", () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV }
  })

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV }
    vi.unstubAllGlobals()
  })

  it("fetches settings via buildStoreApiUrl (proxy fallback /api/store)", async () => {
    const fetchMock = mockFetchSettings("https://fb.com/somme")
    vi.stubGlobal("fetch", fetchMock)

    render(<StoreFooter />)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled()
    })
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/store/settings")
    // El fetch sale por el transporte compartido (fetchStoreRemote): no-store
    // default + headers ngrok/Accept, no un fetch hand-rolleado con cache inline.
    expect(fetchMock.mock.calls[0]![1]).toEqual(
      expect.objectContaining({
        cache: "no-store",
        headers: expect.objectContaining({
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        }),
      }),
    )
  })

  it("respects NEXT_PUBLIC_STORE_API_URL when configured", async () => {
    process.env.NEXT_PUBLIC_STORE_API_URL = "https://remote.store/api/store"
    const fetchMock = mockFetchSettings("https://fb.com/somme")
    vi.stubGlobal("fetch", fetchMock)

    render(<StoreFooter />)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled()
    })
    expect(fetchMock.mock.calls[0]![0]).toBe("https://remote.store/api/store/settings")
    expect(fetchMock.mock.calls[0]![0]).not.toBe("/api/store/settings")
  })

  it("renders social links from the fetched settings", async () => {
    const fetchMock = mockFetchSettings("https://fb.com/somme")
    vi.stubGlobal("fetch", fetchMock)

    render(<StoreFooter />)

    await waitFor(() => {
      expect(screen.getByLabelText("Facebook")).toHaveAttribute("href", "https://fb.com/somme")
    })
  })

  it("places social links alongside contact information on wide screens", () => {
    render(<StoreFooter />)

    const contactPhone = screen.getByText("+591 79960578")
    const socialHeading = screen.getByRole("heading", { name: "Redes sociales" })
    const contactLayout = contactPhone.parentElement?.parentElement

    expect(contactLayout).toHaveClass("grid", "lg:grid-cols-[minmax(0,1fr)_auto]")
    expect(contactLayout?.firstElementChild).toContainElement(contactPhone)
    expect(contactLayout?.lastElementChild).toContainElement(socialHeading)
    expect(screen.getByText(/© 2026 SENTRIX/).parentElement).toHaveClass(
      "pb-[calc(4rem_+_env(safe-area-inset-bottom))]",
      "sm:pb-[calc(4rem_+_env(safe-area-inset-bottom))]",
      "lg:pb-5",
    )
  })
})
