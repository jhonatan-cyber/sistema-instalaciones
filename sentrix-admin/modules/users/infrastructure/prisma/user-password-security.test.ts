import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaUpdateUserRepository } from "./prisma-user-repository";

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
  update: vi.fn(),
  revoke: vi.fn(),
  log: vi.fn(),
  hash: vi.fn(),
}));
vi.mock("bcryptjs", () => ({ default: { hash: mocks.hash } }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.find },
    $transaction: (callback: (tx: unknown) => unknown) =>
      callback({
        user: { update: mocks.update },
        userSession: { updateMany: mocks.revoke },
        activityLog: { create: mocks.log },
      }),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.find.mockResolvedValue({ ci: "123", roleId: "role", status: "active" });
  mocks.hash.mockResolvedValue("secure-hash");
  mocks.update.mockResolvedValue({
    id: "user",
    ci: "123",
    firstName: "Test",
    lastName: "User",
    email: "test@example.com",
    status: "active",
    createdAt: new Date(),
    role: null,
    branch: null,
    payrollSettings: null,
  });
});
describe("administrative password recovery", () => {
  it("hashes a new password and revokes active sessions in the same transaction", async () => {
    await new PrismaUpdateUserRepository().update("user", {
      password: "SecurePass123",
    });
    expect(mocks.hash).toHaveBeenCalledWith("SecurePass123", 10);
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ password: "secure-hash" }),
      }),
    );
    expect(mocks.revoke).toHaveBeenCalledWith({
      where: { userId: "user", isActive: true },
      data: { isActive: false },
    });
  });
  it("does not reset credentials when the identity document changes", async () => {
    await new PrismaUpdateUserRepository().update("user", { ci: "456" });
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { ci: "456" } }),
    );
    expect(mocks.revoke).not.toHaveBeenCalled();
  });
  it("never writes an empty password", async () => {
    await new PrismaUpdateUserRepository().update("user", { password: "" });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: {} }),
    );
    expect(mocks.hash).not.toHaveBeenCalled();
  });
});
