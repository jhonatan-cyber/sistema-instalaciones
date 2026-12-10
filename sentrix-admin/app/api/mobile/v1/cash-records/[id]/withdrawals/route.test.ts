import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  cashRecordFindUniqueMock,
  createCashWithdrawalMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  cashRecordFindUniqueMock: vi.fn(),
  createCashWithdrawalMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { cashRecord: { findUnique: cashRecordFindUniqueMock } } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }))
vi.mock("@/modules/cash/interface/api/create-cash-withdrawal", () => ({
  createCashWithdrawalWithPrisma: createCashWithdrawalMock,
}))
vi.mock("../../../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))

describe("POST /api/mobile/v1/cash-records/[id]/withdrawals", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    cashRecordFindUniqueMock.mockResolvedValue({ id: "cash-1", branchId: "branch-1" })
    createCashWithdrawalMock.mockResolvedValue({ idempotencyKey: "withdrawal-1", amount: 25 })
  })

  it("authorizes the branch and creates the cash withdrawal with the session user", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/withdrawals", {
        method: "POST",
        body: JSON.stringify({
          amount: 25,
          reason: "Depósito bancario",
          notes: "Turno mañana",
          idempotencyKey: "withdrawal-1",
        }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(201)
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.anything(), "cash", "edit")
    expect(createCashWithdrawalMock).toHaveBeenCalledWith(
      { cashRecord: { findUnique: cashRecordFindUniqueMock } },
      expect.objectContaining({
        cashRecordId: "cash-1",
        userId: "user-1",
        branchId: "branch-1",
        amount: 25,
        reason: "Depósito bancario",
        idempotencyKey: "withdrawal-1",
      }),
    )
  })

  it("rejects an invalid amount before creating a withdrawal", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/withdrawals", {
        method: "POST",
        body: JSON.stringify({ amount: -1, reason: "Depósito", idempotencyKey: "withdrawal-1" }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(400)
    expect(createCashWithdrawalMock).not.toHaveBeenCalled()
  })

  it("rejects a cash record outside the user's branch scope", async () => {
    resolveMobileBranchIdMock.mockResolvedValue("branch-2")
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/withdrawals", {
        method: "POST",
        body: JSON.stringify({ amount: 25, reason: "Depósito", idempotencyKey: "withdrawal-1" }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(403)
    expect(createCashWithdrawalMock).not.toHaveBeenCalled()
  })
})