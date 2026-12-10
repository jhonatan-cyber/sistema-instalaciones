process.env.TZ = "America/La_Paz";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuickCheckOutDialog } from "./quick-check-out-dialog";
import { apiFetchJson } from "@/lib/api-config";
import type { Attendance } from "@/lib/types";

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));
import { toast } from "sonner";
const mockedToast = vi.mocked(toast) as unknown as {
  error: ReturnType<typeof vi.fn>;
  success: ReturnType<typeof vi.fn>;
  warning: ReturnType<typeof vi.fn>;
};

const user = { id: "u1", firstName: "Admin", lastName: "Test" } as any;

// 09:00 La Paz = 13:00 UTC
const attendance = {
  id: "att-1",
  userId: "u1",
  user: { id: "u1", firstName: "Ana", lastName: "Gómez" },
  date: "2026-08-05",
  checkIn: "2026-08-05T13:00:00.000Z",
  hoursWorked: 0,
  status: "present",
  createdAt: new Date(),
  updatedAt: new Date(),
} as Attendance;

describe("QuickCheckOutDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("no renderiza nada sin asistencia", () => {
    const { container } = render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={null}
        user={user}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("no renderiza nada sin usuario", () => {
    const { container } = render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={attendance}
        user={null}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("muestra los datos del empleado y la entrada registrada", () => {
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={attendance}
        user={user}
        onSuccess={vi.fn()}
      />
    );
    expect(
      screen.getByRole("button", { name: "Registrar Salida" })
    ).toBeInTheDocument();
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByText(/Entrada registrada: 09:00/)).toBeInTheDocument();
    expect(screen.getByLabelText("Hora de salida")).toHaveValue("18:00");
    expect(screen.getByLabelText("Observaciones (opcional)")).toBeInTheDocument();
  });

  it("muestra 'No registrada' cuando no hay entrada", () => {
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, checkIn: null }}
        user={user}
        onSuccess={vi.fn()}
      />
    );
    expect(screen.getByText(/Entrada registrada: No registrada/)).toBeInTheDocument();
  });

  it("muestra usuario desconocido sin relación user", () => {
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, user: undefined }}
        user={user}
        onSuccess={vi.fn()}
      />
    );
    expect(screen.getByText("Usuario desconocido")).toBeInTheDocument();
  });

  it("registra la salida y calcula las horas trabajadas", async () => {
    const userEventCtx = userEvent.setup();
    const mocked = vi.mocked(apiFetchJson);
    mocked.mockResolvedValue({});

    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={onOpenChange}
        attendance={attendance}
        user={user}
        onSuccess={onSuccess}
      />
    );

    await userEventCtx.type(
      screen.getByLabelText("Observaciones (opcional)"),
      "Salida normal"
    );
    await userEventCtx.click(
      screen.getByRole("button", { name: "Registrar Salida" })
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Salida registrada correctamente. Horas trabajadas: 7.50h"
    );

    const patchCall = mocked.mock.calls.find((call) =>
      call[0]?.startsWith("/api/attendances/")
    );
    expect(patchCall![1]?.method).toBe("PATCH");
    const body = JSON.parse(patchCall![1]!.body as string);
    // 18:00 La Paz = 22:00 UTC; 09:00 -> 18:00 = 9h - 1.5h almuerzo = 7.5h
    expect(body.checkOut).toBe("2026-08-05T22:00:00.000Z");
    expect(body.hoursWorked).toBe(7.5);
    expect(body.notes).toBe("Salida normal");
    expect(body.approvedBy).toBe("u1");
  });

  it("muestra error cuando la salida es anterior a la entrada", async () => {
    const userEventCtx = userEvent.setup();
    const mocked = vi.mocked(apiFetchJson);
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={attendance}
        user={user}
        onSuccess={vi.fn()}
      />
    );

    await userEventCtx.clear(screen.getByLabelText("Hora de salida"));
    await userEventCtx.type(screen.getByLabelText("Hora de salida"), "05:00");
    await userEventCtx.click(
      screen.getByRole("button", { name: "Registrar Salida" })
    );

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "La hora de salida debe ser posterior a la entrada y dentro de un rango razonable"
      )
    );
    expect(
      mocked.mock.calls.filter((call) => call[0]?.startsWith("/api/attendances/"))
    ).toHaveLength(0);
  });

  it("muestra error cuando no hay hora de entrada", async () => {
    const userEventCtx = userEvent.setup();
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={{ ...attendance, checkIn: null }}
        user={user}
        onSuccess={vi.fn()}
      />
    );

    await userEventCtx.click(
      screen.getByRole("button", { name: "Registrar Salida" })
    );

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "No hay hora de entrada registrada"
      )
    );
  });

  it("muestra el error de la API cuando falla el registro", async () => {
    const userEventCtx = userEvent.setup();
    const mocked = vi.mocked(apiFetchJson);
    mocked.mockRejectedValueOnce(new Error("Network error"));
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={attendance}
        user={user}
        onSuccess={vi.fn()}
      />
    );

    await userEventCtx.click(
      screen.getByRole("button", { name: "Registrar Salida" })
    );

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith("Network error")
    );
  });

  it("muestra 'Datos incompletos' sin asistencia o usuario", async () => {
    const userEventCtx = userEvent.setup();
    render(
      <QuickCheckOutDialog
        open
        onOpenChange={vi.fn()}
        attendance={attendance}
        user={{ id: "", firstName: "X", lastName: "Y" } as any}
        onSuccess={vi.fn()}
      />
    );
    await userEventCtx.click(
      screen.getByRole("button", { name: "Registrar Salida" })
    );
    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith("Error: Datos incompletos")
    );
  });
});
