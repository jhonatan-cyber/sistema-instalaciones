import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BrandFormDialog } from "./brand-form-dialog";

const mocks = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError, success: mocks.toastSuccess },
}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <div role="img" aria-label={alt} />,
}));
vi.mock("@/components/ui/modal-layout", () => ({
  ModalLayout: ({
    open,
    title,
    formId,
    submitLabel,
    onCancel,
    children,
  }: {
    open: boolean;
    title: string;
    formId: string;
    submitLabel: string;
    onCancel: () => void;
    children: React.ReactNode;
  }) =>
    open ? (
      <section role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button type="submit" form={formId}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
        {children}
      </section>
    ) : null,
}));

describe("BrandFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockImplementation((path: string) => {
      if (path === "/api/brands/assets") return Promise.resolve({ data: [] });
      return Promise.resolve({ id: "brand-1", name: "Sentrix", logo: null });
    });
  });

  it("validates the name before sending a create request", async () => {
    render(<BrandFormDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);

    expect(
      await screen.findByRole("heading", { name: "Nueva Marca" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));

    expect(
      await screen.findByText("El nombre debe tener al menos 2 caracteres"),
    ).toBeInTheDocument();
    expect(mocks.apiFetchJson).toHaveBeenCalledTimes(1);
  });

  it("creates a brand with the validated form payload", async () => {
    const onSuccess = vi.fn();
    render(
      <BrandFormDialog open onOpenChange={vi.fn()} onSuccess={onSuccess} />,
    );

    await screen.findByRole("heading", { name: "Nueva Marca" });
    fireEvent.change(screen.getByPlaceholderText("Nombre de la marca"), {
      target: { value: "Sentrix" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));

    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/brands", {
        method: "POST",
        body: JSON.stringify({ name: "Sentrix", logo: null }),
      }),
    );
    expect(onSuccess).toHaveBeenCalledWith({
      id: "brand-1",
      name: "Sentrix",
      logo: null,
    });
    expect(mocks.toastSuccess).toHaveBeenCalled();
  });
});
