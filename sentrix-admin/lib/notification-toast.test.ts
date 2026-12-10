import { toast } from "sonner"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { showRealtimeNotificationToast } from "./notification-toast"

vi.mock("sonner", () => ({
  toast: vi.fn(),
}))

describe("showRealtimeNotificationToast", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("muestra el contenido de la notificación y permite abrir su enlace", () => {
    const onNavigate = vi.fn()

    showRealtimeNotificationToast(
      { title: "Nueva venta", body: "Se registró una venta", link: "/sales" },
      onNavigate,
    )

    expect(toast).toHaveBeenCalledWith("Nueva venta", {
      description: "Se registró una venta",
      action: {
        label: "Ver",
        onClick: expect.any(Function),
      },
    })

    const action = vi.mocked(toast).mock.calls[0]?.[1]?.action
    if (action && typeof action === "object" && "onClick" in action) {
      action.onClick({} as never)
    }
    expect(onNavigate).toHaveBeenCalledWith("/sales")
  })

  it("muestra un título de respaldo y omite la acción cuando no hay enlace", () => {
    showRealtimeNotificationToast({ title: "", body: "Aviso general" }, vi.fn())

    expect(toast).toHaveBeenCalledWith("Nueva notificación", {
      description: "Aviso general",
      action: undefined,
    })
  })
})