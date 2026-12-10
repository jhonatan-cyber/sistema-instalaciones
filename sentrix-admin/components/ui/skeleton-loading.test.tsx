import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardSkeleton, FormSkeleton, TableSkeleton } from "./skeleton-loading";

describe("TableSkeleton", () => {
  it("renderiza filas y columnas configuradas", () => {
    const { container } = render(<TableSkeleton rows={3} columns={2} />);
    // Header skeletons + 3 filas × 2 celdas = 8
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(8);
  });

  it("usa valores por defecto", () => {
    const { container } = render(<TableSkeleton />);
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(55);
  });
});

describe("CardSkeleton", () => {
  it("renderiza la cantidad de cards pedida (5 skeletons por card)", () => {
    const { container } = render(<CardSkeleton count={2} />);
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(10);
  });

  it("usa 6 cards por defecto", () => {
    const { container } = render(<CardSkeleton />);
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(30);
  });
});

describe("FormSkeleton", () => {
  it("renderiza el esqueleto del formulario", () => {
    const { container } = render(<FormSkeleton />);
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(8);
  });
});
