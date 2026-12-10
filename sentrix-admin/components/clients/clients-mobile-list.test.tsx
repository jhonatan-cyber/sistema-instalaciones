import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Client } from "@/lib/types";
import { ClientsMobileList } from "./clients-mobile-list";

function clientFixture(overrides: Partial<Client> = {}): Client {
  return {
    id: "client-1",
    firstName: "Ana",
    lastName: "Pérez",
    totalPurchases: 0,
    creditBalance: 0,
    active: true,
    createdAt: new Date(),
    ...overrides,
  };
}

function renderClient(client: Client, onToggleActive = vi.fn()) {
  render(
    <ClientsMobileList
      clients={[client]}
      isLoading={false}
      search=""
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      onToggleActive={onToggleActive}
    />
  );

  return onToggleActive;
}

describe("ClientsMobileList", () => {
  it("solicita desactivar un cliente activo desde el menú móvil", async () => {
    const user = userEvent.setup();
    const client = clientFixture();
    const onToggleActive = renderClient(client);

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Desactivar"));

    expect(onToggleActive).toHaveBeenCalledWith(client, false);
  });

  it("solicita activar un cliente inactivo desde el menú móvil", async () => {
    const user = userEvent.setup();
    const client = clientFixture({ active: false });
    const onToggleActive = renderClient(client);

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Activar"));

    expect(onToggleActive).toHaveBeenCalledWith(client, true);
  });

  it("oculta activar y desactivar cuando no tiene permiso", async () => {
    const user = userEvent.setup();
    render(
      <ClientsMobileList
        clients={[clientFixture()]}
        isLoading={false}
        search=""
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onToggleActive={vi.fn()}
        canToggleStatus={false}
      />
    );

    await user.click(screen.getByRole("button", { name: "Más acciones" }));

    expect(screen.queryByText("Desactivar")).not.toBeInTheDocument();
    expect(screen.queryByText("Activar")).not.toBeInTheDocument();
  });
});