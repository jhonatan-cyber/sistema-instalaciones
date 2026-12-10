import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { Input } from "./input"
import { Textarea } from "./textarea"

describe("Input", () => {
  it("renders with type and placeholder", () => {
    render(<Input type="text" placeholder="Escribe..." />)
    expect(screen.getByPlaceholderText("Escribe...")).toHaveAttribute("type", "text")
  })

  it("capitalizes words on blur and fires onChange with the capitalized value", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Input onChange={onChange} />)
    const input = screen.getByRole("textbox")
    await user.type(input, "hola mundo")
    await user.tab()
    expect(onChange).toHaveBeenCalled()
    const lastCall = onChange.mock.calls.at(-1)![0]
    expect(lastCall.target.value).toBe("Hola Mundo")
    expect(input).toHaveValue("Hola Mundo")
  })

  it("does not capitalize email inputs", async () => {
    const user = userEvent.setup()
    render(<Input type="email" />)
    const input = screen.getByRole("textbox")
    await user.type(input, "user@test.com")
    await user.tab()
    expect(input).toHaveValue("user@test.com")
  })

  it("respects disableAutoCapitalize", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Input disableAutoCapitalize onChange={onChange} />)
    const input = screen.getByRole("textbox")
    await user.type(input, "hola mundo")
    const callsBeforeBlur = onChange.mock.calls.length
    await user.tab()
    // Al perder el foco no se dispara ningún onChange extra con el valor capitalizado
    expect(onChange.mock.calls.length).toBe(callsBeforeBlur)
    expect(input).toHaveValue("hola mundo")
  })
})

describe("Textarea", () => {
  it("capitalizes only the first letter on blur", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Textarea onChange={onChange} />)
    const textarea = screen.getByRole("textbox")
    await user.type(textarea, "HOLA MUNDO")
    await user.tab()
    expect(onChange).toHaveBeenCalled()
    expect(onChange.mock.calls.at(-1)![0].target.value).toBe("Hola mundo")
    expect(textarea).toHaveValue("Hola mundo")
  })
})
