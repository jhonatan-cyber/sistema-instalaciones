import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getAttendanceSummaryWithPrismaMock = vi.fn()

vi.mock("@/modules/attendances/interface/api/attendances", () => ({
  getAttendanceSummaryWithPrisma: getAttendanceSummaryWithPrismaMock,
}))

describe("/api/attendances/summary", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates summary retrieval to the attendances module", async () => {
    getAttendanceSummaryWithPrismaMock.mockResolvedValueOnce({
      summary: { totalRecords: 3 },
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/attendances/summary?startDate=2026-04-01&endDate=2026-04-25&userId=user-1",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      summary: { totalRecords: 3 },
    })
    expect(getAttendanceSummaryWithPrismaMock).toHaveBeenCalledWith({
      startDate: "2026-04-01",
      endDate: "2026-04-25",
      userId: "user-1",
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
