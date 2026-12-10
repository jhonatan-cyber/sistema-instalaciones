import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const toggleUserStatusWithPrismaMock = vi.fn()

vi.mock("@/modules/users/interface/api/users", () => ({
  toggleUserStatusWithPrisma: toggleUserStatusWithPrismaMock,
}))

vi.mock("@/modules/users/domain/user", () => ({
  isUserDomainError: vi.fn(() => false),
  isUserNotFoundError: vi.fn(() => false),
}))

describe("/api/users/[id]/toggle-status", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates status changes to the users module", async () => {
    toggleUserStatusWithPrismaMock.mockResolvedValueOnce({
      id: "user-1",
      status: "inactive",
    });

    const { PATCH } = await import("./route")
    const request = new Request("http://localhost/api/users/user-1/toggle-status", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "inactive" }),
    }) as unknown as NextRequest

    const response = await PATCH(request, { params: { id: "user-1" } })

    expect(response.status).toBe(200)
    expect(toggleUserStatusWithPrismaMock).toHaveBeenCalledWith("user-1", "inactive")
  });
});

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
