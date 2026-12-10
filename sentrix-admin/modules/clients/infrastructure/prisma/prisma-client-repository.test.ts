import { beforeEach, describe, expect, it, vi } from "vitest"

const { clientFindManyMock, saleGroupByMock } = vi.hoisted(() => ({
  clientFindManyMock: vi.fn(),
  saleGroupByMock: vi.fn(),
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {
    client: { findMany: clientFindManyMock },
    sale: { groupBy: saleGroupByMock },
  },
}))

import { PrismaListClientRepository } from "./prisma-client-repository"

describe("PrismaListClientRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns each client's purchases from completed sales instead of a stale counter", async () => {
    clientFindManyMock.mockResolvedValue([
      {
        id: "client-1",
        firstName: "Ana",
        lastName: "Pérez",
        ci: null,
        phone: null,
        address: null,
        totalPurchases: 0,
        creditLimit: 0,
        creditBalance: 0,
        active: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "client-2",
        firstName: "Luis",
        lastName: "Rojas",
        ci: null,
        phone: null,
        address: null,
        totalPurchases: 0,
        creditLimit: 0,
        creditBalance: 0,
        active: true,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
      },
    ])
    saleGroupByMock.mockResolvedValue([
      { clientId: "client-1", _sum: { total: 225 } },
    ])

    const clients = await new PrismaListClientRepository().list()

    expect(clients.map(({ id, totalPurchases }) => ({ id, totalPurchases }))).toEqual([
      { id: "client-1", totalPurchases: 225 },
      { id: "client-2", totalPurchases: 0 },
    ])
    expect(saleGroupByMock).toHaveBeenCalledWith({
      by: ["clientId"],
      where: {
        clientId: { in: ["client-1", "client-2"] },
        status: "completada",
        deletedAt: null,
      },
      _sum: { total: true },
    })
  })

  it("searches registered clients by every part of a full name", async () => {
    clientFindManyMock.mockResolvedValue([])

    await new PrismaListClientRepository().list("Ana Pérez")

    expect(clientFindManyMock).toHaveBeenCalledWith({
      where: {
        AND: [
          {
            OR: [
              { firstName: { contains: "Ana", mode: "insensitive" } },
              { lastName: { contains: "Ana", mode: "insensitive" } },
              { ci: { contains: "Ana", mode: "insensitive" } },
              { phone: { contains: "Ana", mode: "insensitive" } },
              { address: { contains: "Ana", mode: "insensitive" } },
            ],
          },
          {
            OR: [
              { firstName: { contains: "Pérez", mode: "insensitive" } },
              { lastName: { contains: "Pérez", mode: "insensitive" } },
              { ci: { contains: "Pérez", mode: "insensitive" } },
              { phone: { contains: "Pérez", mode: "insensitive" } },
              { address: { contains: "Pérez", mode: "insensitive" } },
            ],
          },
        ],
      },
      orderBy: { createdAt: "desc" },
    })
    expect(saleGroupByMock).not.toHaveBeenCalled()
  })
})