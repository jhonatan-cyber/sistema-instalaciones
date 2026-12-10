import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { AuthProvider } from "../auth/auth-provider"
import { AppToastProvider } from "../components/app-toast"
import { OfflineSyncProvider } from "../lib/offline/sync-provider"
import { ThemeProvider, useTheme } from "../theme-provider"

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppToastProvider>
          <RootNavigation />
        </AppToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}

function RootNavigation() {
  const { colors, mode } = useTheme()

  return (
    <AuthProvider>
      <OfflineSyncProvider>
        <StatusBar style={mode === "dark" ? "light" : "dark"} />
        <Stack
          screenOptions={{
            animation: "fade",
            contentStyle: { backgroundColor: colors.background },
            headerShown: false,
          }}
        />
      </OfflineSyncProvider>
    </AuthProvider>
  )
}