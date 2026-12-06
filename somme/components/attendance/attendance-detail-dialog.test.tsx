import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Attendance } from "@/lib/types";
import { AttendanceDetailDialog } from "./attendance-detail-dialog";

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
  location: "Sucursal Centro",
  approvedBy: "u2",
  approver: { id: "u2", firstName: "Luis", lastName: "Pérez" },
  approvedAt: "2026-08-05T23:00:00.000Z",
  createdAt: new Date(),
  updatedAt: new Date(),
} as Attendance;

describe("AttendanceDetailDialog", () => {
  it("no renderiza nada sin asistencia", () => {
    const { container } = render(
      <AttendanceDetailDialog open onOpenChange={vi.fn()} attendance={null} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("muestra el detalle completo", () => {
    render(
      <AttendanceDetailDialog open onOpenChange={vi.fn()} attendance={attendance} />
    );
    expect(screen.getByText("Detalle de Asistencia")).toBeInTheDocument();
    expect(screen.getByText("Información General")).toBeInTheDocument();
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByText("Horarios")).toBeInTheDocument();
    expect(screen.getByText("Entrada")).toBeInTheDocument();
    expect(screen.getByText("Salida")).toBeInTheDocument();
    expect(screen.getByText("8.00h")).toBeInTheDocument();
    expect(screen.getByText("Estado y Detalles")).toBeInTheDocument();
    expect(screen.getByText("Presente")).toBeInTheDocument();
    expect(screen.getByText("Nota de prueba")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Aprobado por")).toBeInTheDocument();
    expect(screen.getByText("Luis Pérez")).toBeInTheDocument();
  });

  it("muestra 'No registrado' sin checkIn/checkOut", () => {
    render(
      <AttendanceDetailDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, checkIn: null, checkOut: null }}
      />
    );
    expect(screen.getAllByText("No registrado")).toHaveLength(2);
  });

  it("no muestra horas trabajadas cuando son 0", () => {
    render(
      <AttendanceDetailDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, hoursWorked: 0 }}
      />
    );
    expect(screen.queryByText("0.00h")).not.toBeInTheDocument();
  });

  it("muestra fallback de usuario desconocido", () => {
    render(
      <AttendanceDetailDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, user: undefined }}
      />
    );
    expect(screen.getByText("Usuario desconocido")).toBeInTheDocument();
  });

  it("oculta notas, ubicación y aprobador cuando no existen", () => {
    render(
      <AttendanceDetailDialog
        open
        onOpenChange={vi.fn()}
        attendance={{
          ...attendance,
          notes: null,
          location: null,
          approvedBy: null,
        }}
      />
    );
    expect(screen.queryByText("Notas")).not.toBeInTheDocument();
    expect(screen.queryByText("Ubicación")).not.toBeInTheDocument();
    expect(screen.queryByText("Aprobado por")).not.toBeInTheDocument();
  });

  it("muestra N/A cuando el aprobador no tiene usuario", () => {
    render(
      <AttendanceDetailDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, approver: null }}
      />
    );
    expect(screen.getByText("N/A")).toBeInTheDocument();
  });

  it("cierra con el botón Cerrar", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <AttendanceDetailDialog open onOpenChange={onOpenChange} attendance={attendance} />
    );
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
