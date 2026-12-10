import { describe, expect, it, vi } from "vitest"
import { getReportsWebSalesWithPrisma } from "./get-reports-web-sales"

describe("getReportsWebSalesWithPrisma", () => {
  it("filters by pickup branch and summarizes completed and cancelled orders", async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: "order-complete",
        code: "WEB-1",
        customerName: "Ana",
        createdAt: new Date("2026-12-04T12:00:00.000Z"),
        total: 20,
        status: "confirmed",
        paymentStatus: "paid",
        paymentMethod: "qr",
        deliveryMethod: "pickup",
        notes: "[pickup_branch_id:branch-1]",
        items: [{ productName: "Producto", quantity: 2, subtotal: 20 }],
      },
      {
        id: "order-cancelled",
        code: "WEB-2",
        customerName: "Luis",
        createdAt: new Date("2026-12-04T13:00:00.000Z"),
        total: 10,
        status: "cancelled",
        paymentStatus: "cancelled",
        paymentMethod: "cash",
        deliveryMethod: "delivery",
        notes: "[pickup_branch_id:branch-1]",
        items: [],
      },
      {
        id: "other-branch",
        code: "WEB-3",
        customerName: "Eva",
        createdAt: new Date("2026-12-04T14:00:00.000Z"),
        total: 15,
        status: "pending",
        paymentStatus: "pending",
        paymentMethod: "cash",
        deliveryMethod: "delivery",
        notes: "[pickup_branch_id:branch-2]",
        items: [],
      },
    ])
    const client = { storeOrder: { findMany } } as unknown as Parameters<typeof getReportsWebSalesWithPrisma>[0]
    const start = new Date("2026-12-01T00:00:00.000Z")
    const end = new Date("2026-12-05T00:00:00.000Z")

    const report = await getReportsWebSalesWithPrisma(client, start, end, "branch-1")

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { source: "storefront", createdAt: { gte: start, lte: end } },
    }))
    expect(report).toMatchObject({
      totalSales: 20,
      totalOrders: 2,
      completedOrders: 1,
      cancelledOrders: 1,
      itemsSold: 2,
      cancellationRate: 50,
      ordersList: [{ id: "order-complete" }, { id: "order-cancelled" }],
    })
  })
})