import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Attendance } from "@/lib/types";
import { AttendanceTable } from "./attendance-table";

const attendance = {
  id: "att-1",
  userId: "u1",
  user: { id: "u1", firstName: "Ana", lastName: "Gómez" },
  date: "2026-08-05",
  checkIn: "2026-08-05T13:00:00.000Z",
  checkOut: "2026-08-05T22:00:00.000Z",
  hoursWorked: 8,
  status: "present",
  createdAt: new Date(),
  updatedAt: new Date(),
} as Attendance;

const baseProps = {
  isLoading: false,
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onView: vi.fn(),
  onQuickCheckOut: vi.fn(),
  canEdit: false,
  canDelete: false,
  canViewDetails: true,
  canToggleStatus: false,
  canQuickCheckOut: true,
};

describe("AttendanceTable", () => {
  it("muestra Cargando... mientras carga", () => {
    render(<AttendanceTable {...baseProps} attendances={[]} isLoading />);
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
  });

  it("muestra el mensaje vacío", () => {
    render(
      <AttendanceTable {...baseProps} attendances={[]} isLoading={false} />
    );
    expect(
      screen.getByText("No se encontraron registros de asistencia")
    ).toBeInTheDocument();
  });

  it("muestra una fila con todos los datos", () => {
    render(<AttendanceTable {...baseProps} attendances={[attendance]} />);
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByText("Presente")).toBeInTheDocument();
    expect(screen.getByText("Entrada")).toBeInTheDocument();
    expect(screen.getByText("Salida")).toBeInTheDocument();
    expect(screen.getByText("8.00h")).toBeInTheDocument();
    // Horas y columnas de hora
    expect(screen.getAllByRole("columnheader")).toHaveLength(7);
  });

  it("oculta columnas de hora con showTimeColumns=false", () => {
    render(
      <AttendanceTable
        {...baseProps}
        attendances={[attendance]}
        showTimeColumns={false}
      />
    );
    expect(screen.queryByText("Entrada")).not.toBeInTheDocument();
    expect(screen.queryByText("8.00h")).not.toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
  });

  it("muestra guiones sin checkIn/checkOut y sin horas", () => {
    render(
      <AttendanceTable
        {...baseProps}
        attendances={[
          { ...attendance, checkIn: null, checkOut: null, hoursWorked: 0 },
        ]}
      />
    );
    expect(screen.getAllByText("-")).toHaveLength(3);
  });

  it("muestra fallback de usuario desconocido", () => {
    render(
      <AttendanceTable
        {...baseProps}
        attendances={[{ ...attendance, user: undefined }]}
      />
    );
    expect(screen.getByText("Usuario desconocido")).toBeInTheDocument();
  });

  it("abre detalles con el botón de ojo", async () => {
    const user = userEvent.setup();
    const onView = vi.fn();
    const { container } = render(
      <AttendanceTable {...baseProps} onView={onView} attendances={[attendance]} />
    );
    const eyeButton = container.querySelector("svg.lucide-eye")!.closest("button")!;
    await user.click(eyeButton);
    expect(onView).toHaveBeenCalledWith(attendance);
  });

  it("muestra el botón de salida rápida solo con checkIn y sin checkOut", async () => {
    const user = userEvent.setup();
    const onQuickCheckOut = vi.fn();
    const { container } = render(
      <AttendanceTable
        {...baseProps}
        onQuickCheckOut={onQuickCheckOut}
        attendances={[{ ...attendance, checkOut: null }]}
      />
    );
    const logoutButton = container.querySelector(
      "svg.lucide-log-out"
    )!.closest("button")!;
    await user.click(logoutButton);
    expect(onQuickCheckOut).toHaveBeenCalledWith({
      ...attendance,
      checkOut: null,
    });
  });

  it("no muestra botones de salida rápida si ya tiene salida", () => {
    const { container } = render(
      <AttendanceTable {...baseProps} attendances={[attendance]} />
    );
    // El icono de salida de la columna no es un botón de acción
    expect(container.querySelector("button svg.lucide-log-out")).toBeNull();
    expect(container.querySelector("button svg.lucide-eye")).not.toBeNull();
  });

  it("no muestra acciones sin permisos", () => {
    const { container } = render(
      <AttendanceTable
        {...baseProps}
        isLoading={false}
        canViewDetails={false}
        canQuickCheckOut={false}
        attendances={[{ ...attendance, checkOut: null }]}
      />
    );
    expect(container.querySelector("svg.lucide-eye")).toBeNull();
    expect(container.querySelector("svg.lucide-log-out")).toBeNull();
  });
});
