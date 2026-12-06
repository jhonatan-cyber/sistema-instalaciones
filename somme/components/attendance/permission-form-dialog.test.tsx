import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionFormDialog } from "./permission-form-dialog";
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

const attendance = {
  id: "att-1",
  userId: "u1",
  date: "2026-08-05",
  status: "sick_leave",
  notes: "Licencia médica",
  hoursWorked: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
} as Attendance;

async function submitForm() {
  const { fireEvent } = await import("@testing-library/react");
  fireEvent.submit(document.getElementById("permission-form")!);
}

describe("PermissionFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("muestra el modo solicitud con el usuario actual", async () => {
    render(<PermissionFormDialog open onOpenChange={vi.fn()} user={user} onSuccess={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("Solicitar Permiso")).toBeInTheDocument());
    expect(screen.getByText("Admin Test")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar" })).toBeInTheDocument();
    // Aparece en el trigger y en el option nativo oculto de Radix
    expect(screen.getAllByText("Permiso").length).toBeGreaterThanOrEqual(1);
  });

  it("muestra el modo edición con los datos de la asistencia", async () => {
    render(
      <PermissionFormDialog
        open
        onOpenChange={vi.fn()}
        user={user}
        attendance={attendance}
        onSuccess={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText("Editar Permiso")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Actualizar" })).toBeInTheDocument();
    expect(screen.getAllByText("Licencia Médica").length).toBeGreaterThanOrEqual(1);
    await waitFor(() =>
      expect(screen.getByPlaceholderText("Describe el motivo del permiso...")).toHaveValue(
        "Licencia médica"
      )
    );
  });

  it("muestra el texto genérico sin usuario", () => {
    render(<PermissionFormDialog open onOpenChange={vi.fn()} user={null} onSuccess={vi.fn()} />);
    expect(
      screen.getByText("Registrar permiso o licencia médica")
    ).toBeInTheDocument();
  });

  it("bloquea el envío cuando falta el usuario", async () => {
    const mocked = vi.mocked(apiFetchJson);
    render(
      <PermissionFormDialog
        open
        onOpenChange={vi.fn()}
        user={{ id: "", firstName: "X", lastName: "Y" } as any}
        onSuccess={vi.fn()}
      />
    );
    await screen.findByText("Solicitar Permiso");
    await submitForm();
    await new Promise((r) => setTimeout(r, 50));
    // userId no es un campo renderizado: la validación bloquea pero sin mensaje visible
    expect(
      mocked.mock.calls.filter((call) => call[0] === "/api/attendances")
    ).toHaveLength(0);
  });

  it("registra un permiso nuevo con POST", async () => {
    const userEventCtx = userEvent.setup();
    const mocked = vi.mocked(apiFetchJson);
    mocked.mockResolvedValue({});

    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <PermissionFormDialog
        open
        onOpenChange={onOpenChange}
        user={user}
        onSuccess={onSuccess}
      />
    );
    await screen.findByText("Solicitar Permiso");

    await userEventCtx.type(
      screen.getByPlaceholderText("Describe el motivo del permiso..."),
      "Cita médica"
    );
    await submitForm();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Permiso registrado correctamente"
    );

    const postCall = mocked.mock.calls.find(
      (call) => call[0] === "/api/attendances"
    );
    expect(postCall![1]?.method).toBe("POST");
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.userId).toBe("u1");
    expect(body.status).toBe("permission");
    expect(body.notes).toBe("Cita médica");
    expect(body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("actualiza un permiso existente con PATCH", async () => {
    const userEventCtx = userEvent.setup();
    const mocked = vi.mocked(apiFetchJson);
    mocked.mockResolvedValue({});

    const onSuccess = vi.fn();
    render(
      <PermissionFormDialog
        open
        onOpenChange={vi.fn()}
        user={user}
        attendance={attendance}
        onSuccess={onSuccess}
      />
    );
    await screen.findByText("Editar Permiso");

    await userEventCtx.type(
      screen.getByPlaceholderText("Describe el motivo del permiso..."),
      " actualizado"
    );
    await submitForm();

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Permiso actualizado correctamente"
    );

    const patchCall = mocked.mock.calls.find((call) =>
      call[0]?.startsWith("/api/attendances/")
    );
    expect(patchCall![1]?.method).toBe("PATCH");
    const body = JSON.parse(patchCall![1]!.body as string);
    expect(body.status).toBe("sick_leave");
    expect(body.userId).toBe("u1");
    expect(body.date).toBe("2026-08-05");
  });

  it("muestra el error de la API al guardar", async () => {
    const mocked = vi.mocked(apiFetchJson);
    mocked.mockRejectedValueOnce(new Error("Network error"));

    render(
      <PermissionFormDialog open onOpenChange={vi.fn()} user={user} onSuccess={vi.fn()} />
    );
    await screen.findByText("Solicitar Permiso");
    await submitForm();

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith("Error al guardar el permiso")
    );
  });

  it("muestra el error específico del servidor si existe", async () => {
    const mocked = vi.mocked(apiFetchJson);
    mocked.mockRejectedValueOnce({ error: "Ya existe un permiso para esta fecha" });

    render(
      <PermissionFormDialog open onOpenChange={vi.fn()} user={user} onSuccess={vi.fn()} />
    );
    await screen.findByText("Solicitar Permiso");
    await submitForm();

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Ya existe un permiso para esta fecha"
      )
    );
  });
});
