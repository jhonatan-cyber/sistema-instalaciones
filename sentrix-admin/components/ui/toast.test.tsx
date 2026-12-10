import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "./toast";
import { Toaster } from "./toaster";

const mockToasts = [
  {
    id: "1",
    title: "Venta creada",
    description: "La venta se registró correctamente",
    variant: "default" as const,
    open: true,
  },
  {
    id: "2",
    title: "Error",
    variant: "destructive" as const,
    open: true,
  },
];

vi.mock("../../hooks/use-toast", () => ({
  useToast: () => ({ toasts: mockToasts }),
}));

function renderToast(children: React.ReactNode) {
  return render(
    <ToastProvider>
      {children}
      <ToastViewport />
    </ToastProvider>
  );
}

describe("Toast", () => {
  it("renderiza título, descripción y close", () => {
    renderToast(
      <Toast>
        <ToastTitle>Título</ToastTitle>
        <ToastDescription>Descripción</ToastDescription>
        <ToastClose aria-label="Cerrar" />
      </Toast>
    );
    expect(screen.getByText("Título")).toBeInTheDocument();
    expect(screen.getByText("Descripción")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
  });

  it("soporta la variante destructiva", () => {
    renderToast(
      <Toast variant="destructive">
        <ToastTitle>Error</ToastTitle>
      </Toast>
    );
    // La raíz del toast (li) lleva la clase destructiva
    expect(screen.getByText("Error").closest("li")!.className).toContain(
      "destructive"
    );
  });

  it("expone la acción del toast", () => {
    renderToast(
      <Toast>
        <ToastAction altText="Deshacer">Deshacer</ToastAction>
      </Toast>
    );
    expect(screen.getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
  });

  it("renderiza el viewport", () => {
    const { container } = renderToast(<Toast />);
    expect(container.querySelector(".max-h-screen")).not.toBeNull();
  });
});

describe("Toaster", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renderiza los toasts activos con título y descripción", () => {
    render(<Toaster />);
    expect(screen.getByText("Venta creada")).toBeInTheDocument();
    expect(
      screen.getByText("La venta se registró correctamente")
    ).toBeInTheDocument();
  });

  it("renderiza toasts sin descripción", () => {
    render(<Toaster />);
    expect(screen.getByText("Error")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2); // close de cada toast
  });
});
