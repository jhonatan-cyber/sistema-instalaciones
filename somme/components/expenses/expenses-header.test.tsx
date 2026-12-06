import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { ExpensesHeader } from "./expenses-header";

describe("ExpensesHeader", () => {
  it("renders title and subtitle", () => {
    render(<ExpensesHeader onCreateNew={vi.fn()} canCreate={true} />);
    expect(screen.getByRole("heading", { name: "Gastos" })).toBeInTheDocument();
    expect(screen.getByText("Gestiona los gastos de la empresa")).toBeInTheDocument();
  });

  it("calls onCreateNew from the Nuevo Gasto button", async () => {
    const user = userEvent.setup();
    const onCreateNew = vi.fn();
    render(<ExpensesHeader onCreateNew={onCreateNew} canCreate={true} />);
    await user.click(screen.getByRole("button", { name: /Nuevo Gasto/ }));
    expect(onCreateNew).toHaveBeenCalled();
  });

  it("hides the create button without permission", () => {
    render(<ExpensesHeader onCreateNew={vi.fn()} canCreate={false} />);
    expect(screen.queryByRole("button", { name: /Nuevo Gasto/ })).not.toBeInTheDocument();
  });
});
