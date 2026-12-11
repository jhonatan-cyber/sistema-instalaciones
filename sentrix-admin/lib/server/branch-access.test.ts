import { beforeEach, describe, expect, it, vi } from "vitest";
import { getBranchScope, requireResourceBranchAccess } from "./branch-access";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  sale: vi.fn(),
  purchase: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.user },
    sale: { findUnique: mocks.sale },
    purchase: { findUnique: mocks.purchase },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.user.mockResolvedValue({
    branchId: "branch-1",
    role: { name: "vendedor" },
  });
  mocks.sale.mockResolvedValue({ branchId: "branch-1" });
  mocks.purchase.mockResolvedValue({ branchId: "branch-2" });
});
describe("branch access", () => {
  it("allows a persisted administrator and staff access to their branch", async () => {
    mocks.user.mockResolvedValueOnce({
      branchId: null,
      role: { name: "admin" },
    });
    await expect(
      getBranchScope({ userId: "admin", userRole: "admin" }),
    ).resolves.toMatchObject({ isAdmin: true, branchId: null });
    expect(mocks.user).toHaveBeenCalledTimes(1);
    await expect(
      requireResourceBranchAccess({ userId: "staff" }, "sale", "sale"),
    ).resolves.toBeUndefined();
  });
  it("uses the persisted role when the caller provides a different role", async () => {
    await expect(
      getBranchScope({ userId: "staff", userRole: "admin" }),
    ).resolves.toMatchObject({ isAdmin: false, branchId: "branch-1" });
    expect(mocks.user).toHaveBeenCalledWith({
      where: { id: "staff" },
      select: { branchId: true, role: { select: { name: true } } },
    });
  });
  it("denies access to another branch", async () => {
    await expect(
      requireResourceBranchAccess({ userId: "staff" }, "purchase", "purchase"),
    ).rejects.toMatchObject({ statusCode: 403 });
  });
  it("denies a staff member with no assigned branch", async () => {
    mocks.user.mockResolvedValue({
      branchId: null,
      role: { name: "vendedor" },
    });
    await expect(getBranchScope({ userId: "staff" })).rejects.toMatchObject({
      statusCode: 403,
    });
  });
  it("does not allow access when verification fails", async () => {
    mocks.user.mockRejectedValue(new Error("Database unavailable"));
    await expect(
      requireResourceBranchAccess({ userId: "staff" }, "sale", "sale"),
    ).rejects.toThrow("Database unavailable");
    expect(mocks.sale).not.toHaveBeenCalled();
  });
  it("reports a missing resource", async () => {
    mocks.sale.mockResolvedValue(null);
    await expect(
      requireResourceBranchAccess({ userId: "staff" }, "sale", "sale"),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
