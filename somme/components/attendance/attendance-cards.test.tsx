import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Attendance } from "@/lib/types";
import { AttendanceCards } from "./attendance-cards";

const attendance = {
  id: "att-1",
  userId: "u1",
  user: { id: "u1", firstName: "Ana", lastName: "Gómez" },
  date: "2026-08-05",
  checkIn: "2026-08-05T13:00:00.000Z",
  checkOut: "2026-08-05T22:00:00.000Z",
  hoursWorked: 8,
  status: "present",
  notes: "Nota de prueba",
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
  canQuickCheckOut: true,
};

describe("AttendanceCards", () => {
  it("muestra skeletons mientras carga", () => {
    const { container } = render(
      <AttendanceCards {...baseProps} attendances={[]} isLoading />
    );
    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(3);
  });

  it("muestra el mensaje vacío", () => {
    render(
      <AttendanceCards {...baseProps} attendances={[]} isLoading={false} />
    );
    expect(
      screen.getByText("No se encontraron registros de asistencia")
    ).toBeInTheDocument();
  });

  it("muestra el mensaje vacío personalizado", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[]}
        isLoading={false}
        emptyMessage="Sin registros hoy"
      />
    );
    expect(screen.getByText("Sin registros hoy")).toBeInTheDocument();
  });

  it("muestra la tarjeta con nombre, fecha, estado y horarios", () => {
    render(<AttendanceCards {...baseProps} attendances={[attendance]} />);
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByText("Presente")).toBeInTheDocument();
    expect(screen.getByText("Entrada")).toBeInTheDocument();
    expect(screen.getByText("Salida")).toBeInTheDocument();
    expect(screen.getByText("Horas")).toBeInTheDocument();
    expect(screen.getByText("8.0h")).toBeInTheDocument();
    expect(screen.getByText(/Nota de prueba/)).toBeInTheDocument();
  });

  it("oculta la fila de horarios con showTimeColumns=false", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[attendance]}
        showTimeColumns={false}
      />
    );
    expect(screen.queryByText("Entrada")).not.toBeInTheDocument();
    expect(screen.queryByText("8.0h")).not.toBeInTheDocument();
  });

  it("muestra --:-- sin checkIn/checkOut", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[{ ...attendance, checkIn: null, checkOut: null }]}
      />
    );
    expect(screen.getAllByText("--:--")).toHaveLength(2);
  });

  it("no muestra horas trabajadas cuando son 0", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[{ ...attendance, hoursWorked: 0 }]}
      />
    );
    expect(screen.queryByText("0.0h")).not.toBeInTheDocument();
  });

  it("no muestra la nota si no existe", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[{ ...attendance, notes: null }]}
      />
    );
    expect(screen.queryByText(/Nota:/)).not.toBeInTheDocument();
  });

  it("muestra fallback de usuario desconocido", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[{ ...attendance, user: undefined }]}
      />
    );
    expect(screen.getByText("Usuario desconocido")).toBeInTheDocument();
  });

  it("muestra el status crudo si no está mapeado", () => {
    render(
      <AttendanceCards
        {...baseProps}
        attendances={[{ ...attendance, status: "custom" as any }]}
      />
    );
    expect(screen.getByText("custom")).toBeInTheDocument();
  });

  it("abre detalles con el botón Detalles", async () => {
    const user = userEvent.setup();
    const onView = vi.fn();
    render(
      <AttendanceCards
        {...baseProps}
        onView={onView}
        attendances={[attendance]}
      />
    );
    await user.click(screen.getByRole("button", { name: /Detalles/ }));
    expect(onView).toHaveBeenCalledWith(attendance);
  });

  it("muestra Finalizar solo con checkIn y sin checkOut", async () => {
    const user = userEvent.setup();
    const onQuickCheckOut = vi.fn();
    render(
      <AttendanceCards
        {...baseProps}
        onQuickCheckOut={onQuickCheckOut}
        attendances={[{ ...attendance, checkOut: null }]}
      />
    );
    await user.click(screen.getByRole("button", { name: /Finalizar/ }));
    expect(onQuickCheckOut).toHaveBeenCalledWith({
      ...attendance,
      checkOut: null,
    });
  });

  it("no muestra Finalizar si ya tiene salida", () => {
    render(<AttendanceCards {...baseProps} attendances={[attendance]} />);
    expect(screen.queryByRole("button", { name: /Finalizar/ })).not.toBeInTheDocument();
  });

  it("no muestra acciones sin permisos", () => {
    render(
      <AttendanceCards
        {...baseProps}
        canViewDetails={false}
        canQuickCheckOut={false}
        attendances={[{ ...attendance, checkOut: null }]}
      />
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
