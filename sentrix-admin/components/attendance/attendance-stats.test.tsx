import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AttendanceStats } from "./attendance-stats";

describe("AttendanceStats", () => {
  it("muestra las 6 tarjetas con los valores formateados", () => {
    render(
      <AttendanceStats
        total={10}
        present={3}
        absent={1}
        late={2}
        permissions={4}
        totalHours={42}
      />
    );
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Presente")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Ausente")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Tarde")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Permiso")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("Horas")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("muestra ceros cuando el total es 0", () => {
    render(
      <AttendanceStats
        total={0}
        present={0}
        absent={0}
        late={0}
        permissions={0}
        totalHours={0}
      />
    );
    expect(screen.getAllByText("0")).toHaveLength(6);
  });

  it("formatea números grandes con separador de miles", () => {
    render(
      <AttendanceStats
        total={1234}
        present={1000}
        absent={100}
        late={100}
        permissions={34}
        totalHours={12345}
      />
    );
    expect(screen.getByText("1.234")).toBeInTheDocument();
    expect(screen.getByText("1.000")).toBeInTheDocument();
    expect(screen.getByText("12.345")).toBeInTheDocument();
  });
});
