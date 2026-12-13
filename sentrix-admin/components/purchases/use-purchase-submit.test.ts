import { act, renderHook } from "@testing-library/react";
import { format } from "date-fns";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePurchaseSubmit } from "@/components/purchases/use-purchase-submit";
import { formatCurrency } from "@/lib/format-utils";
import type { Purchase } from "@/lib/types";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";

const { apiFetchJson, toastError, toastSuccess } = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/lib/api-config", () => ({ apiFetchJson }));
vi.mock("sonner", () => ({
  toast: { error: toastError, success: toastSuccess },
}));

const formData: PurchaseInput = {
  date: new Date(2026, 0, 15, 10, 30),
  supplierId: "supplier-1",
  buyerUserId: "buyer-1",
  branchId: "branch-1",
  items: [{ productId: "product-1", quantity: 2, price: 12, subtotal: 24 }],
  subtotal: 24,
  tax: 0,
  total: 24,
  paymentMethod: "efectivo",
  notes: "",
  status: "borrador",
};

function makePurchase(): Purchase {
  return {
    id: "purchase-1",
    date: new Date(2026, 0, 1),
    supplierId: "supplier-1",
    buyerUserId: "buyer-1",
    branchId: "branch-1",
    items: [],
    subtotal: 24,
    tax: 0,
    total: 24,
    paymentMethod: "efectivo",
    status: "recibida",
    createdAt: new Date(2026, 0, 1),
  };
}

afterEach(() => vi.clearAllMocks());

describe("usePurchaseSubmit", () => {
  it("creates a purchase with the existing request shape", async () => {
    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      usePurchaseSubmit({ onSuccess, onOpenChange }),
    );

    await act(async () => result.current.onSubmit(formData));

    expect(apiFetchJson).toHaveBeenCalledWith("/api/purchases", {
      method: "POST",
      body: JSON.stringify({
        ...formData,
        date: format(formData.date as Date, "yyyy-MM-dd'T'HH:mm:ss"),
        tax: 0,
        notes: null,
      }),
    });
    expect(toastSuccess).toHaveBeenCalledWith(
      "Compra registrada correctamente",
      expect.objectContaining({ description: `Total: ${formatCurrency(24)}` }),
    );
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.isSubmitting).toBe(false);
  });

  it("updates a purchase while preserving its status", async () => {
    const purchase = makePurchase();
    const { result } = renderHook(() =>
      usePurchaseSubmit({
        purchase,
        onSuccess: vi.fn(),
        onOpenChange: vi.fn(),
      }),
    );

    await act(async () => result.current.onSubmit(formData));

    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/purchases/purchase-1",
      expect.objectContaining({ method: "PUT" }),
    );
    const body = JSON.parse(apiFetchJson.mock.calls[0][1].body as string);
    expect(body.status).toBe("recibida");
    expect(toastSuccess).toHaveBeenCalledWith(
      "Compra actualizada correctamente",
      expect.any(Object),
    );
  });

  it("rejects items without a selected product before making a request", async () => {
    const { result } = renderHook(() =>
      usePurchaseSubmit({ onSuccess: vi.fn(), onOpenChange: vi.fn() }),
    );

    await act(async () =>
      result.current.onSubmit({
        ...formData,
        items: [{ ...formData.items[0], productId: "" }],
      }),
    );

    expect(apiFetchJson).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      "Todos los productos deben ser seleccionados de la base de datos",
    );
    expect(result.current.isSubmitting).toBe(false);
  });

  it("reports request failures and resets submitting state", async () => {
    apiFetchJson.mockRejectedValueOnce(new Error("Servicio no disponible"));
    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      usePurchaseSubmit({ onSuccess, onOpenChange }),
    );

    await act(async () => result.current.onSubmit(formData));

    expect(toastError).toHaveBeenCalledWith(
      "Error al guardar compra",
      expect.objectContaining({ description: "Servicio no disponible" }),
    );
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.isSubmitting).toBe(false);
  });
});
