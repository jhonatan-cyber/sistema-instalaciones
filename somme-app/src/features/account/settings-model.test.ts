import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  defaultMobileNotificationPreferences,
  defaultMobilePrivacySettings,
  normalizeMobileNotificationPreferences,
  normalizeMobilePrivacySettings,
} from "./settings-model"

describe("normalizeMobilePrivacySettings", () => {
  it("uses defaults for absent or invalid settings", () => {
    assert.deepEqual(normalizeMobilePrivacySettings(null), defaultMobilePrivacySettings)
    assert.deepEqual(normalizeMobilePrivacySettings({ profileVisibility: "invalid", sessionTimeout: "30" }), defaultMobilePrivacySettings)
  })

  it("bounds numeric preferences and preserves supported values", () => {
    assert.deepEqual(normalizeMobilePrivacySettings({
      sessionTimeout: 999,
      passwordChangeDays: 15,
      profileVisibility: "private",
      showPhone: true,
      dataRetention: 365.4,
    }), {
      ...defaultMobilePrivacySettings,
      sessionTimeout: 480,
      passwordChangeDays: 30,
      profileVisibility: "private",
      showPhone: true,
      dataRetention: 365,
    })
  })
})

describe("normalizeMobileNotificationPreferences", () => {
  it("preserves supported notification options and fills in invalid values", () => {
    assert.deepEqual(normalizeMobileNotificationPreferences({
      emailEnabled: false,
      emailDigest: "weekly",
      types: { sales: false, system: "enabled" },
    }), {
      ...defaultMobileNotificationPreferences,
      emailEnabled: false,
      emailDigest: "weekly",
      types: { ...defaultMobileNotificationPreferences.types, sales: false },
    })
  })
})