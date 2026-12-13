import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRIVACY_SETTINGS,
  normalizePrivacySettings,
} from "./privacy-security-settings-model";

describe("privacy/security settings model", () => {
  it("returns isolated defaults for missing settings", () => {
    const settings = normalizePrivacySettings(null);

    expect(settings).toEqual(DEFAULT_PRIVACY_SETTINGS);
    expect(settings).not.toBe(DEFAULT_PRIVACY_SETTINGS);
  });

  it("merges stored values over defaults without dropping unspecified preferences", () => {
    expect(
      normalizePrivacySettings({
        twoFactorEnabled: true,
        profileVisibility: "private",
      }),
    ).toEqual({
      ...DEFAULT_PRIVACY_SETTINGS,
      twoFactorEnabled: true,
      profileVisibility: "private",
    });
  });
});
