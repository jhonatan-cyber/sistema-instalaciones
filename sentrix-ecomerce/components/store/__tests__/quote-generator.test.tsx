import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuoteGenerator } from "@/components/store/quote-generator";
import type { Product } from "@/lib/types";

vi.mock("@/components/store/store-image", () => ({
  StoreImage: ({ alt }: { alt: string }) => <div role="img" aria-label={alt} />,
}));

const product: Product = {
  id: "camera-1",
  name: "Cámara HD",
  description: "Cámara de seguridad",
  price: 100,
  image_url: null,
  stock: 5,
  category: "Cámaras",
  brand: "Sentrix",
};

describe("QuoteGenerator", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("agrega productos y envía el contexto comercial validado", async () => {
    const onQuoteSubmit = vi.fn(async () => undefined);

    render(
      <QuoteGenerator products={[product]} onQuoteSubmit={onQuoteSubmit} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    fireEvent.change(screen.getByLabelText("Nombre completo *"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email *"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Direccion de instalacion *"), {
      target: { value: "Av. Principal 123, La Paz" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Realizar solicitud" }));

    await waitFor(() => expect(onQuoteSubmit).toHaveBeenCalledOnce());
    expect(onQuoteSubmit).toHaveBeenCalledWith({
      customer: {
        name: "Ada Lovelace",
        email: "ada@example.com",
        phone: null,
        address: "Av. Principal 123, La Paz",
        company: null,
      },
      products: [{ product_id: "camera-1", quantity: 1, notes: undefined }],
      project_type: "commercial",
      installation_required: true,
      notes: undefined,
    });
    expect(screen.getByText("Cotizacion preparada")).toBeInTheDocument();
  }, 15_000);

  it("no envía la solicitud si la dirección no cumple la longitud mínima", async () => {
    const onQuoteSubmit = vi.fn(async () => undefined);

    render(
      <QuoteGenerator products={[product]} onQuoteSubmit={onQuoteSubmit} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    fireEvent.change(screen.getByLabelText("Nombre completo *"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email *"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Direccion de instalacion *"), {
      target: { value: "Calle 1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Realizar solicitud" }));

    expect(
      await screen.findByText("La dirección debe tener al menos 10 caracteres"),
    ).toBeInTheDocument();
    expect(onQuoteSubmit).not.toHaveBeenCalled();
  });
});
