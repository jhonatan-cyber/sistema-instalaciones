import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { Form } from "@/components/ui/form";
import { PurchaseSummarySection } from "@/components/purchases/purchase-summary-section";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";

function PurchaseSummarySectionHarness() {
  const form = useForm<PurchaseInput>({
    defaultValues: {
      date: new Date(),
      supplierId: "supplier-1",
      buyerUserId: "buyer-1",
      branchId: "branch-1",
      items: [],
      subtotal: 125,
      tax: 0,
      total: 125,
      paymentMethod: "efectivo",
      notes: "",
      status: "borrador",
    },
  });
  return (
    <Form {...form}>
      <PurchaseSummarySection form={form} subtotal={125} total={125} />
    </Form>
  );
}

describe("PurchaseSummarySection", () => {
  it("shows purchase totals and updates notes through the form", () => {
    render(<PurchaseSummarySectionHarness />);

    expect(screen.getByText("Resumen")).toBeInTheDocument();
    expect(screen.getByText("Notas")).toBeInTheDocument();
    expect(screen.getAllByText(/125/)).toHaveLength(2);

    const notesField = screen.getByPlaceholderText(
      "Notas adicionales sobre la compra...",
    );
    fireEvent.change(notesField, { target: { value: "Entrega pendiente" } });

    expect(notesField).toHaveValue("Entrega pendiente");
  });
});
