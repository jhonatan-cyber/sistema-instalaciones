import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { SalesPagination } from "./sales-pagination";

function renderPagination(currentPage: number, totalPages: number) {
  const setCurrentPage = vi.fn();
  render(
    <SalesPagination
      currentPage={currentPage}
      totalPages={totalPages}
      setCurrentPage={setCurrentPage}
    />
  );
  return setCurrentPage;
}

describe("SalesPagination", () => {
  it("renders nothing when there is a single page", () => {
    const { container } = render(
      <SalesPagination currentPage={1} totalPages={1} setCurrentPage={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders all page numbers when totalPages <= 5", async () => {
    const user = userEvent.setup();
    const setCurrentPage = renderPagination(2, 5);
    expect(screen.getByRole("button", { name: "Anterior" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeInTheDocument();
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByRole("button", { name: String(i) })).toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: "4" }));
    expect(setCurrentPage).toHaveBeenCalledWith(4);
  });

  it("disables Anterior on first page", () => {
    renderPagination(1, 5);
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Siguiente" })).not.toBeDisabled();
  });

  it("disables Siguiente on last page", () => {
    renderPagination(5, 5);
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  });

  it("navigates with Anterior and Siguiente within bounds", async () => {
    const user = userEvent.setup();
    const setCurrentPage = renderPagination(3, 10);
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(setCurrentPage).toHaveBeenCalledWith(2);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(setCurrentPage).toHaveBeenCalledWith(4);
  });

  it("clamps navigation at first and last page", async () => {
    const user = userEvent.setup();
    const setCurrentPage = renderPagination(1, 10);
    // En la primera página Anterior está deshabilitado: no dispara nada
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(setCurrentPage).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(setCurrentPage).toHaveBeenCalledWith(2);
  });

  it("shows the first window of pages near the start", () => {
    renderPagination(3, 10);
    // 1..5 visible, 6+ no
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByRole("button", { name: String(i) })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "6" })).not.toBeInTheDocument();
  });

  it("shows the last window of pages near the end", () => {
    renderPagination(8, 10);
    // 6..10 visible
    for (let i = 6; i <= 10; i++) {
      expect(screen.getByRole("button", { name: String(i) })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "5" })).not.toBeInTheDocument();
  });

  it("shows a centered window in the middle", () => {
    renderPagination(5, 10);
    // 3..7 visible
    for (let i = 3; i <= 7; i++) {
      expect(screen.getByRole("button", { name: String(i) })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "2" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "8" })).not.toBeInTheDocument();
  });
});
