import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { TaskCenter } from "./task-center"
import type { DashboardOperationalAlert } from "@/lib/types"

function makeAlert(overrides: Partial<DashboardOperationalAlert> = {}): DashboardOperationalAlert {
  return {
    id: "test-alert",
    severity: "high",
    title: "Alerta de prueba",
    description: "Descripción de prueba",
    href: "/test",
    ...overrides,
  }
}

describe("TaskCenter", () => {
  it("renders empty state when no alerts", () => {
    render(<TaskCenter alerts={[]} />)
    expect(screen.getByText("Todo al día")).toBeInTheDocument()
    expect(screen.getByText("No hay tareas pendientes que requieran atención")).toBeInTheDocument()
  })

  it("renders alerts sorted by severity (high first)", () => {
    const alerts = [
      makeAlert({ id: "info-1", severity: "info", title: "Info alert" }),
      makeAlert({ id: "high-1", severity: "high", title: "High alert" }),
      makeAlert({ id: "med-1", severity: "medium", title: "Medium alert" }),
    ]

    render(<TaskCenter alerts={alerts} />)

    const titles = screen.getAllByText(/alert$/i).map((el) => el.textContent)
    expect(titles).toEqual(["High alert", "Medium alert", "Info alert"])
  })

  it("shows severity badges", () => {
    const alerts = [
      makeAlert({ id: "h1", severity: "high", title: "Alerta alta" }),
      makeAlert({ id: "m1", severity: "medium", title: "Alerta media" }),
      makeAlert({ id: "i1", severity: "info", title: "Alerta info" }),
    ]

    const { container } = render(<TaskCenter alerts={alerts} />)

    // Should render 3 task items as links
    const links = container.querySelectorAll('a[href]')
    expect(links.length).toBe(3)
    // Count summary badges should show
    expect(screen.getByText(/urgente/)).toBeInTheDocument()
    expect(screen.getByText(/pendiente/)).toBeInTheDocument()
  })

  it("renders metric when provided", () => {
    const alerts = [
      makeAlert({ id: "metric-1", severity: "high", title: "Stock bajo", metric: 5 }),
    ]

    render(<TaskCenter alerts={alerts} />)
    expect(screen.getByText("5")).toBeInTheDocument()
  })

  it("renders links to correct hrefs", () => {
    const alerts = [
      makeAlert({ id: "link-1", severity: "high", title: "Cash alert", href: "/cash" }),
    ]

    render(<TaskCenter alerts={alerts} />)

    const link = screen.getByRole("link", { name: /cash alert/i })
    expect(link).toHaveAttribute("href", "/cash")
  })

  it("shows count summary badges for high and medium", () => {
    const alerts = [
      makeAlert({ id: "h1", severity: "high", title: "High 1" }),
      makeAlert({ id: "h2", severity: "high", title: "High 2" }),
      makeAlert({ id: "m1", severity: "medium", title: "Med 1" }),
    ]

    render(<TaskCenter alerts={alerts} />)

    expect(screen.getByText(/urgentes/)).toBeInTheDocument()
    expect(screen.getByText(/pendiente/)).toBeInTheDocument()
  })

  it("renders more than 5 alerts with overflow indicator", () => {
    const alerts = Array.from({ length: 7 }, (_, i) =>
      makeAlert({ id: `alert-${i}`, severity: "info", title: `Alert ${i}` })
    )

    render(<TaskCenter alerts={alerts} />)
    expect(screen.getByText(/y 2 tareas más/)).toBeInTheDocument()
  })
})
