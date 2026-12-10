import { Redirect, Stack } from "expo-router"
import { StyleSheet } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useAuth } from "../../auth/auth-provider"
import { AppTabBar } from "../../components/app-tab-bar"
import { AppDrawerProvider } from "../../components/app-drawer"
import { AppTopBar } from "../../components/app-top-bar"
import { LoadingScreen } from "../../components/loading-screen"
import { ScreenHeaderProvider } from "../../components/screen-header"
import { SyncStatusBanner } from "../../components/sync-status-banner"
import { useTheme, useThemeStyles } from "../../theme-provider"

export default function AppLayout() {
  const { user, isLoading } = useAuth()
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  if (isLoading) return <LoadingScreen />
  if (!user) return <Redirect href="/login" />

  return (
    <SafeAreaView edges={["top"]} style={[styles.root, { backgroundColor: colors.background }]}>
      <SyncStatusBanner />
      <ScreenHeaderProvider>
        <AppDrawerProvider>
          <AppTopBar />
          <Stack screenOptions={{ headerShown: false }} />
          <AppTabBar />
        </AppDrawerProvider>
      </ScreenHeaderProvider>
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1 },
  })
}