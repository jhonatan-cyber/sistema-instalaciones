import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PaymentMethodsField } from "./PaymentMethodsField";

describe("PaymentMethodsField", () => {
  it("calcula el cambio sin registrar un pago superior al total", () => {
    const onChange = vi.fn();
    render(
      <PaymentMethodsField
        value={[{ method: "efectivo", amount: 80 }]}
        onChange={onChange}
        total={80}
      />,
    );

    fireEvent.change(screen.getByLabelText("Efectivo recibido"), {
      target: { value: "100" },
    });

    expect(screen.getByLabelText(/Cambio:.*20/)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalledWith([
      { method: "efectivo", amount: 100 },
    ]);
  });

  it("muestra el desglose como completo cuando los pagos mixtos cubren el total", () => {
    render(
      <PaymentMethodsField
        value={[
          { method: "efectivo", amount: 30 },
          { method: "qr", amount: 50 },
        ]}
        onChange={vi.fn()}
        total={80}
      />,
    );

    expect(screen.getByText("Completo")).toBeInTheDocument();
    expect(screen.queryByLabelText("Efectivo recibido")).not.toBeInTheDocument();
  });
});
