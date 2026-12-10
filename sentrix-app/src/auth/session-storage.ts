import type { SecureStoreOptions } from "expo-secure-store"

type BrowserStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">

type SecureStorage = {
  isAvailableAsync: () => Promise<boolean>
  getItemAsync: (key: string) => Promise<string | null>
  setItemAsync: (key: string, value: string, options?: SecureStoreOptions) => Promise<void>
  deleteItemAsync: (key: string) => Promise<void>
}

export function createSessionStorage(
  isWeb: boolean,
  secureStorage: SecureStorage,
  getBrowserStorage: () => BrowserStorage | null = () => {
    try {
      return globalThis.localStorage ?? null
    } catch {
      return null
    }
  },
  secureStoreOptions?: SecureStoreOptions,
) {
  const memoryStorage = new Map<string, string>()

  function getStorage() {
    try {
      return getBrowserStorage()
    } catch {
      return null
    }
  }

  function removeLegacyValue(key: string) {
    try {
      getStorage()?.removeItem(key)
    } catch {
      // Session state remains usable in memory if browser storage is restricted.
    }
  }

  return {
    isAvailableAsync: async () => (isWeb ? true : secureStorage.isAvailableAsync()),
    getItemAsync: async (key: string) => {
      if (!isWeb) return secureStorage.getItemAsync(key)

      removeLegacyValue(key)
      return memoryStorage.get(key) ?? null
    },
    setItemAsync: async (key: string, value: string) => {
      if (!isWeb) return secureStorage.setItemAsync(key, value, secureStoreOptions)

      removeLegacyValue(key)
      memoryStorage.set(key, value)
    },
    deleteItemAsync: async (key: string) => {
      if (!isWeb) return secureStorage.deleteItemAsync(key)

      removeLegacyValue(key)
      memoryStorage.delete(key)
    },
  }
}