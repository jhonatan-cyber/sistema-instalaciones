import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_USER_SETTINGS, UserNotFoundError } from "../../domain/user";
import {
  PrismaGetUserSettingsRepository,
  PrismaResetUserSettingsRepository,
  PrismaUpdateUserSettingsRepository,
} from "./prisma-user-settings-repository";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  update: vi.fn(),
  activityLogCreate: vi.fn(),
  transaction: vi.fn(),
  transactionFindUnique: vi.fn(),
  transactionUpdate: vi.fn(),
  transactionActivityLogCreate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.findUnique, update: mocks.update },
    activityLog: { create: mocks.activityLogCreate },
    $transaction: mocks.transaction,
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.transaction.mockImplementation((callback) =>
    callback({
      user: {
        findUnique: mocks.transactionFindUnique,
        update: mocks.transactionUpdate,
      },
      activityLog: { create: mocks.transactionActivityLogCreate },
    }),
  );
});

describe("Prisma user settings repositories", () => {
  it("merges stored preferences with defaults", async () => {
    mocks.findUnique.mockResolvedValue({
      id: "user-1",
      privacySettings: { theme: "dark", showEmail: false },
      languageSettings: JSON.stringify({ language: "es" }),
    });

    const settings = await new PrismaGetUserSettingsRepository().getSettings(
      "user-1",
    );

    expect(settings.appearance).toMatchObject({
      theme: "dark",
      compactMode: DEFAULT_USER_SETTINGS.appearance.compactMode,
    });
    expect(settings.privacy.showEmail).toBe(false);
    expect(settings.languageRegion.language).toBe("es");
    expect(settings.notifications).toMatchObject(
      DEFAULT_USER_SETTINGS.notifications,
    );
  });

  it("merges updates, persists them and logs the updated sections", async () => {
    mocks.findUnique
      .mockResolvedValueOnce({
        privacySettings: { showEmail: true, highContrast: true },
        languageSettings: { language: "en" },
      })
      .mockResolvedValueOnce({
        privacySettings: {
          showEmail: false,
          highContrast: true,
          theme: "dark",
        },
        languageSettings: { language: "es" },
      });

    const settings =
      await new PrismaUpdateUserSettingsRepository().updateSettings("user-1", {
        privacy: { showEmail: false },
        appearance: { theme: "dark" },
        languageRegion: { language: "es" },
      });

    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: {
        privacySettings: {
          showEmail: false,
          highContrast: true,
          theme: "dark",
        },
        languageSettings: { language: "es" },
      },
    });
    expect(settings.privacy.showEmail).toBe(false);
    expect(mocks.activityLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        action: "SETTINGS_UPDATED",
        metadata: expect.stringContaining('"updatedFields"'),
      }),
    });
  });

  it("resets settings and records the reset inside the same transaction", async () => {
    mocks.transactionFindUnique.mockResolvedValue({ id: "user-1" });

    const settings =
      await new PrismaResetUserSettingsRepository().resetSettings("user-1");

    expect(settings).toEqual(DEFAULT_USER_SETTINGS);
    expect(mocks.transactionUpdate).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { privacySettings: undefined, languageSettings: undefined },
    });
    expect(mocks.transactionActivityLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        action: "SETTINGS_RESET",
      }),
    });
    expect(mocks.activityLogCreate).not.toHaveBeenCalled();
  });

  it("rejects missing users without writing settings", async () => {
    mocks.findUnique.mockResolvedValue(null);

    await expect(
      new PrismaGetUserSettingsRepository().getSettings("missing-user"),
    ).rejects.toBeInstanceOf(UserNotFoundError);

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.activityLogCreate).not.toHaveBeenCalled();
  });
});
