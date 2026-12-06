import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { Badge } from "./badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card"
import { Alert, AlertDescription, AlertTitle } from "./alert"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./empty"
import { Separator } from "./separator"
import { Skeleton } from "./skeleton"
import { Label } from "./label"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table"

describe("Badge", () => {
  it("renders with default variant and custom className", () => {
    render(<Badge className="custom-class">Nuevo</Badge>)
    const badge = screen.getByText("Nuevo")
    expect(badge).toHaveAttribute("data-slot", "badge")
    expect(badge).toHaveClass("custom-class")
  })

  it("applies variant classes", () => {
    const { rerender } = render(<Badge variant="destructive">Error</Badge>)
    expect(screen.getByText("Error")).toHaveClass(/bg-destructive/)
    rerender(<Badge variant="outline">Borde</Badge>)
    expect(screen.getByText("Borde")).toHaveClass(/text-foreground/)
    rerender(<Badge variant="secondary">Secundario</Badge>)
    expect(screen.getByText("Secundario")).toHaveClass(/bg-secondary/)
  })

  it("renders as child when asChild is set", () => {
    render(
      <Badge asChild>
        <a href="/test">Enlace</a>
      </Badge>,
    )
    expect(screen.getByRole("link", { name: "Enlace" })).toBeInTheDocument()
  })
})

describe("Card", () => {
  it("renders the full card structure", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Título</CardTitle>
          <CardDescription>Descripción</CardDescription>
          <CardAction>Acción</CardAction>
        </CardHeader>
        <CardContent>Contenido</CardContent>
        <CardFooter>Pie</CardFooter>
      </Card>,
    )
    expect(screen.getByText("Título")).toHaveAttribute("data-slot", "card-title")
    expect(screen.getByText("Descripción")).toHaveAttribute("data-slot", "card-description")
    expect(screen.getByText("Acción")).toHaveAttribute("data-slot", "card-action")
    expect(screen.getByText("Contenido")).toHaveAttribute("data-slot", "card-content")
    expect(screen.getByText("Pie")).toHaveAttribute("data-slot", "card-footer")
    expect(screen.getByText("Título").closest("[data-slot=card]")).toBeInTheDocument()
  })
})

describe("Table", () => {
  it("renders header, body, footer and caption", () => {
    render(
      <Table>
        <TableCaption>Lista de ventas</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Ana</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
          </TableRow>
        </TableFooter>
      </Table>,
    )
    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Nombre" })).toBeInTheDocument()
    expect(screen.getByRole("cell", { name: "Ana" })).toBeInTheDocument()
    expect(screen.getByRole("cell", { name: "Total" })).toBeInTheDocument()
    expect(screen.getByText("Lista de ventas")).toHaveAttribute("data-slot", "table-caption")
  })
})

describe("Alert", () => {
  it("renders alert with title and description", () => {
    render(
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Algo salió mal</AlertDescription>
      </Alert>,
    )
    const alert = screen.getByRole("alert")
    expect(alert).toHaveAttribute("data-slot", "alert")
    expect(screen.getByText("Error")).toHaveAttribute("data-slot", "alert-title")
    expect(screen.getByText("Algo salió mal")).toHaveAttribute("data-slot", "alert-description")
  })
})

describe("Empty", () => {
  it("renders the empty state structure", () => {
    const { container } = render(
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" />
          <EmptyTitle>Sin datos</EmptyTitle>
          <EmptyDescription>No hay registros</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>Contenido vacío</EmptyContent>
      </Empty>,
    )
    expect(screen.getByText("Sin datos")).toHaveAttribute("data-slot", "empty-title")
    expect(screen.getByText("No hay registros")).toHaveAttribute("data-slot", "empty-description")
    expect(screen.getByText("Contenido vacío")).toHaveAttribute("data-slot", "empty-content")
    expect(container.querySelector('[data-slot="empty-icon"]')).toHaveAttribute(
      "data-variant",
      "icon",
    )
  })
})

describe("Separator", () => {
  it("renders horizontal by default", () => {
    const { container } = render(<Separator />)
    expect(container.querySelector('[data-slot="separator"]')).toHaveAttribute(
      "data-orientation",
      "horizontal",
    )
  })

  it("renders vertical when orientation is vertical", () => {
    const { container } = render(<Separator orientation="vertical" />)
    expect(container.querySelector('[data-slot="separator"]')).toHaveAttribute(
      "data-orientation",
      "vertical",
    )
  })
})

describe("Skeleton", () => {
  it("renders a skeleton div with custom className", () => {
    const { container } = render(<Skeleton className="h-10 w-20" />)
    const skeleton = container.querySelector('[data-slot="skeleton"]')
    expect(skeleton).toBeInTheDocument()
    expect(skeleton).toHaveClass("h-10", "w-20")
  })
})

describe("Label", () => {
  it("associates with a form control via htmlFor", () => {
    render(
      <>
        <Label htmlFor="name">Nombre</Label>
        <input id="name" />
      </>,
    )
    expect(screen.getByLabelText("Nombre")).toBeInTheDocument()
    expect(screen.getByLabelText("Nombre")).toHaveAttribute("id", "name")
  })
})
