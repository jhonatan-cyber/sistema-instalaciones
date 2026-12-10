import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const buildCommissionListParamsMock = vi.fn()
const listCommissionsWithPrismaMock = vi.fn()
const createCommissionFromUnknownWithPrismaMock = vi.fn()

vi.mock("@/modules/commissions/interface/api/commissions", () => ({
  buildCommissionListParams: buildCommissionListParamsMock,
  listCommissionsWithPrisma: listCommissionsWithPrismaMock,
  createCommissionFromUnknownWithPrisma: createCommissionFromUnknownWithPrismaMock,
}))

describe("/api/commissions", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates GET filter parsing and listing to the commissions module", async () => {
    buildCommissionListParamsMock.mockReturnValueOnce({
      userId: "user-1",
      type: "installation",
      status: "pendiente",
    })
    listCommissionsWithPrismaMock.mockResolvedValueOnce([])

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/commissions?userId=user-1&type=installation&status=pendiente",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(buildCommissionListParamsMock).toHaveBeenCalledWith(expect.any(URLSearchParams))

    const searchParams = buildCommissionListParamsMock.mock
      .calls[0][0] as URLSearchParams;
    expect(searchParams.get("userId")).toBe("user-1")
    expect(searchParams.get("type")).toBe("installation")
    expect(searchParams.get("status")).toBe("pendiente")
    expect(listCommissionsWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      type: "installation",
      status: "pendiente",
    })
  });

  it("delegates POST creation to the commissions module", async () => {
    createCommissionFromUnknownWithPrismaMock.mockResolvedValueOnce({
      success: true,
      commission: { id: "commission-1" },
      message: "Comisi\u00f3n registrada exitosamente",
    })

    const { POST } = await import("./route")
    const request = new Request("http://localhost/api/commissions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "user-1",
        saleId: "sale-1",
        amount: 42.5,
      }),
    }) as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(200)
    expect(createCommissionFromUnknownWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      saleId: "sale-1",
      amount: 42.5,
    })
  })
});

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
