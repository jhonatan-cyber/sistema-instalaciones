import { Prisma, type PrismaClient } from "@prisma/client"
import { describe, expect, it, vi } from "vitest"
import { PrismaCashRecordQueryRepository } from "./prisma-cash-record-query-repository"

describe("PrismaCashRecordQueryRepository", () => {
  it("returns the opening balance as a number instead of a Prisma Decimal", async () => {
    const findMany = vi.fn(async () => [{
      id: "cash-1",
      cashCode: "CAJ-2026-11-11",
      date: new Date("2026-11-11T00:00:00.000Z"),
      openingBalance: new Prisma.Decimal("200"),
      cashIncome: new Prisma.Decimal("0"),
      qrIncome: new Prisma.Decimal("0"),
      cardIncome: new Prisma.Decimal("0"),
      transferIncome: new Prisma.Decimal("0"),
      cashExpenses: new Prisma.Decimal("0"),
      closingBalance: new Prisma.Decimal("200"),
      status: "open",
      movements: [],
      user: null,
      userId: "user-1",
      branch: null,
      branchId: "branch-1",
      notes: null,
      closedAt: null,
      closedByUserId: null,
      metadata: null,
    }])
    const prisma = { cashRecord: { findMany } } as unknown as PrismaClient
    const repository = new PrismaCashRecordQueryRepository(prisma)

    const [record] = await repository.list({})

    expect(record).toMatchObject({ openingBalance: 200 })
  })

  it("uses an inclusive Bolivia date range instead of the legacy month filter", async () => {
    let queryWhere: unknown
    const findMany = vi.fn(async (query: { where: unknown }) => {
      queryWhere = query.where
      return []
    })
    const prisma = { cashRecord: { findMany } } as unknown as PrismaClient
    const repository = new PrismaCashRecordQueryRepository(prisma)

    await repository.list({
      startDate: "2026-11-03",
      endDate: "2026-11-30",
      month: "2026-11",
    })

    expect(queryWhere).toEqual({
      date: {
        gte: new Date("2026-11-03T04:00:00.000Z"),
        lte: new Date("2026-12-01T03:59:59.999Z"),
      },
    })
  })
})