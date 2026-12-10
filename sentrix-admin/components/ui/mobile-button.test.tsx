import { render, screen } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import userEvent from "@testing-library/user-event"
import { MobileButton } from "./mobile-button"

describe("MobileButton", () => {
  it("renders with default props", () => {
    render(<MobileButton>Click me</MobileButton>)
    const button = screen.getByRole("button", { name: "Click me" })
    expect(button).toBeInTheDocument()
    expect(button).toHaveClass("min-h-[48px]", "min-w-[48px]")
  })

  it("applies mobile size classes correctly", () => {
    render(<MobileButton mobileSize="lg">Large Button</MobileButton>)
    const button = screen.getByRole("button", { name: "Large Button" })
    expect(button).toHaveClass("min-h-[52px]", "min-w-[52px]")
  })

  it("applies touch manipulation class", () => {
    render(<MobileButton>Touch Button</MobileButton>)
    const button = screen.getByRole("button", { name: "Touch Button" })
    expect(button).toHaveClass("touch-manipulation")
  })

  it("handles click events", async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    
    render(<MobileButton onClick={handleClick}>Click me</MobileButton>)
    const button = screen.getByRole("button", { name: "Click me" })
    
    await user.click(button)
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it("combines custom className with default classes", () => {
    render(<MobileButton className="custom-class">Custom Button</MobileButton>)
    const button = screen.getByRole("button", { name: "Custom Button" })
    expect(button).toHaveClass("custom-class", "min-h-[48px]", "min-w-[48px]")
  })
})
