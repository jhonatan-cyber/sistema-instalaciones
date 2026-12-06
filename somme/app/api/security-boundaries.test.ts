import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  user: vi.fn(),
  settings: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.user },
    storefrontSetting: { findUnique: mocks.settings },
  },
}));
const loaders: Record<string, () => Promise<unknown>> = {
  "./sales/route.ts": () => import("./sales/route"),
  "./sales/[id]/route.ts": () => import("./sales/[id]/route"),
  "./permissions/route.ts": () => import("./permissions/route"),
  "./clients/route.ts": () => import("./clients/route"),
  "./clients/[id]/route.ts": () => import("./clients/[id]/route"),
  "./clients/[id]/profile/route.ts": () =>
    import("./clients/[id]/profile/route"),
  "./suppliers/route.ts": () => import("./suppliers/route"),
  "./suppliers/[id]/route.ts": () => import("./suppliers/[id]/route"),
  "./roles/[id]/route.ts": () => import("./roles/[id]/route"),
  "./roles/[id]/toggle-status/route.ts": () =>
    import("./roles/[id]/toggle-status/route"),
  "./payrolls/route.ts": () => import("./payrolls/route"),
  "./payrolls/calculate/route.ts": () => import("./payrolls/calculate/route"),
  "./payrolls/calculate-from-attendance/route.ts": () =>
    import("./payrolls/calculate-from-attendance/route"),
  "./payrolls/export/route.ts": () => import("./payrolls/export/route"),
  "./payrolls/generate/route.ts": () => import("./payrolls/generate/route"),
  "./payrolls/report/route.ts": () => import("./payrolls/report/route"),
  "./payrolls/[id]/route.ts": () => import("./payrolls/[id]/route"),
  "./payrolls/[id]/payment/route.ts": () =>
    import("./payrolls/[id]/payment/route"),
  "./payroll-settings/route.ts": () => import("./payroll-settings/route"),
  "./audit/events/route.ts": () => import("./audit/events/route"),
  "./payroll-settings/[userId]/route.ts": () =>
    import("./payroll-settings/[userId]/route"),
  "./commissions/route.ts": () => import("./commissions/route"),
  "./branches/[id]/route.ts": () => import("./branches/[id]/route"),
  "./expenses/route.ts": () => import("./expenses/route"),
  "./expenses/[id]/route.ts": () => import("./expenses/[id]/route"),
  "./purchases/[id]/route.ts": () => import("./purchases/[id]/route"),
  "./purchases/[id]/receive/route.ts": () =>
    import("./purchases/[id]/receive/route"),
  "./vehicles/[id]/operators/route.ts": () =>
    import("./vehicles/[id]/operators/route"),
  "./users/[id]/toggle-status/route.ts": () =>
    import("./users/[id]/toggle-status/route"),
  "./attendances/summary/route.ts": () => import("./attendances/summary/route"),
  "./sales/[id]/installation/route.ts": () =>
    import("./sales/[id]/installation/route"),
  "./auth/force-refresh/route.ts": () => import("./auth/force-refresh/route"),
  "./health-prod/route.ts": () => import("./health-prod/route"),
  "./products/[id]/route.ts": () => import("./products/[id]/route"),
  "./settings/pricing/route.ts": () => import("./settings/pricing/route"),
};
const paths = [
  "./sales/route.ts",
  "./sales/[id]/route.ts",
  "./permissions/route.ts",
  "./clients/route.ts",
  "./clients/[id]/route.ts",
  "./clients/[id]/profile/route.ts",
  "./suppliers/route.ts",
  "./suppliers/[id]/route.ts",
  "./roles/[id]/route.ts",
  "./roles/[id]/toggle-status/route.ts",
  "./payrolls/route.ts",
  "./payrolls/calculate/route.ts",
  "./payrolls/calculate-from-attendance/route.ts",
  "./payrolls/export/route.ts",
  "./payrolls/generate/route.ts",
  "./payrolls/report/route.ts",
  "./payrolls/[id]/route.ts",
  "./payrolls/[id]/payment/route.ts",
  "./payroll-settings/route.ts",
  "./audit/events/route.ts",
  "./payroll-settings/[userId]/route.ts",
  "./commissions/route.ts",
  "./branches/[id]/route.ts",
  "./expenses/route.ts",
  "./expenses/[id]/route.ts",
  "./purchases/[id]/route.ts",
  "./purchases/[id]/receive/route.ts",
  "./vehicles/[id]/operators/route.ts",
  "./users/[id]/toggle-status/route.ts",
  "./attendances/summary/route.ts",
  "./sales/[id]/installation/route.ts",
  "./auth/force-refresh/route.ts",
  "./health-prod/route.ts",
  "./products/[id]/route.ts",
  "./settings/pricing/route.ts",
];
type Handler = (
  request: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> },
) => Promise<Response>;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue(null);
  mocks.user.mockResolvedValue({
    id: "staff",
    status: "active",
    role: { name: "staff", status: "active", permissions: [] },
  });
});

describe("internal API security boundaries", () => {
  for (const path of paths) {
    it(`${path} blocks anonymous callers before executing handlers`, async () => {
      const handlers = (await loaders[path]()) as Record<string, Handler>;
      for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
        if (!handlers[method]) continue;
        const response = await handlers[method](
          new NextRequest("http://localhost/api/audit", {
            method,
            ...(method !== "GET" ? { body: "{}" } : {}),
          }),
          { params: Promise.resolve({ id: "audit", userId: "audit" }) },
        );
        expect(response.status, `${path} ${method}`).toBe(401);
      }
      expect(mocks.user).not.toHaveBeenCalled();
    });
    if (path === "./settings/pricing/route.ts") continue; // GET is an authenticated dependency of product forms.
    it(`${path} blocks authenticated callers without the required permission`, async () => {
      mocks.auth.mockResolvedValue({ user: { id: "staff" } });
      const handlers = (await loaders[path]()) as Record<string, Handler>;
      for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
        if (!handlers[method]) continue;
        const response = await handlers[method](
          new NextRequest("http://localhost/api/audit", {
            method,
            ...(method !== "GET" ? { body: "{}" } : {}),
          }),
          { params: Promise.resolve({ id: "audit", userId: "audit" }) },
        );
        expect(response.status, `${path} ${method}`).toBe(403);
      }
    });
  }
  it("storefront settings require a session and edits require permission", async () => {
    const { GET, PATCH } = await import("./settings/storefront/route");
    expect(
      (await GET(new NextRequest("http://localhost/api/settings/storefront")))
        .status,
    ).toBe(401);
    expect(
      (
        await PATCH(
          new NextRequest("http://localhost/api/settings/storefront", {
            method: "PATCH",
            body: "{}",
          }),
        )
      ).status,
    ).toBe(401);
    mocks.auth.mockResolvedValue({ user: { id: "staff" } });
    expect(
      (
        await PATCH(
          new NextRequest("http://localhost/api/settings/storefront", {
            method: "PATCH",
            body: "{}",
          }),
        )
      ).status,
    ).toBe(403);
    expect(mocks.settings).not.toHaveBeenCalled();
  });
  it("retires password resets based solely on email/CI", async () => {
    const { POST } = await import("./auth/reset-password-ci/route");
    expect((await POST()).status).toBe(410);
    expect(mocks.user).not.toHaveBeenCalled();
  });
});
