import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { ExpensesPagination } from "./expenses-pagination";

function renderPagination(currentPage: number, totalPages: number) {
  const onPageChange = vi.fn();
  render(
    <ExpensesPagination
      currentPage={currentPage}
      totalPages={totalPages}
      onPageChange={onPageChange}
    />
  );
  return onPageChange;
}

describe("ExpensesPagination", () => {
  it("renders nothing when there is a single page", () => {
    const { container } = render(
      <ExpensesPagination currentPage={1} totalPages={1} onPageChange={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("shows the current page info", () => {
    renderPagination(3, 10);
    expect(screen.getByText("Página 3 de 10")).toBeInTheDocument();
  });

  it("navigates with Anterior and Siguiente", async () => {
    const user = userEvent.setup();
    const onPageChange = renderPagination(3, 10);
    await user.click(screen.getByRole("button", { name: /Anterior/ }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("disables Anterior on first page", () => {
    renderPagination(1, 10);
    expect(screen.getByRole("button", { name: /Anterior/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Siguiente/ })).not.toBeDisabled();
  });

  it("disables Siguiente on last page", () => {
    renderPagination(10, 10);
    expect(screen.getByRole("button", { name: /Siguiente/ })).toBeDisabled();
  });
});
