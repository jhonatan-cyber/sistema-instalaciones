import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportSkeleton } from "./report-skeleton";

describe("ReportSkeleton", () => {
  it("renderiza los tres bloques de skeleton (filtros, KPIs y gráficos)", () => {
    const { container } = render(<ReportSkeleton />);


    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(10);

    expect(container.querySelectorAll("[data-slot=card]").length).toBeGreaterThanOrEqual(4);
    void screen;
  });
});
