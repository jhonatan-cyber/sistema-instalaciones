process.env.TZ = "America/La_Paz";

import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckInDialog } from "./check-in-dialog";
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

const adminUser = { id: "admin-1", firstName: "Admin", lastName: "Test", status: "active" } as any;
const userA = { id: "u1", firstName: "Ana", lastName: "Gómez", ci: "70012345", status: "active" };
const userB = { id: "u2", firstName: "Luis", lastName: "Pérez", ci: "70067890", status: "active" };
const inactiveUser = { id: "u3", firstName: "Inactivo", lastName: "User", ci: "1", status: "inactive" };

// El selectedDate por defecto es HOY; los checkIn se computan sobre esa fecha
const today = new Date().toISOString().split("T")[0];
const expectedCheckInAt = (localTime: string) =>
  new Date(`${today}T${localTime}:00`).toISOString();

// Asistencia ya registrada para userB en la fecha seleccionada
const existingAttendance = {
  id: "att-b",
  userId: "u2",
  date: "2026-08-05",
  status: "present",
  hoursWorked: 0,
};

function mockFetchSequence(mocked: ReturnType<typeof vi.fn>, users: any[], attendances: any[]) {
  mocked.mockReset();
  mocked.mockResolvedValueOnce(users); // /api/users
  mocked.mockResolvedValueOnce(attendances); // /api/attendances?startDate=...
  return mocked;
}

describe("CheckInDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("no renderiza nada sin usuario administrador", () => {
    const { container } = render(
      <CheckInDialog open onOpenChange={vi.fn()} user={null} onSuccess={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("carga los usuarios activos sin asistencia registrada", async () => {
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA, userB, inactiveUser], [existingAttendance]);
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );

    expect(screen.getByText("Cargando usuarios...")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    // userB tiene asistencia registrada -> excluido; inactiveUser -> excluido
    expect(screen.queryByText("Luis Pérez")).not.toBeInTheDocument();
    expect(screen.queryByText("Inactivo User")).not.toBeInTheDocument();
    expect(screen.getByText("Empleados (1)")).toBeInTheDocument();
    expect(screen.getByText("CI: 70012345")).toBeInTheDocument();

    const usersCall = mocked.mock.calls.find((call) => call[0] === "/api/users");
    expect(usersCall).toBeDefined();
    const attCall = mocked.mock.calls.find((call) =>
      String(call[0]).startsWith("/api/attendances?startDate=")
    );
    expect(attCall![1]?.method).toBeUndefined(); // GET
  });

  it("muestra el mensaje cuando todos ya tienen asistencia", async () => {
    mockFetchSequence(vi.mocked(apiFetchJson), [userA], [
      { ...existingAttendance, userId: "u1" },
    ]);
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() =>
      expect(
        screen.getByText(
          "Todos los usuarios ya tienen asistencia registrada para esta fecha"
        )
      ).toBeInTheDocument()
    );
  });

  it("muestra error al cargar usuarios", async () => {
    vi.mocked(apiFetchJson).mockRejectedValueOnce(new Error("Network"));
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith("Error al cargar usuarios")
    );
  });

  it("registra asistencia para los usuarios seleccionados", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA], []);
    mocked.mockResolvedValue({}); // POST /api/attendances

    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <CheckInDialog open onOpenChange={onOpenChange} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    // Fijar la hora global de registro a 09:00
    fireEvent.change(screen.getByLabelText("Hora de registro"), {
      target: { value: "09:00" },
    });

    // El botón está deshabilitado sin estado seleccionado
    expect(
      screen.getByRole("button", { name: "Registrar Asistencias" })
    ).toBeDisabled();

    // Seleccionar Presente
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Presente/ }));

    expect(
      screen.getByRole("button", { name: "Registrar Asistencias" })
    ).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Registrar Asistencias" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Asistencia registrada para 1 usuario(s)"
    );

    const postCall = mocked.mock.calls.find(
      (call) => call[0] === "/api/attendances" && call[1]?.method === "POST"
    );
    expect(postCall).toBeDefined();
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.userId).toBe("u1");
    expect(body.status).toBe("present");
    expect(body.checkIn).toBe(expectedCheckInAt("09:00")); // 09:00 La Paz
    expect(body.approvedBy).toBe("admin-1");
    expect(body.notes).toBeNull();
  });

  it("muestra los campos de tardanza y observaciones al elegir Atraso", async () => {
    const user = userEvent.setup();
    mockFetchSequence(vi.mocked(apiFetchJson), [userA], []);
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    // Sin estado: sin campos extra
    expect(screen.queryByText("Hora llegada:")).not.toBeInTheDocument();
    expect(screen.queryByText("Observaciones:")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Atraso/ }));

    expect(screen.getByText("Hora llegada:")).toBeInTheDocument();
    expect(screen.getByText("Observaciones:")).toBeInTheDocument();
  });

  it("envía la hora individual y notas para una tardanza", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA], []);
    mocked.mockResolvedValue({});

    const onSuccess = vi.fn();
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Atraso/ }));

    // Cambiar la hora individual de llegada
    await user.clear(screen.getByPlaceholderText("Hora llegada"));
    await user.type(screen.getByPlaceholderText("Hora llegada"), "09:30");
    // Input controlado: fireEvent.change con el valor completo (userEvent
    // capitaliza tras espacio por el autocapitalize de jsdom)
    fireEvent.change(screen.getByPlaceholderText("Agregar observaciones..."), {
      target: { value: "Llegó tarde" },
    });

    await user.click(screen.getByRole("button", { name: "Registrar Asistencias" }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    const postCall = mocked.mock.calls.find(
      (call) => call[0] === "/api/attendances" && call[1]?.method === "POST"
    );
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.status).toBe("late");
    expect(body.checkIn).toBe(expectedCheckInAt("09:30")); // 09:30 La Paz
    expect(body.notes).toBe("Llegó tarde");
  });

  it("registra permiso sin checkIn", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA], []);
    mocked.mockResolvedValue({});

    const onSuccess = vi.fn();
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Permiso/ }));
    await user.click(screen.getByRole("button", { name: "Registrar Asistencias" }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    const postCall = mocked.mock.calls.find(
      (call) => call[0] === "/api/attendances" && call[1]?.method === "POST"
    );
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.status).toBe("permission");
    expect(body.checkIn).toBeNull();
  });

  it("muestra error por usuario cuando falla el registro individual", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA], []);
    mocked.mockRejectedValueOnce(new Error("Ya existe un registro"));

    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Presente/ }));
    await user.click(screen.getByRole("button", { name: "Registrar Asistencias" }));

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Ana Gómez ya tiene asistencia registrada para esta fecha"
      )
    );
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Error al registrar 1 usuario(s)"
    );
  });

  it("muestra el error de aprobador no válido", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA], []);
    mocked.mockRejectedValueOnce(new Error("Approver user not found"));

    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Presente/ }));
    await user.click(screen.getByRole("button", { name: "Registrar Asistencias" }));

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Error: Usuario administrador no válido para Ana Gómez"
      )
    );
  });

  it("recarga los usuarios al cambiar la fecha", async () => {
    const mocked = vi.mocked(apiFetchJson);
    mockFetchSequence(mocked, [userA], []);
    mocked.mockResolvedValueOnce([userA]).mockResolvedValueOnce([]);

    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={vi.fn()} />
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

  it("registra en lote con éxito y error por usuario", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence(vi.mocked(apiFetchJson), [userA, userB], []);
    // POST para userA: ok; POST para userB: falla con "User not found"
    mocked
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error("User not found"));

    const onSuccess = vi.fn();
    render(
      <CheckInDialog open onOpenChange={vi.fn()} user={adminUser} onSuccess={onSuccess} />
    );
    await waitFor(() => expect(screen.getByText("Ana Gómez")).toBeInTheDocument());

    // Seleccionar Presente para ambos usuarios
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: /Presente/ }));
    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(await screen.findByRole("option", { name: /Presente/ }));

    await user.click(screen.getByRole("button", { name: "Registrar Asistencias" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Asistencia registrada para 1 usuario(s)"
    );
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Error: Usuario Luis Pérez no encontrado"
    );
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Error al registrar 1 usuario(s)"
    );
  });
});
