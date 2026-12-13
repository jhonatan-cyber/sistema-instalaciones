import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UserPermissionsSection } from "@/components/users/user-permissions-section";

describe("UserPermissionsSection", () => {
  it("shows full access for administrator roles", () => {
    render(<UserPermissionsSection role="admin" />);

    expect(screen.getByText("Acceso completo")).toBeInTheDocument();
    expect(screen.getByText("Acceso Completo")).toBeInTheDocument();
    expect(
      screen.getByText("Este rol tiene acceso a todos los módulos del sistema"),
    ).toBeInTheDocument();
  });

  it("shows only the modules and actions assigned to a limited role", () => {
    render(<UserPermissionsSection role="vendedor" />);

    expect(screen.getByText("6 módulos")).toBeInTheDocument();
    expect(screen.getByText("Clientes")).toBeInTheDocument();
    expect(screen.getByText("Ventas")).toBeInTheDocument();
    expect(screen.queryByText("Usuarios")).not.toBeInTheDocument();
  });

  it("shows the empty state for roles without assigned permissions", () => {
    render(<UserPermissionsSection role="sin_acceso" />);

    expect(screen.getByText("0 módulos")).toBeInTheDocument();
    expect(
      screen.getByText("Este rol no tiene permisos asignados"),
    ).toBeInTheDocument();
  });

  it("uses role details before the fallback role", () => {
    render(
      <UserPermissionsSection
        role="admin"
        roleDetails={{ name: "vendedor" }}
      />,
    );

    expect(screen.getByText("6 módulos")).toBeInTheDocument();
    expect(screen.queryByText("Acceso completo")).not.toBeInTheDocument();
  });
});
