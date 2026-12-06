import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductGalleryDialog } from "./product-gallery-dialog";

describe("ProductGalleryDialog", () => {
  it("permite seleccionar todas las fotos y navegar con el teclado", () => {
    const images = Array.from({ length: 15 }, (_, index) => `/foto-${index}.png`);
    const onIndexChange = vi.fn();
    const props = { open: true, onOpenChange: vi.fn(), title: "Cámara", images, onIndexChange };
    const { rerender } = render(<ProductGalleryDialog {...props} index={0} />);
    const lastThumbnail = screen.getByRole("button", { name: "Ver imagen 15 de Cámara" });
    fireEvent.click(lastThumbnail);
    expect(onIndexChange).toHaveBeenLastCalledWith(14);
    rerender(<ProductGalleryDialog {...props} index={14} />);
    expect(lastThumbnail).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByAltText("Cámara, foto 15")).toHaveAttribute("src", "/foto-14.png");
    fireEvent.keyDown(lastThumbnail, { key: "ArrowRight" });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    fireEvent.click(screen.getByRole("button", { name: "Ver imagen anterior" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(13);
  });
});
