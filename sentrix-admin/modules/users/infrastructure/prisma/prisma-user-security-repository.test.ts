import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserInvalidPasswordError, UserNotFoundError } from "../../domain/user";
import { PrismaChangeUserPasswordRepository } from "./prisma-user-repository";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  compare: vi.fn(),
  hash: vi.fn(),
  transaction: vi.fn(),
  update: vi.fn(),
  revokeSessions: vi.fn(),
  logActivity: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
  default: { compare: mocks.compare, hash: mocks.hash },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.findUnique },
    $transaction: mocks.transaction,
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findUnique.mockResolvedValue({ password: "current-hash" });
  mocks.compare.mockResolvedValue(true);
  mocks.hash.mockResolvedValue("new-hash");
  mocks.transaction.mockImplementation((callback) =>
    callback({
      user: { update: mocks.update },
      userSession: { updateMany: mocks.revokeSessions },
      activityLog: { create: mocks.logActivity },
    }),
  );
});

describe("PrismaChangeUserPasswordRepository", () => {
  it("hashes the replacement and revokes sessions in the audit transaction", async () => {
    await new PrismaChangeUserPasswordRepository().changePassword(
      "user-1",
      "current-password",
      "new-password",
    );

    expect(mocks.compare).toHaveBeenCalledWith(
      "current-password",
      "current-hash",
    );
    expect(mocks.hash).toHaveBeenCalledWith("new-password", 10);
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { password: "new-hash" },
    });
    expect(mocks.revokeSessions).toHaveBeenCalledWith({
      where: { userId: "user-1", isActive: true },
      data: { isActive: false },
    });
    expect(mocks.logActivity).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        action: "PASSWORD_CHANGED",
      }),
    });
  });

  it("does not write credentials when the current password is invalid", async () => {
    mocks.compare.mockResolvedValue(false);

    await expect(
      new PrismaChangeUserPasswordRepository().changePassword(
        "user-1",
        "wrong-password",
        "new-password",
      ),
    ).rejects.toBeInstanceOf(UserInvalidPasswordError);

    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects missing users before checking or changing credentials", async () => {
    mocks.findUnique.mockResolvedValue(null);

    await expect(
      new PrismaChangeUserPasswordRepository().changePassword(
        "missing-user",
        "current-password",
        "new-password",
      ),
    ).rejects.toBeInstanceOf(UserNotFoundError);

    expect(mocks.compare).not.toHaveBeenCalled();
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
