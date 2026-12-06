import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportSkeleton } from "./report-skeleton";

describe("ReportSkeleton", () => {
  it("renderiza los tres bloques de skeleton (filtros, KPIs y gráficos)", () => {
    const { container } = render(<ReportSkeleton />);
    // Los Skeleton usan la clase animate-pulse: 4 filtros + 4 KPIs + 2 gráficos
    // con sus subtítulos (más de 10 en total)
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(10);
    // Estructura: cards presentes
    expect(container.querySelectorAll("[data-slot=card]").length).toBeGreaterThanOrEqual(4);
    void screen;
  });
});
