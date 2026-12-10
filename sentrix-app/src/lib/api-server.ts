import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"
import { applyApiServerOverride } from "./api-client"
import { createApiServerConfig } from "./api-server-config"

const apiServerConfig = createApiServerConfig({
  storage: {
    isAvailableAsync: () => SecureStore.isAvailableAsync(),
    getItemAsync: (key) => SecureStore.getItemAsync(key),
    setItemAsync: (key, value) => SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
  },
  isWeb: Platform.OS === "web",
  applyApiBaseUrl: applyApiServerOverride,
})

export const initializeApiServerConfig = apiServerConfig.initialize
export const saveLocalApiServer = apiServerConfig.save