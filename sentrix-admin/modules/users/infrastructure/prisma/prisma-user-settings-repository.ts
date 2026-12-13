import { prisma } from "@/lib/prisma";
import {
  DEFAULT_USER_SETTINGS,
  UserNotFoundError,
  type UserPrivacySettings,
  type UserSettings,
  type UserSettingsUpdate,
} from "../../domain/user";
import type {
  GetUserPrivacySettingsRepository,
  GetUserSettingsRepository,
  ResetUserSettingsRepository,
  UpdateUserPrivacySettingsRepository,
  UpdateUserSettingsRepository,
} from "../../application/ports/user-repository";

function parseStoredSettings<T>(value: unknown): Partial<T> {
  if (!value) return {};

  if (typeof value === "object") {
    return value as Partial<T>;
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Partial<T>;
    } catch {
      return {};
    }
  }

  return {};
}

function mergeUserSettings(
  privacySettings: Partial<UserSettings["privacy"]> = {},
  languageSettings: Partial<UserSettings["languageRegion"]> = {},
): UserSettings {
  return {
    ...DEFAULT_USER_SETTINGS,
    appearance: {
      ...DEFAULT_USER_SETTINGS.appearance,
      ...(privacySettings as Partial<UserSettings["appearance"]>),
    },
    notifications: {
      ...DEFAULT_USER_SETTINGS.notifications,
      ...(privacySettings as Partial<UserSettings["notifications"]>),
    },
    languageRegion: {
      ...DEFAULT_USER_SETTINGS.languageRegion,
      ...languageSettings,
    },
    privacy: { ...DEFAULT_USER_SETTINGS.privacy, ...privacySettings },
  };
}

export class PrismaGetUserSettingsRepository implements GetUserSettingsRepository {
  async getSettings(userId: string): Promise<UserSettings> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        privacySettings: true,
        languageSettings: true,
      },
    });

    if (!user) {
      throw new UserNotFoundError();
    }

    const privacySettings = parseStoredSettings<UserSettings["privacy"]>(
      user.privacySettings,
    );
    const languageSettings = parseStoredSettings<
      UserSettings["languageRegion"]
    >(user.languageSettings);

    return mergeUserSettings(privacySettings, languageSettings);
  }
}

export class PrismaUpdateUserSettingsRepository implements UpdateUserSettingsRepository {
  async updateSettings(
    userId: string,
    settings: UserSettingsUpdate,
  ): Promise<UserSettings> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { privacySettings: true, languageSettings: true },
    });

    if (!user) {
      throw new UserNotFoundError();
    }

    const currentPrivacy = parseStoredSettings<Record<string, unknown>>(
      user.privacySettings,
    );
    const currentLanguage = parseStoredSettings<Record<string, unknown>>(
      user.languageSettings,
    );
    const updatedPrivacy = {
      ...currentPrivacy,
      ...settings.privacy,
      ...settings.appearance,
      ...settings.notifications,
    };
    const updatedLanguage = { ...currentLanguage, ...settings.languageRegion };

    await prisma.user.update({
      where: { id: userId },
      data: {
        privacySettings: updatedPrivacy,
        languageSettings: updatedLanguage,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: "SETTINGS_UPDATED",
        description: "Configuraciones de usuario actualizadas",
        metadata: JSON.stringify({
          updatedFields: Object.keys(settings),
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return new PrismaGetUserSettingsRepository().getSettings(userId);
  }
}

export class PrismaResetUserSettingsRepository implements ResetUserSettingsRepository {
  async resetSettings(userId: string): Promise<UserSettings> {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!existing) {
        throw new UserNotFoundError();
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          privacySettings: undefined,
          languageSettings: undefined,
        },
      });

      await tx.activityLog.create({
        data: {
          userId,
          action: "SETTINGS_RESET",
          description: "Configuraciones restablecidas a valores por defecto",
          metadata: JSON.stringify({
            timestamp: new Date().toISOString(),
          }),
        },
      });
    });

    return DEFAULT_USER_SETTINGS;
  }
}

export class PrismaGetUserPrivacySettingsRepository implements GetUserPrivacySettingsRepository {
  async getPrivacySettings(userId: string): Promise<UserPrivacySettings> {
    const settings = await new PrismaGetUserSettingsRepository().getSettings(
      userId,
    );
    return settings.privacy;
  }
}

export class PrismaUpdateUserPrivacySettingsRepository implements UpdateUserPrivacySettingsRepository {
  async updatePrivacySettings(
    userId: string,
    privacy: Partial<UserPrivacySettings>,
  ): Promise<UserPrivacySettings> {
    const settings =
      await new PrismaUpdateUserSettingsRepository().updateSettings(userId, {
        privacy,
      });
    return settings.privacy;
  }
}
