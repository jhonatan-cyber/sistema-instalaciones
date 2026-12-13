import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserNotFoundError } from "../../domain/user";
import { PrismaExportUserDataRepository } from "./prisma-user-data-export-repository";

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  cashRecordFindMany: vi.fn(),
  commissionFindMany: vi.fn(),
  expenseFindMany: vi.fn(),
  purchaseFindMany: vi.fn(),
  saleFindMany: vi.fn(),
  activityLogCreate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    cashRecord: { findMany: mocks.cashRecordFindMany },
    commission: { findMany: mocks.commissionFindMany },
    expense: { findMany: mocks.expenseFindMany },
    purchase: { findMany: mocks.purchaseFindMany },
    sale: { findMany: mocks.saleFindMany },
    activityLog: { create: mocks.activityLogCreate },
  },
}));

const createdAt = new Date("2026-12-12T10:00:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.userFindUnique.mockResolvedValue({
    id: "user-1",
    firstName: "Ada",
    lastName: "Lovelace",
    email: "ada@example.com",
    ci: "12345",
    address: "Main Street",
    phone: "555-0100",
    image: null,
    status: "active",
    createdAt,
    role: { name: "admin", permissions: [] },
    branch: null,
    sessions: [
      {
        id: "session-1",
        sessionId: "token-id",
        deviceInfo: "Desktop",
        ipAddress: "127.0.0.1",
        createdAt,
        lastSeenAt: createdAt,
        expiresAt: createdAt,
      },
    ],
    activityLogs: [
      {
        id: "activity-1",
        action: "LOGIN",
        description: "User logged in",
        timestamp: createdAt,
        ipAddress: "127.0.0.1",
      },
    ],
  });
  mocks.cashRecordFindMany.mockResolvedValue([
    {
      id: "cash-1",
      date: createdAt,
      openingBalance: 100,
      cashIncome: 50,
      cashExpenses: 10,
      closingBalance: 140,
      notes: null,
      closedAt: null,
      closedByUserId: null,
      metadata: null,
      branchId: "branch-1",
    },
  ]);
  mocks.commissionFindMany.mockResolvedValue([]);
  mocks.expenseFindMany.mockResolvedValue([]);
  mocks.purchaseFindMany.mockResolvedValue([]);
  mocks.saleFindMany.mockResolvedValue([]);
  mocks.activityLogCreate.mockResolvedValue(undefined);
});

describe("PrismaExportUserDataRepository", () => {
  it("formats user records and logs the exported record counts", async () => {
    const result = await new PrismaExportUserDataRepository().exportUserData(
      "user-1",
    );

    expect(result.profile).toMatchObject({
      id: "user-1",
      firstName: "Ada",
      email: "ada@example.com",
      role: { name: "admin", permissions: [] },
    });
    expect(result.profile.createdAt).toEqual(expect.any(String));
    expect(result.security.sessions).toHaveLength(1);
    expect(result.security.recentActivity).toHaveLength(1);
    const cashRecords = result.data.cashRecords as Array<
      Record<string, unknown>
    >;
    expect(cashRecords).toHaveLength(1);
    expect(cashRecords[0]).toMatchObject({
      closedAt: null,
      metadata: null,
    });
    expect(cashRecords[0].openingBalance).toEqual(expect.any(String));
    expect(result.exportInfo).toMatchObject({
      version: "1.0",
      totalRecords: {
        cashRecords: 1,
        commissions: 0,
        expenses: 0,
        purchases: 0,
        sales: 0,
        sessions: 1,
        activities: 1,
      },
    });
    expect(JSON.stringify(result)).not.toContain("password");

    expect(mocks.activityLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        action: "DATA_EXPORT",
        metadata: expect.any(String),
      }),
    });
    const auditMetadata = JSON.parse(
      mocks.activityLogCreate.mock.calls[0][0].data.metadata,
    );
    expect(auditMetadata).toEqual({
      exportSize: JSON.stringify(result).length,
      recordCount: result.exportInfo.totalRecords,
    });
  });

  it("does not query related records or log an export for a missing user", async () => {
    mocks.userFindUnique.mockResolvedValue(null);

    await expect(
      new PrismaExportUserDataRepository().exportUserData("missing-user"),
    ).rejects.toBeInstanceOf(UserNotFoundError);

    expect(mocks.cashRecordFindMany).not.toHaveBeenCalled();
    expect(mocks.commissionFindMany).not.toHaveBeenCalled();
    expect(mocks.expenseFindMany).not.toHaveBeenCalled();
    expect(mocks.purchaseFindMany).not.toHaveBeenCalled();
    expect(mocks.saleFindMany).not.toHaveBeenCalled();
    expect(mocks.activityLogCreate).not.toHaveBeenCalled();
  });
});
