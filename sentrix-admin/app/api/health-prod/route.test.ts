import { describe, expect, it, vi } from "vitest"

const getProdHealthWithPrismaMock = vi.fn()

vi.mock("@/modules/system-ops/interface/api/system-ops", () => ({
  getProdHealthWithPrisma: getProdHealthWithPrismaMock,
}))

describe("/api/health-prod", () => {
  it("delegates prod health checks to the system ops module", async () => {
    getProdHealthWithPrismaMock.mockResolvedValueOnce({
      ok: true,
      missing: [],
    });
    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/health-prod"));
    expect(response.status).toBe(200)
    expect(getProdHealthWithPrismaMock).toHaveBeenCalled()
  });
});

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
