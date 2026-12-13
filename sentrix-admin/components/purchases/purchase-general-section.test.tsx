import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { Form } from "@/components/ui/form";
import { PurchaseGeneralSection } from "@/components/purchases/purchase-general-section";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";

function PurchaseGeneralSectionHarness() {
  const form = useForm<PurchaseInput>({
    defaultValues: {
      date: new Date(),
      supplierId: "",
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
  const [supplierSearchOpen, setSupplierSearchOpen] = useState(false);
  const supplier = {
    id: "supplier-1",
    name: "Proveedor de prueba",
    phone: "555-0101",
    totalPurchases: 0,
    active: true,
    createdAt: new Date(),
  };

  return (
    <Form {...form}>
      <PurchaseGeneralSection
        form={form}
        suppliers={[supplier]}
        branches={[
          {
            id: "branch-1",
            name: "Sucursal principal",
            type: "warehouse",
            active: true,
            createdAt: new Date(),
          },
        ]}
        watchedBranchId="branch-1"
        supplierPhone={supplier.phone}
        supplierSearchOpen={supplierSearchOpen}
        onSupplierSearchOpenChange={setSupplierSearchOpen}
        onSupplierSelect={(selectedSupplier) => {
          form.setValue("supplierId", selectedSupplier.id);
          setSupplierSearchOpen(false);
        }}
      />
    </Form>
  );
}

describe("PurchaseGeneralSection", () => {
  it("renders the branch and selects a supplier", () => {
    render(<PurchaseGeneralSectionHarness />);

    expect(screen.getByText("Información General")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Sucursal principal")).toBeInTheDocument();
    expect(screen.getByDisplayValue("555-0101")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("combobox", { name: /Proveedor/ }));
    fireEvent.click(
      screen.getByRole("option", { name: /Proveedor de prueba/ }),
    );

    expect(
      screen.getByRole("combobox", { name: /Proveedor/ }),
    ).toHaveTextContent("Proveedor de prueba");
  });
});
