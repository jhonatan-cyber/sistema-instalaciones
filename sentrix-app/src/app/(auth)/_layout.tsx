import { Redirect, Stack } from "expo-router"
import { LoadingScreen } from "../../components/loading-screen"
import { useAuth } from "../../auth/auth-provider"
import { useTheme } from "../../theme-provider"

export default function AuthLayout() {
  const { user, isLoading } = useAuth()
  const { colors } = useTheme()
  if (isLoading) return <LoadingScreen />
  if (user) return <Redirect href="/dashboard" />

  return (
    <Stack
      screenOptions={{
        animation: "fade",
        contentStyle: { backgroundColor: colors.background },
        headerShown: false,
      }}
    />
  )
}