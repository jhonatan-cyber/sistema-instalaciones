import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductImage } from "./product-image";

describe("ProductImage", () => {
  it("muestra la imagen predeterminada sin src", () => {
    render(<ProductImage src={null} alt="Producto" />);
    expect(screen.getByAltText("Producto")).toHaveAttribute("src", "/img/products/product-default.svg");
  });

  it("muestra loading y luego la imagen al cargar", () => {
    render(<ProductImage src="/img/products/cam.jpg" alt="Cámara" />);
    expect(screen.getByText("Cargando...")).toBeInTheDocument();

    const img = screen.getByAltText("Cámara") as HTMLImageElement;
    expect(img.style.display).toBe("none");
    fireEvent.load(img);
    expect(screen.queryByText("Cargando...")).not.toBeInTheDocument();
    expect(img.style.display).toBe("block");
  });

  it("normaliza URLs antiguas de imágenes públicas desde uploads hacia /img", () => {
    render(<ProductImage src="/api/uploads/files/products/cam.jpg" alt="Cámara antigua" />);

    const img = screen.getByAltText("Cámara antigua") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/img/products/cam.jpg");
  });

  it("applies the container class to keep the image within its frame", () => {
    const { container } = render(
      <ProductImage
        src="/img/products/cam.jpg"
        alt="Cámara"
        containerClassName="absolute inset-0"
      />,
    );

    expect(container.firstElementChild).toHaveClass("absolute", "inset-0");
    expect(container.firstElementChild).not.toHaveClass("relative");
  });

  it("sin showLoadingState no muestra overlay", () => {
    render(
      <ProductImage src="/img/products/cam.jpg" alt="Cámara" showLoadingState={false} />
    );
    expect(screen.queryByText("Cargando...")).not.toBeInTheDocument();
    const img = screen.getByAltText("Cámara") as HTMLImageElement;
    expect(img.style.display).toBe("block");
  });

  it("usa la imagen predeterminada cuando falla la imagen del producto", () => {
    render(<ProductImage src="https://example.com/x.jpg" alt="Producto" />);
    const img = screen.getByAltText("Producto") as HTMLImageElement;
    fireEvent.load(img); // terminar el loading inicial
    fireEvent.error(img);
    expect(screen.getByAltText("Producto")).toHaveAttribute("src", "/img/products/product-default.svg");
  });

  it("muestra el fallback visual si también falla la imagen predeterminada", () => {
    render(<ProductImage src="https://example.com/x.jpg" alt="Producto" />);
    const img = screen.getByAltText("Producto") as HTMLImageElement;
    fireEvent.load(img);
    fireEvent.error(img);
    fireEvent.error(screen.getByAltText("Producto"));
    expect(screen.getByText("Sin imagen")).toBeInTheDocument();
  });

  it("reintenta con la ruta /api/uploads cuando falla /img", () => {
    render(<ProductImage src="/img/products/cam.jpg" alt="Cámara" />);
    let img = screen.getByAltText("Cámara") as HTMLImageElement;
    fireEvent.load(img);
    fireEvent.error(img);
    // Se intenta con la ruta de uploads -> vuelve al estado de carga
    img = screen.getByAltText("Cámara") as HTMLImageElement;
    expect(img.src).toContain("/api/uploads/files/products/cam.jpg");
    expect(screen.getByText("Cargando...")).toBeInTheDocument();

    // Fallo definitivo -> fallback
    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe("/img/products/product-default.svg");
    fireEvent.error(img);
    expect(screen.getByText("Sin imagen")).toBeInTheDocument();
  });

  it("reacciona al cambio de src", () => {
    const { rerender } = render(<ProductImage src="/img/a.jpg" alt="P" />);
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
    rerender(<ProductImage src="/img/b.jpg" alt="P" />);
    const img = screen.getByAltText("P") as HTMLImageElement;
    expect(img.src).toContain("/img/b.jpg");
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
  });
});
