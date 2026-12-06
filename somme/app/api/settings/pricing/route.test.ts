import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  permission: vi.fn(),
  upsert: vi.fn(),
  multiplier: vi.fn(),
  notify: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: mocks.permission,
  isPermissionError: (value: unknown) => value instanceof NextResponse,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { productPricingSetting: { upsert: mocks.upsert } },
}));
vi.mock("@/lib/server/product-pricing", () => ({
  getCustomerPriceMultiplier: mocks.multiplier,
}));
vi.mock(
  "@/modules/storefront-products/infrastructure/services/StorefrontSyncService",
  () => ({ notifyStorefrontSync: mocks.notify }),
);
import { GET, PATCH } from "./route";

function request(value: unknown) {
  return new NextRequest("http://localhost/api/settings/pricing", {
    method: "PATCH",
    body: JSON.stringify({ customerPriceMultiplier: value }),
  });
}
describe("pricing settings API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ user: { id: "admin" } });
    mocks.permission.mockResolvedValue({ userId: "admin" });
    mocks.multiplier.mockResolvedValue(1.2);
    mocks.upsert.mockResolvedValue({ customerPriceMultiplier: 1.5 });
  });
  it("returns the configured multiplier", async () => {
    expect(
      await (
        await GET(new NextRequest("http://localhost/api/settings/pricing"))
      ).json(),
    ).toEqual({ data: { customerPriceMultiplier: 1.2 } });
  });
  it("requires authentication for reading", async () => {
    mocks.auth.mockResolvedValue(null);
    expect(
      (await GET(new NextRequest("http://localhost/api/settings/pricing")))
        .status,
    ).toBe(401);
    expect(mocks.multiplier).not.toHaveBeenCalled();
  });
  it("requires settings edit permission", async () => {
    mocks.permission.mockResolvedValue(
      NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    );
    expect((await PATCH(request(1.5))).status).toBe(403);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it.each([0, -1, "1.5", null, 1.12345, 10000])(
    "rejects invalid multiplier %s",
    async (value) => {
      expect((await PATCH(request(value))).status).toBe(400);
      expect(mocks.upsert).not.toHaveBeenCalled();
    },
  );
  it("persists the multiplier and notifies the storefront", async () => {
    expect((await PATCH(request(1.5))).status).toBe(200);
    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { id: "global" },
      create: { id: "global", customerPriceMultiplier: 1.5 },
      update: { customerPriceMultiplier: 1.5 },
    });
    expect(mocks.notify).toHaveBeenCalled();
  });
});
