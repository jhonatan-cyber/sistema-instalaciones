import { describe, expect, it, vi } from "vitest"
import { FullUpdateSaleUseCase } from "./full-update-sale"
import type { FullUpdateSaleRepository } from "../ports/update-sale-repository"

describe("FullUpdateSaleUseCase", () => {
  const baseInput = {
    id: "sale-1",
    clientId: "client-1",
    clientName: "Juan Perez",
    items: [{ productId: "product-1", quantity: 2, price: 10, subtotal: 20 }],
    total: 20,
    subtotal: 20,
    branchId: "branch-1",
    paymentMethod: "efectivo",
  }

  it("validates input and delegates updateFull to repository", async () => {
    const repository: FullUpdateSaleRepository = {
      updateFull: vi.fn(async () => ({ id: "sale-1", total: 20 })),
    }
    const useCase = new FullUpdateSaleUseCase(repository)

    await expect(useCase.execute(baseInput)).resolves.toEqual({
      id: "sale-1",
      total: 20,
    })
    expect(repository.updateFull).toHaveBeenCalledWith(baseInput)
  })

  it("throws when id is missing", async () => {
    const repository: FullUpdateSaleRepository = {
      updateFull: vi.fn(),
    }
    const useCase = new FullUpdateSaleUseCase(repository)

    await expect(
      useCase.execute({ ...baseInput, id: "" }),
    ).rejects.toThrow("Venta no encontrada")
  })

  it("throws when items array is empty", async () => {
    const repository: FullUpdateSaleRepository = {
      updateFull: vi.fn(),
    }
    const useCase = new FullUpdateSaleUseCase(repository)

    await expect(
      useCase.execute({ ...baseInput, items: [] }),
    ).rejects.toThrow("La venta debe tener al menos un producto")
  })

  it("throws when total is null", async () => {
    const repository: FullUpdateSaleRepository = {
      updateFull: vi.fn(),
    }
    const useCase = new FullUpdateSaleUseCase(repository)

    await expect(
      useCase.execute({ ...baseInput, total: null as unknown as number }),
    ).rejects.toThrow("El total es requerido")
  })

  it("throws when branchId is missing", async () => {
    const repository: FullUpdateSaleRepository = {
      updateFull: vi.fn(),
    }
    const useCase = new FullUpdateSaleUseCase(repository)

    await expect(
      useCase.execute({ ...baseInput, branchId: "" }),
    ).rejects.toThrow("La sucursal es requerida")
  })

  it("propagates repository errors", async () => {
    const repository: FullUpdateSaleRepository = {
      updateFull: vi.fn(async () => {
        throw new Error("DB connection failed")
      }),
    }
    const useCase = new FullUpdateSaleUseCase(repository)

    await expect(useCase.execute(baseInput)).rejects.toThrow(
      "DB connection failed",
    )
  })
})
