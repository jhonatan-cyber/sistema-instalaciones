import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import {
  getMobileActiveSessions,
  getMobileNotificationSettings,
  getMobilePrivacySettings,
  restoreMobileDatabaseBackup,
  revokeMobileSession,
  revokeOtherMobileSessions,
  updateMobileNotificationSettings,
  updateMobilePrivacySettings,
} from "../../lib/mobile-api"
import { defaultMobileNotificationPreferences, defaultMobilePrivacySettings } from "./settings-model"

const originalApiUrl = process.env.EXPO_PUBLIC_API_URL
const originalFetch = globalThis.fetch

afterEach(() => {
  if (originalApiUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL
  else process.env.EXPO_PUBLIC_API_URL = originalApiUrl
  globalThis.fetch = originalFetch
})

describe("mobile account settings API", () => {
  it("loads and saves privacy preferences and manages active sessions with the mobile token", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      const responses = [
        { success: true, data: defaultMobilePrivacySettings },
        { success: true, data: defaultMobilePrivacySettings },
        { success: true, data: [{ id: "session-row", sessionId: "session-2", current: false }] },
        { success: true, message: "Sesión cerrada" },
        { success: true, message: "Sesiones actualizadas" },
        { success: true, data: { notifications: defaultMobileNotificationPreferences } },
        { success: true, data: { notifications: defaultMobileNotificationPreferences } },
        { success: true, message: "Base de datos restaurada" },
      ]
      const body = responses[requests.length - 1]
      return { ok: true, status: 200, json: async () => body } as Response
    }

    await getMobilePrivacySettings("mobile-token")
    await updateMobilePrivacySettings("mobile-token", defaultMobilePrivacySettings)
    await getMobileActiveSessions("mobile-token")
    await revokeMobileSession("mobile-token", "other-session")
    await revokeOtherMobileSessions("mobile-token")
    await getMobileNotificationSettings("mobile-token")
    await updateMobileNotificationSettings("mobile-token", defaultMobileNotificationPreferences)
    const backup = new Blob(["backup data"], { type: "application/octet-stream" })
    await restoreMobileDatabaseBackup("mobile-token", backup, "somme-backup.dump", " restore_database ")

    assert.deepEqual(requests.map(({ url, init }) => [new URL(url).pathname, init?.method]), [
      ["/api/users/privacy-settings", undefined],
      ["/api/users/privacy-settings", "PATCH"],
      ["/api/sessions/active", undefined],
      ["/api/sessions/active", "DELETE"],
      ["/api/sessions/active", "POST"],
      ["/api/users/settings", undefined],
      ["/api/users/settings", "PATCH"],
      ["/api/admin/database/restore", "POST"],
    ])
    assert.deepEqual(JSON.parse(String(requests[1].init?.body)), defaultMobilePrivacySettings)
    assert.deepEqual(JSON.parse(String(requests[3].init?.body)), { sessionId: "other-session" })
    assert.deepEqual(JSON.parse(String(requests[6].init?.body)), { notifications: defaultMobileNotificationPreferences })
    const restoreBody = requests[7].init?.body as FormData
    assert.equal(restoreBody.get("confirmationText"), "RESTORE_DATABASE")
    assert.equal((restoreBody.get("backupFile") as File).name, "somme-backup.dump")
    assert.ok(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer mobile-token"))
  })
})