import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { MobileClient } from "../../types/mobile"
import { executeClientAction, getClientActionConfirmation } from "./client-action-confirmation"

const client: MobileClient = {
  id: "client-1",
  firstName: "Ana",
  lastName: "Pérez",
  ci: null,
  phone: null,
  address: null,
  totalPurchases: 0,
  creditBalance: 0,
  active: true,
  createdAt: "2026-12-03T00:00:00.000Z",
}

describe("getClientActionConfirmation", () => {
  it("provides a destructive confirmation for deleting a client", () => {
    assert.deepEqual(getClientActionConfirmation({ type: "delete", client }, false), {
      title: "Eliminar cliente",
      description: "¿Eliminar a Ana Pérez? No se puede eliminar si tiene ventas o cotizaciones asociadas.",
      confirmLabel: "Eliminar",
      confirmVariant: "danger",
    })
  })

  it("provides separate confirmations for activating and deactivating", () => {
    assert.equal(
      getClientActionConfirmation({ type: "toggle", client, active: true }, false)?.confirmLabel,
      "Activar",
    )
    assert.equal(
      getClientActionConfirmation({ type: "toggle", client, active: false }, false)?.description,
      "¿Desactivar a Ana Pérez? Podrás volver a activarlo más adelante.",
    )
  })

  it("shows a loading label while the confirmed action is running", () => {
    assert.equal(
      getClientActionConfirmation({ type: "toggle", client, active: false }, true)?.confirmLabel,
      "Desactivando…",
    )
  })
})

describe("executeClientAction", () => {
  it("routes delete and status changes only through their matching handlers", async () => {
    const calls: { type: string; clientId: string; active?: boolean }[] = []
    const handlers = {
      onDelete: async (id: string) => {
        calls.push({ type: "delete", clientId: id })
      },
      onToggleActive: async (id: string, active: boolean) => {
        calls.push({ type: "toggle", clientId: id, active })
      },
    }

    await executeClientAction({ type: "delete", client }, handlers)
    await executeClientAction({ type: "toggle", client, active: false }, handlers)

    assert.deepEqual(calls, [
      { type: "delete", clientId: client.id },
      { type: "toggle", clientId: client.id, active: false },
    ])
  })
})