import { Redirect } from "expo-router"
import { LoadingScreen } from "../components/loading-screen"
import { useAuth } from "../auth/auth-provider"

export default function IndexScreen() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  return <Redirect href={user ? "/dashboard" : "/login"} />
}