type BrowserStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">

type SecureStorage = {
  isAvailableAsync: () => Promise<boolean>
  getItemAsync: (key: string) => Promise<string | null>
  setItemAsync: (key: string, value: string) => Promise<void>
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
) {
  function getStorage() {
    try {
      return getBrowserStorage()
    } catch {
      return null
    }
  }

  return {
    isAvailableAsync: async () => (isWeb ? Boolean(getStorage()) : secureStorage.isAvailableAsync()),
    getItemAsync: async (key: string) => isWeb
      ? getStorage()?.getItem(key) ?? null
      : secureStorage.getItemAsync(key),
    setItemAsync: async (key: string, value: string) => {
      if (!isWeb) return secureStorage.setItemAsync(key, value)

      const storage = getStorage()
      if (!storage) throw new Error("El almacenamiento del navegador no está disponible.")
      storage.setItem(key, value)
    },
    deleteItemAsync: async (key: string) => {
      if (!isWeb) return secureStorage.deleteItemAsync(key)
      getStorage()?.removeItem(key)
    },
  }
}