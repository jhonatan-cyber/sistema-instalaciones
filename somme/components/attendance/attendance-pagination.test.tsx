import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AttendancePagination } from "./attendance-pagination";

describe("AttendancePagination", () => {
  it("no renderiza nada con una sola página", () => {
    const { container } = render(
      <AttendancePagination totalPages={1} currentPage={1} onPageChange={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("muestra la información de página actual", () => {
    render(
      <AttendancePagination totalPages={5} currentPage={3} onPageChange={vi.fn()} />
    );
    expect(screen.getByText("Página 3 de 5")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Anterior/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Siguiente/ })
    ).toBeInTheDocument();
  });

  it("deshabilita Anterior en la primera página", () => {
    render(
      <AttendancePagination totalPages={5} currentPage={1} onPageChange={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /Anterior/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Siguiente/ })).toBeEnabled();
  });

  it("deshabilita Siguiente en la última página", () => {
    render(
      <AttendancePagination totalPages={5} currentPage={5} onPageChange={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /Siguiente/ })).toBeDisabled();
  });

  it("navega con los botones", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <AttendancePagination totalPages={5} currentPage={3} onPageChange={onPageChange} />
    );
    await user.click(screen.getByRole("button", { name: /Anterior/ }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });
});
