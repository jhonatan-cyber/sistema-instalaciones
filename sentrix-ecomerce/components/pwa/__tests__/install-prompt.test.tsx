import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { InstallPrompt } from "@/components/pwa/install-prompt"

describe("InstallPrompt", () => {
  beforeEach(() => {
    localStorage.removeItem("pwa-install-dismissed")
  })

  it("waits until the visitor scrolls past the first viewport", async () => {
    render(<InstallPrompt />)

    const promptEvent = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: vi.fn(),
      userChoice: Promise.resolve({ outcome: "dismissed" as const }),
    })

    fireEvent(window, promptEvent)

    expect(promptEvent.defaultPrevented).toBe(true)
    expect(screen.queryByText("Instalar SENTRIX")).not.toBeInTheDocument()

    const originalScrollY = window.scrollY
    Object.defineProperty(window, "scrollY", { configurable: true, value: window.innerHeight })
    fireEvent.scroll(window)

    expect(await screen.findByText("Instalar SENTRIX")).toBeInTheDocument()

    Object.defineProperty(window, "scrollY", { configurable: true, value: originalScrollY })
  })
})