process.env.TZ = "America/La_Paz";

import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckOutDialog } from "./check-out-dialog";
import { apiFetchJson } from "@/lib/api-config";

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

const adminUser = { id: "admin-1", firstName: "Admin", lastName: "Test" } as any;

// El selectedDate por defecto es HOY; las horas se computan sobre esa fecha
const today = new Date().toISOString().split("T")[0];
const checkInMorning = `${today}T13:00:00.000Z`; // 09:00 La Paz
const checkOutEvening = `${today}T22:00:00.000Z`; // 18:00 La Paz

// 09:00 La Paz = 13:00 UTC
const anaCheckIn = {
  id: "att-1",
  userId: "u1",
  user: { id: "u1", firstName: "Ana", lastName: "Gómez", ci: "70012345" },
  date: today,
  checkIn: checkInMorning,
  checkOut: null,
  hoursWorked: 0,
  status: "present",
};

// Ya tiene salida -> debe filtrarse
const luisDone = {
  id: "att-2",
  userId: "u2",
  user: { id: "u2", firstName: "Luis", lastName: "Pérez", ci: "70067890" },
  date: today,
  checkIn: checkInMorning,
  checkOut: checkOutEvening,
  hoursWorked: 8,
  status: "present",
};

// Sin entrada -> debe filtrarse
const noCheckIn = {
  id: "att-3",
  userId: "u3",
  user: { id: "u3", firstName: "Sara", lastName: "Luna", ci: "70011111" },
  date: today,
  checkIn: null,
  checkOut: null,
  hoursWorked: 0,
  status: "absent",
};

function mockFetchSequence(mocked: ReturnType<typeof vi.fn>, attendances: any[]) {
  mocked.mockReset();
  mocked.mockResolvedValueOnce(attendances); // /api/attendances?startDate=...
  return mocked;
}

describe("CheckOutDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("no renderiza nada sin usuario administrador", () => {
    const { container } = render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={null} onSuccess={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("carga solo empleados con entrada y sin salida", async () => {
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [
      anaCheckIn,
      luisDone,
      noCheckIn,
    ]);
    render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );

    expect(screen.getByText("Cargando usuarios...")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    expect(screen.queryByText("Luis Pérez")).not.toBeInTheDocument();
    expect(screen.queryByText("Sara Luna")).not.toBeInTheDocument();
    expect(
      screen.getByText("Empleados con Entrada Registrada (1)")
    ).toBeInTheDocument();
    expect(screen.getByText("CI: 70012345")).toBeInTheDocument();
    expect(screen.getByText(/Entrada: 09:00/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Hora salida")).toHaveValue("18:00");

    const attCall = mocked.mock.calls.find((call) =>
      String(call[0]).startsWith("/api/attendances?startDate=")
    );
    expect(attCall).toBeDefined();
  });

  it("muestra el mensaje vacío sin empleados con entrada", async () => {
    mockFetchSequence(vi.mocked(apiFetchJson), []);
    render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() =>
      expect(
        screen.getByText("No hay usuarios con entrada registrada para esta fecha")
      ).toBeInTheDocument()
    );
    expect(
      screen.getByRole("button", { name: "Registrar Salidas" })
    ).toBeDisabled();
  });

  it("muestra error al cargar los usuarios", async () => {
    vi.mocked(apiFetchJson).mockRejectedValueOnce(new Error("Network"));
    render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Error al cargar usuarios con entrada registrada"
      )
    );
  });

  it("registra las salidas con PATCH y calcula horas trabajadas", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [anaCheckIn]);
    mocked.mockResolvedValue({}); // PATCH /api/attendances/:id

    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <CheckOutDialog open onOpenChange={onOpenChange} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    // Input controlado: fireEvent.change con el valor completo (userEvent
    // capitaliza tras espacio por el autocapitalize de jsdom)
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.change(screen.getByPlaceholderText("Observaciones..."), {
      target: { value: "Jornada completa" },
    });
    await user.click(screen.getByRole("button", { name: "Registrar Salidas" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Salida registrada para 1 usuario(s)"
    );

    const patchCall = mocked.mock.calls.find((call) =>
      call[0]?.startsWith("/api/attendances/att-1")
    );
    expect(patchCall![1]?.method).toBe("PATCH");
    const body = JSON.parse(patchCall![1]!.body as string);
    expect(body.checkOut).toBe(checkOutEvening); // 18:00 La Paz
    expect(body.hoursWorked).toBe(7.5); // 9h - 1.5h almuerzo
    expect(body.notes).toBe("Jornada completa");
    expect(body.approvedBy).toBe("admin-1");
    // No debe incluir checkIn para no modificar la entrada
    expect(body.checkIn).toBeUndefined();
  });

  it("usa la hora individual cuando se cambia por usuario", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [anaCheckIn]);
    mocked.mockResolvedValue({});

    const onSuccess = vi.fn();
    render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    await user.clear(screen.getByPlaceholderText("Hora salida"));
    await user.type(screen.getByPlaceholderText("Hora salida"), "17:30");
    await user.click(screen.getByRole("button", { name: "Registrar Salidas" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    const patchCall = mocked.mock.calls.find((call) =>
      call[0]?.startsWith("/api/attendances/att-1")
    );
    const body = JSON.parse(patchCall![1]!.body as string);
    expect(body.checkOut).toBe(`${today}T21:30:00.000Z`); // 17:30 La Paz
    expect(body.hoursWorked).toBe(7); // 8.5h - 1.5h almuerzo
  });

  it("mezcla éxitos y errores por usuario en el lote", async () => {
    const user = userEvent.setup();
    const lateCheckIn = {
      ...anaCheckIn,
      id: "att-2",
      userId: "u2",
      user: { id: "u2", firstName: "Luis", lastName: "Pérez", ci: "70067890" },
      // 19:00 La Paz -> la salida estándar 18:00 no es posterior
      checkIn: `${today}T23:00:00.000Z`,
    };
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [anaCheckIn, lateCheckIn]);
    mocked.mockResolvedValue({}); // PATCH para el primer usuario

    const onSuccess = vi.fn();
    render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Registrar Salidas" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Salida registrada para 1 usuario(s)"
    );
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Error al registrar salida para Luis Pérez: La hora de salida debe ser posterior a la entrada"
    );
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Error al registrar 1 usuario(s)"
    );
  });

  it("no cierra el diálogo cuando todo el lote falla", async () => {
    const user = userEvent.setup();
    const lateCheckIn = {
      ...anaCheckIn,
      id: "att-2",
      userId: "u2",
      user: { id: "u2", firstName: "Luis", lastName: "Pérez", ci: "70067890" },
      checkIn: `${today}T23:00:00.000Z`,
    };
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [lateCheckIn]);

    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <CheckOutDialog open onOpenChange={onOpenChange} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Luis Pérez")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Registrar Salidas" }));

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Error al registrar salida para Luis Pérez: La hora de salida debe ser posterior a la entrada"
      )
    );
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(
      mocked.mock.calls.filter((call) => call[0]?.startsWith("/api/attendances/"))
    ).toHaveLength(0);
  });

  it("actualiza la fecha y recarga los empleados", async () => {
    const mocked = vi.mocked(apiFetchJson);
    mockFetchSequence(mocked, [anaCheckIn]);
    mocked.mockResolvedValueOnce([]);

    render(
      <CheckOutDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText("Fecha de registro"), {
      target: { value: "2026-08-06" },
    });

    await waitFor(() =>
      expect(
        mocked.mock.calls.filter((call) =>
          String(call[0]).startsWith("/api/attendances?startDate=")
        )
      ).toHaveLength(2)
    );
    const lastAttCall = mocked.mock.calls.filter((call) =>
      String(call[0]).startsWith("/api/attendances?startDate=")
    )[1];
    expect(String(lastAttCall[0])).toContain("startDate=2026-08-06");
  });
});
