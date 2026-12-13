import { fireEvent, render, screen, within } from "@testing-library/react";
import { Form } from "@/components/ui/form";
import { PurchaseItemsSection } from "@/components/purchases/purchase-items-section";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

function PurchaseItemsSectionHarness() {
  const form = useForm<PurchaseInput>({
    defaultValues: {
      date: new Date(),
      supplierId: "supplier-1",
      buyerUserId: "buyer-1",
      branchId: "branch-1",
      items: [],
      subtotal: 0,
      tax: 0,
      total: 0,
      paymentMethod: "efectivo",
      notes: "",
      status: "borrador",
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });
  const watchedItems = useWatch({
    control: form.control,
    name: "items",
  });

  return (
    <Form {...form}>
      <PurchaseItemsSection
        form={form}
        fields={fields}
        watchedItems={watchedItems}
        watchedBranchId="branch-1"
        watchedSupplierId="supplier-1"
        availableFichas={[]}
        productsLoading={false}
        productSearchQuery=""
        setProductSearchQuery={vi.fn()}
        productSearchOpen={{}}
        onProductSearchOpenChange={vi.fn()}
        onProductSelect={vi.fn()}
        onQuantityChange={vi.fn()}
        onPriceChange={vi.fn()}
        onAddItem={() =>
          append({
            productId: "",
            quantity: 1,
            price: 0,
            subtotal: 0,
          })
        }
        onRemoveItem={remove}
      />
    </Form>
  );
}

describe("PurchaseItemsSection", () => {
  it("shows the empty state, adds a product row, and removes it", () => {
    render(<PurchaseItemsSectionHarness />);

    expect(screen.getByText("No hay productos agregados")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Agregar Producto/ }));

    const productLabel = screen.getByText("Producto *");
    const productRow = productLabel.closest(".border");
    expect(productRow).not.toBeNull();
    expect(
      screen.queryByText("No hay productos agregados"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      within(productRow as HTMLElement).getByRole("button", {
        name: "Eliminar producto",
      }),
    );

    expect(screen.queryByText("Producto *")).not.toBeInTheDocument();
    expect(screen.getByText("No hay productos agregados")).toBeInTheDocument();
  });
});
