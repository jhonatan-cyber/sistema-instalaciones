import { describe, expect, it, vi } from "vitest"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { prepareMobileSale } from "./sales"

function createPrisma(salePrice: number | null) {
  return {
    client: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    product: {
      findFirst: vi.fn().mockResolvedValue(
        salePrice === null ? null : { id: "product-1", salePrice },
      ),
    },
  }
}

describe("prepareMobileSale", () => {
  it("recalculates totals and payment from the authorized branch price", async () => {
    const prisma = createPrisma(80)
    const input = await prepareMobileSale(
      prisma as never,
      "user-1",
      "branch-1",
      {
        clientName: "Cliente",
        total: 1,
        discount: 50,
        tax: 20,
        paymentMethod: "efectivo",
        items: [{ productId: "product-1", quantity: 2, price: 80 }],
      },
    )

    expect(input).toMatchObject({
      sellerUserId: "user-1",
      branchId: "branch-1",
      subtotal: 160,
      total: 160,
      discount: 0,
      tax: 0,
      payments: [{ method: "efectivo", amount: 160 }],
      items: [{ productId: "product-1", quantity: 2, price: 80 }],
    })
  })

  it("converts an active quotation using persisted items, discount, and tax", async () => {
    const quotation = {
      id: "quotation-1",
      status: "activa",
      convertedToSaleId: null,
      clientId: null,
      clientName: "Ana Pérez",
      clientPhone: "70000000",
      discount: 10,
      iva: 10,
      items: [{ productId: "product-1", quantity: 2, price: 80 }],
    }
    const prisma = {
      client: { findFirst: vi.fn().mockResolvedValue(null) },
      product: { findFirst: vi.fn().mockResolvedValue({ id: "product-1", salePrice: 80 }) },
      quotation: { findUnique: vi.fn().mockResolvedValue(quotation) },
    }

    const input = await prepareMobileSale(prisma as never, "user-1", "branch-1", {
      quotationId: quotation.id,
      clientName: "Cliente manipulado",
      items: [{ productId: "producto-ajeno", quantity: 1, price: 1 }],
      discount: 999,
      tax: 999,
      total: 1,
      paymentMethod: "qr",
    })

    expect(input).toMatchObject({
      quotationId: quotation.id,
      clientName: "Ana Pérez",
      subtotal: 160,
      tax: 16,
      discount: 10,
      total: 166,
      paymentMethod: "qr",
      payments: [{ method: "qr", amount: 166 }],
      items: [{ productId: "product-1", quantity: 2, price: 80 }],
    })
  })

  it("rejects quotations that are already converted or contain manual items", async () => {
    const prisma = {
      client: { findFirst: vi.fn().mockResolvedValue(null) },
      product: { findFirst: vi.fn().mockResolvedValue({ id: "product-1", salePrice: 80 }) },
      quotation: {
        findUnique: vi.fn()
          .mockResolvedValueOnce({
            id: "quotation-1",
            status: "convertida",
            convertedToSaleId: "sale-1",
            items: [{ productId: "product-1", quantity: 1, price: 80 }],
          })
          .mockResolvedValueOnce({
            id: "quotation-2",
            status: "activa",
            convertedToSaleId: null,
            items: [{ productId: null, quantity: 1, price: 80 }],
          }),
      },
    }

    await expect(prepareMobileSale(prisma as never, "user-1", "branch-1", { quotationId: "quotation-1" }))
      .rejects.toMatchObject({ name: "SalesDomainError", statusCode: 409 })
    await expect(prepareMobileSale(prisma as never, "user-1", "branch-1", { quotationId: "quotation-2" }))
      .rejects.toMatchObject({ name: "SalesDomainError", statusCode: 400 })
  })

  it("associates a selected registered client with the mobile sale", async () => {
    const client = {
      id: "client-1",
      firstName: "Ana",
      lastName: "Pérez",
      ci: "123",
      phone: "555-0101",
      address: "Centro",
    }
    const prisma = createPrisma(80)
    prisma.client.findFirst.mockResolvedValueOnce(client)

    const input = await prepareMobileSale(
      prisma as never,
      "user-1",
      "branch-1",
      {
        clientId: client.id,
        clientName: "Nombre escrito",
        items: [{ productId: "product-1", quantity: 1, price: 80 }],
      },
    )

    expect(input).toMatchObject({
      clientId: client.id,
      clientName: "Ana Pérez",
      clientCi: client.ci,
      clientPhone: client.phone,
      clientAddress: client.address,
    })
    expect(prisma.client.findFirst).toHaveBeenCalledWith({
      where: { id: client.id, active: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        ci: true,
        phone: true,
        address: true,
      },
    })
  })

  it("rejects a selected client that is missing or inactive", async () => {
    await expect(
      prepareMobileSale(prismaClient(80), "user-1", "branch-1", {
        clientId: "inactive-client",
        clientName: "Cliente inactivo",
        items: [{ productId: "product-1", quantity: 1, price: 80 }],
      }),
    ).rejects.toMatchObject({ name: "SalesDomainError", statusCode: 404 })
  })

  it("flags price changes and products unavailable in that branch", async () => {
    await expect(
      prepareMobileSale(prismaClient(90), "user-1", "branch-1", {
        clientName: "Cliente",
        items: [{ productId: "product-1", quantity: 1, price: 80 }],
      }),
    ).rejects.toMatchObject({ name: "SalesDomainError", statusCode: 409 })

    await expect(
      prepareMobileSale(prismaClient(null), "user-1", "branch-1", {
        clientName: "Cliente",
        items: [{ productId: "product-1", quantity: 1, price: 80 }],
      }),
    ).rejects.toBeInstanceOf(SalesDomainError)
  })
})

function prismaClient(salePrice: number | null) {
  return createPrisma(salePrice) as never
}