import type { MobileClient } from "../../types/mobile"

export type PendingClientAction =
  | { type: "delete"; client: MobileClient }
  | { type: "toggle"; client: MobileClient; active: boolean }

export function getClientActionConfirmation(action: PendingClientAction | null, isLoading: boolean) {
  if (!action) return null

  const clientName = `${action.client.firstName} ${action.client.lastName}`
  if (action.type === "delete") {
    return {
      title: "Eliminar cliente",
      description: `¿Eliminar a ${clientName}? No se puede eliminar si tiene ventas o cotizaciones asociadas.`,
      confirmLabel: isLoading ? "Eliminando…" : "Eliminar",
      confirmVariant: "danger" as const,
    }
  }

  return {
    title: action.active ? "Activar cliente" : "Desactivar cliente",
    description: action.active
      ? `¿Activar a ${clientName}?`
      : `¿Desactivar a ${clientName}? Podrás volver a activarlo más adelante.`,
    confirmLabel: isLoading
      ? action.active ? "Activando…" : "Desactivando…"
      : action.active ? "Activar" : "Desactivar",
    confirmVariant: "primary" as const,
  }
}

export async function executeClientAction(
  action: PendingClientAction,
  handlers: {
    onDelete: (clientId: string) => Promise<void>
    onToggleActive: (clientId: string, active: boolean) => Promise<unknown>
  },
) {
  if (action.type === "delete") {
    await handlers.onDelete(action.client.id)
    return
  }

  await handlers.onToggleActive(action.client.id, action.active)
}