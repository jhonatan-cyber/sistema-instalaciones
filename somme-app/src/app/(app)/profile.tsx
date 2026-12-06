import { useAuth } from "../../auth/auth-provider"
import { ProfileView } from "../../features/account/profile-view"

export default function ProfileScreen() {
  const { user } = useAuth()
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ")

  return (
    <ProfileView
      branchId={user?.branchId || "No asignada"}
      email={user?.email || "No disponible"}
      fullName={fullName || "No disponible"}
      initial={user?.firstName?.[0]?.toUpperCase() || "S"}
      role={user?.role?.replaceAll("_", " ") || "No asignado"}
    />
  )
}