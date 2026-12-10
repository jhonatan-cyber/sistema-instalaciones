import { beforeEach, describe, expect, it, vi } from "vitest"
import { SalesDomainError } from "../../domain/errors"
import { PrismaRegisterSaleRefundRepository } from "./prisma-register-sale-refund-repository"

type RefundPrismaClient = ConstructorParameters<
  typeof PrismaRegisterSaleRefundRepository
>[0]

const { adjustProductStockWithPrismaMock } = vi.hoisted(() => ({
  adjustProductStockWithPrismaMock: vi.fn(),
}))

vi.mock("@/modules/inventory/interface/api/adjust-product-stock", () => ({
  adjustProductStockWithPrisma: adjustProductStockWithPrismaMock,
}))

const baseSale = {
  id: "sale-1",
  status: "completada",
  total: 100,
  subtotal: 100,
  discount: 0,
  tax: 0,
  paymentMethod: "mixto",
  payments: [
    { method: "efectivo", amount: 40 },
    { method: "qr", amount: 60 },
  ],
  clientName: "Ana Gómez",
  branchId: "branch-1",
  cashRecordId: "cash-1",
  date: new Date("2026-08-01"),
  items: [{ productId: "product-1", quantity: 2 }],
  branch: null,
}

const openCashRecord = {
  id: "cash-1",
  branchId: "branch-1",
  status: "open",
  closedAt: null,
  metadata: {
    paymentMethods: {
      efectivo: { total: 40, count: 1, sales: [] },
    },
  },
}

function makePrisma(saleOverrides: Record<string, unknown> = {}) {
  const update = vi.fn().mockResolvedValue({ id: "cash-1" })
  const prisma = {
    sale: {
      findUnique: vi.fn().mockResolvedValue({
        ...baseSale,
        ...saleOverrides,
      }),
    },
    cashRecord: {
      findFirst: vi.fn().mockResolvedValue(openCashRecord),
      update,
    },
    cashMovement: {
      create: vi.fn().mockResolvedValue({}),
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
    },
    auditEvent: {
      create: vi.fn().mockResolvedValue({}),
    },
    $transaction: vi.fn(
      async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma as never),
    ),
  }
  return { prisma: prisma as unknown as RefundPrismaClient, update }
}

describe("PrismaRegisterSaleRefundRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    adjustProductStockWithPrismaMock.mockResolvedValue({ success: true })
  })

  it("rechaza una devolución mayor a la parte en efectivo de un pago dividido", async () => {
    const { prisma } = makePrisma()
    const repository = new PrismaRegisterSaleRefundRepository(prisma)

    await expect(
      repository.register({ saleId: "sale-1", amount: 60 }),
    ).rejects.toThrow(SalesDomainError)

    expect(adjustProductStockWithPrismaMock).not.toHaveBeenCalled()
  })

  it("registra la devolución hasta la parte en efectivo y ajusta la caja por ese monto", async () => {
    const { prisma, update } = makePrisma()
    const repository = new PrismaRegisterSaleRefundRepository(prisma)

    const result = await repository.register({
      saleId: "sale-1",
      amount: 40,
      items: [{ productId: "product-1", quantity: 1 }],
    })

    expect(result.success).toBe(true)
    expect(result.refund.amount).toBe(40)
    expect(result.refund.originalPaymentMethod).toBe("mixto")
    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledWith(
      expect.anything(),
      { productId: "product-1", delta: 1 },
    )
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "cash-1" },
        data: expect.objectContaining({
          cashExpenses: { increment: 40 },
          cashIncome: { decrement: 40 },
        }),
      }),
    )
  })

  it("mantiene el comportamiento legacy en ventas de pago único", async () => {
    const { prisma, update } = makePrisma({
      paymentMethod: "efectivo",
      payments: null,
      total: 100,
    })
    const repository = new PrismaRegisterSaleRefundRepository(prisma)

    const result = await repository.register({
      saleId: "sale-1",
      amount: 100,
      items: [{ productId: "product-1", quantity: 2 }],
    })

    expect(result.refund.amount).toBe(100)
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          cashExpenses: { increment: 100 },
          cashIncome: { decrement: 100 },
        }),
      }),
    )
  })
})
