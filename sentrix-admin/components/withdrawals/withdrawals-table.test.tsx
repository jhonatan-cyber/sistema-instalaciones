import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Withdrawal } from "@/lib/types";
import { WithdrawalsTable } from "./withdrawals-table";

const withdrawal = {
  id: "w-1",
  date: "2026-08-05T14:00:00.000Z",
  productId: "p-1",
  product: {
    id: "p-1",
    name: "Cámara HD",
    code: "CAM-001",
    unit: "unid.",
  },
  quantity: 3,
  reason: "Instalación programada",
  userId: "u1",
  deliveredByUserId: "u2",
  deliveredByName: "Carlos Ruiz",
  branch: { id: "b1", name: "Sucursal Centro" },
  userName: "Ana Gómez",
  status: "completed",
  createdAt: new Date(),
} as Withdrawal;

function renderTable(overrides: Partial<Parameters<typeof WithdrawalsTable>[0]> = {}) {
  const callbacks = {
    onView: vi.fn(),
    onEdit: vi.fn(),
    onCancel: vi.fn(),
  };
  const { container } = render(
    <WithdrawalsTable
      withdrawals={[withdrawal]}
      isLoading={false}
      onView={callbacks.onView}
      onEdit={callbacks.onEdit}
      onCancel={callbacks.onCancel}
      {...overrides}
    />
  );
  return { callbacks, container };
}

describe("WithdrawalsTable", () => {
  it("muestra el spinner mientras carga", () => {
    const { container } = render(
      <WithdrawalsTable withdrawals={[]} isLoading onView={vi.fn()} />
    );
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("muestra el mensaje vacío", () => {
    render(<WithdrawalsTable withdrawals={[]} isLoading={false} />);
    expect(
      screen.getByText("No se han registrado retiros.")
    ).toBeInTheDocument();
  });

  it("muestra la fila desktop con todos los datos", () => {
    renderTable();
    // La tabla desktop y la vista móvil conviven en el DOM (ocultas por CSS)
    expect(screen.getAllByText("Sucursal Centro").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Cámara HD").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("CAM-001").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3 unid.").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Completado").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Carlos Ruiz").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Retira: Ana Gómez")).toBeInTheDocument();
    expect(screen.getAllByText("Instalación programada").length).toBeGreaterThanOrEqual(1);
  });

  it("muestra los estados pending y cancelled", () => {
    const { rerender } = render(
      <WithdrawalsTable
        withdrawals={[{ ...withdrawal, status: "pending" }]}
        isLoading={false}
      />
    );
    expect(screen.getAllByText("Pendiente").length).toBeGreaterThanOrEqual(1);

    rerender(
      <WithdrawalsTable
        withdrawals={[{ ...withdrawal, status: "cancelled" }]}
        isLoading={false}
      />
    );
    expect(screen.getAllByText("Anulado").length).toBeGreaterThanOrEqual(1);
  });

  it("usa los fallbacks de producto, sucursal y entregado por", () => {
    render(
      <WithdrawalsTable
        withdrawals={[
          {
            ...withdrawal,
            product: undefined,
            branch: null,
            deliveredByName: null,
            userName: "Ana Gómez",
          },
        ]}
        isLoading={false}
      />
    );
    expect(screen.getAllByText("Producto no disponible").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Sin sucursal").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Sin registro").length).toBeGreaterThanOrEqual(1);
    // Sin deliveredByName ni VENTA WEB -> userName como receptor
    expect(screen.getByText("Retira: Ana Gómez")).toBeInTheDocument();
  });

  it("para VENTA WEB usa userName como entregado por y oculta receptor", () => {
    render(
      <WithdrawalsTable
        withdrawals={[
          {
            ...withdrawal,
            reason: "VENTA WEB",
            deliveredByName: null,
            userName: "Web Store",
          },
        ]}
        isLoading={false}
      />
    );
    expect(screen.getAllByText("Web Store").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Retira:/)).not.toBeInTheDocument();
  });

  it("muestra productName/productCode/productUnit como fallbacks", () => {
    render(
      <WithdrawalsTable
        withdrawals={[
          {
            ...withdrawal,
            product: undefined,
            productName: "Router TP-Link",
            productCode: "RT-200",
            productUnit: "caja",
            productId: "p-x",
          },
        ]}
        isLoading={false}
      />
    );
    expect(screen.getAllByText("Router TP-Link").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("RT-200").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("2 caja")).not.toBeInTheDocument();
    expect(screen.getAllByText("3 caja").length).toBeGreaterThanOrEqual(1);
  });

  it("abre ver/editar/anular desde la fila desktop", async () => {
    const user = userEvent.setup();
    const { callbacks, container } = renderTable();
    // Desktop: los primeros iconos de acción (la tabla viene antes que los cards móviles)
    const viewBtn = container.querySelectorAll("button svg.lucide-eye")[0]!.closest("button")!;
    // Edit es un alias de SquarePen en lucide 0.454 -> clase lucide-square-pen
    const editBtn = container.querySelectorAll("button svg.lucide-square-pen")[0]!.closest("button")!;
    const cancelBtn = container.querySelectorAll("button svg.lucide-ban")[0]!.closest("button")!;
    await user.click(viewBtn);
    expect(callbacks.onView).toHaveBeenCalledWith(withdrawal);
    await user.click(editBtn);
    expect(callbacks.onEdit).toHaveBeenCalledWith(withdrawal);
    await user.click(cancelBtn);
    expect(callbacks.onCancel).toHaveBeenCalledWith(withdrawal);
  });

  it("no muestra editar/anular para retiros anulados", () => {
    const { container } = render(
      <WithdrawalsTable
        withdrawals={[{ ...withdrawal, status: "cancelled" }]}
        isLoading={false}
        onView={vi.fn()}
        onEdit={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(container.querySelector("svg.lucide-square-pen")).toBeNull();
    expect(container.querySelector("svg.lucide-ban")).toBeNull();
    expect(container.querySelector("svg.lucide-eye")).not.toBeNull();
  });

  it("no muestra acciones sin handlers", () => {
    const { container } = render(
      <WithdrawalsTable withdrawals={[withdrawal]} isLoading={false} />
    );
    expect(container.querySelector("svg.lucide-eye")).toBeNull();
    expect(container.querySelector("svg.lucide-square-pen")).toBeNull();
    expect(container.querySelector("svg.lucide-ban")).toBeNull();
  });

  it("muestra la vista móvil con los mismos datos y acciones", async () => {
    const user = userEvent.setup();
    const { callbacks, container } = renderTable();
    // Vista móvil: misma info en cards (producto duplicado + badge de cantidad)
    expect(screen.getAllByText("Cámara HD").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Completado").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Fecha:/)).toBeInTheDocument();
    expect(screen.getByText(/Estado:/)).toBeInTheDocument();
    expect(screen.getByText(/Sucursal:/)).toBeInTheDocument();
    expect(screen.getByText(/Entregado por:/)).toBeInTheDocument();
    expect(screen.getByText(/Razón:/)).toBeInTheDocument();

    // El segundo icono de ojo corresponde a la card móvil
    const mobileViewBtn = container.querySelectorAll("button svg.lucide-eye")[1]!.closest("button")!;
    await user.click(mobileViewBtn);
    expect(callbacks.onView).toHaveBeenCalledWith(withdrawal);
  });
});
