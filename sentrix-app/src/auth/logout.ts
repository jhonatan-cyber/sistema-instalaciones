type LogoutDependencies = {
  token: string | null
  preserveOfflineSession: () => Promise<void>
  clearLocalSession: () => Promise<void>
  clearOfflineSession: () => Promise<void>
  clearAuthState: () => void
  onOfflineSessionPreserved: () => void
  onOfflineSessionCleared: () => void
  isNetworkError: (error: unknown) => boolean
  revokeRemoteSession: (token: string) => Promise<unknown>
}

export async function logoutOfflineSafe({
  token,
  preserveOfflineSession,
  clearLocalSession,
  clearOfflineSession,
  clearAuthState,
  onOfflineSessionPreserved,
  onOfflineSessionCleared,
  isNetworkError,
  revokeRemoteSession,
}: LogoutDependencies): Promise<void> {
  let offlineSessionPreserved = false
  if (token) {
    try {
      await preserveOfflineSession()
      offlineSessionPreserved = true
    } catch {
      // Logging out must still work if the offline session cannot be saved.
    }
  }

  try {
    await clearLocalSession()
  } catch (error) {
    if (offlineSessionPreserved) await clearOfflineSession().catch(() => undefined)
    throw error
  }

  clearAuthState()
  if (offlineSessionPreserved) onOfflineSessionPreserved()

  if (token) {
    void Promise.resolve()
      .then(() => revokeRemoteSession(token))
      .then(async () => {
        await clearOfflineSession().catch(() => undefined)
        onOfflineSessionCleared()
      })
      .catch((error: unknown) => {
        if (offlineSessionPreserved && isNetworkError(error)) return
        void clearOfflineSession()
          .catch(() => undefined)
          .finally(onOfflineSessionCleared)
      })
  } else {
    await clearOfflineSession().catch(() => undefined)
    onOfflineSessionCleared()
  }
}