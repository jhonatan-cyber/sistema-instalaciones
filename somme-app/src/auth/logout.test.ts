import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { logoutOfflineSafe } from "./logout.ts"

describe("offline-safe logout", () => {
  it("preserves a re-entry session when remote revocation fails due to network", async () => {
    let localSessionCleared = false
    let authStateCleared = false
    let offlineSessionPreserved = false
    let offlineSessionCleared = false
    let offlineSessionWasShown = false
    let offlineSessionWasHidden = false
    let remoteRevocationAttempted = false

    await logoutOfflineSafe({
      token: "token-1",
      preserveOfflineSession: async () => {
        offlineSessionPreserved = true
      },
      clearLocalSession: async () => {
        localSessionCleared = true
      },
      clearOfflineSession: async () => {
        offlineSessionCleared = true
      },
      clearAuthState: () => {
        authStateCleared = true
      },
      onOfflineSessionPreserved: () => {
        offlineSessionWasShown = true
      },
      onOfflineSessionCleared: () => {
        offlineSessionWasHidden = true
      },
      isNetworkError: (error) => error instanceof Error && error.message === "offline",
      revokeRemoteSession: async () => {
        assert.equal(localSessionCleared, true)
        remoteRevocationAttempted = true
        throw new Error("offline")
      },
    })

    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.equal(localSessionCleared, true)
    assert.equal(authStateCleared, true)
    assert.equal(offlineSessionPreserved, true)
    assert.equal(offlineSessionCleared, false)
    assert.equal(offlineSessionWasShown, true)
    assert.equal(offlineSessionWasHidden, false)
    assert.equal(remoteRevocationAttempted, true)
  })

  it("removes a re-entry session when the server confirms revocation", async () => {
    let offlineSessionCleared = false
    let offlineSessionWasHidden = false

    await logoutOfflineSafe({
      token: "token-1",
      preserveOfflineSession: async () => undefined,
      clearLocalSession: async () => undefined,
      clearOfflineSession: async () => {
        offlineSessionCleared = true
      },
      clearAuthState: () => undefined,
      onOfflineSessionPreserved: () => undefined,
      onOfflineSessionCleared: () => {
        offlineSessionWasHidden = true
      },
      isNetworkError: () => false,
      revokeRemoteSession: async () => ({ success: true }),
    })

    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.equal(offlineSessionCleared, true)
    assert.equal(offlineSessionWasHidden, true)
  })

  it("removes a re-entry session when revocation fails for a non-network reason", async () => {
    let offlineSessionCleared = false

    await logoutOfflineSafe({
      token: "token-1",
      preserveOfflineSession: async () => undefined,
      clearLocalSession: async () => undefined,
      clearOfflineSession: async () => {
        offlineSessionCleared = true
      },
      clearAuthState: () => undefined,
      onOfflineSessionPreserved: () => undefined,
      onOfflineSessionCleared: () => undefined,
      isNetworkError: () => false,
      revokeRemoteSession: async () => {
        throw new Error("server error")
      },
    })

    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.equal(offlineSessionCleared, true)
  })
})