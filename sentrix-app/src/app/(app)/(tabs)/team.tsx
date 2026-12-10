import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../../../auth/auth-provider"
import { UsersView } from "../../../features/users/users-view"
import { MobileApiError } from "../../../lib/api-client"
import {
  createUser,
  deleteUser,
  getBranches,
  getRoles,
  getUserManagementData,
  setUserStatus,
  updateUser,
} from "../../../lib/mobile-api"
import { useOfflineSync } from "../../../lib/offline/sync-provider"
import type { MobileBranch, MobileManagedUser, MobileRole, MobileUserInput, MobileUserManagementPermissions } from "../../../types/mobile"

function sortUsers(users: MobileManagedUser[]) {
  return [...users].sort((left, right) =>
    `${left.firstName} ${left.lastName}`.localeCompare(`${right.firstName} ${right.lastName}`, "es", { sensitivity: "base" }),
  )
}

export default function UsersScreen() {
  const { token, user } = useAuth()
  const { isConnected } = useOfflineSync()
  const [users, setUsers] = useState<MobileManagedUser[]>([])
  const [roles, setRoles] = useState<MobileRole[]>([])
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [permissions, setPermissions] = useState<MobileUserManagementPermissions | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const identity = user?.id ?? token

  const reload = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    let active = true
    async function loadUsers() {
      if (!token) {
        setError("Inicia sesión para administrar usuarios.")
        setIsLoading(false)
        setIsRefreshing(false)
        return
      }
      if (!isConnected) {
        setError("La administración de usuarios requiere conexión con el ERP.")
        setIsLoading(false)
        setIsRefreshing(false)
        return
      }

      setIsLoading(true)
      const [managementResult, rolesResult, branchesResult] = await Promise.allSettled([
        getUserManagementData(token),
        getRoles(token),
        getBranches(token),
      ])
      if (!active) return

      if (managementResult.status === "rejected") {
        setError(managementResult.reason instanceof MobileApiError
          ? managementResult.reason.message
          : "No se pudieron cargar los usuarios.")
      } else {
        setUsers(sortUsers(managementResult.value.users))
        setPermissions(managementResult.value.permissions)
        setError(null)
      }
      setRoles(rolesResult.status === "fulfilled" ? rolesResult.value.data : [])
      setBranches(branchesResult.status === "fulfilled" ? branchesResult.value : [])
      setIsLoading(false)
      setIsRefreshing(false)
    }
    void loadUsers()
    return () => {
      active = false
    }
  }, [identity, isConnected, refreshVersion, token])

  async function saveUser(userId: string | null, input: MobileUserInput) {
    if (!token || !isConnected) throw new Error("Conéctate al ERP para guardar cambios de usuarios.")
    const savedUser = userId
      ? await updateUser(token, userId, input)
      : await createUser(token, input)
    setUsers((current) => sortUsers([savedUser, ...current.filter((item) => item.id !== savedUser.id)]))
    return savedUser
  }

  async function changeUserStatus(userId: string, status: "active" | "inactive") {
    if (!token || !isConnected) throw new Error("Conéctate al ERP para cambiar el estado del usuario.")
    const result = await setUserStatus(token, userId, status)
    setUsers((current) => sortUsers(current.map((item) => item.id === userId ? result.user : item)))
    return result.user
  }

  async function removeUser(userId: string) {
    if (!token || !isConnected) throw new Error("Conéctate al ERP para eliminar usuarios.")
    await deleteUser(token, userId)
    setUsers((current) => current.filter((item) => item.id !== userId))
  }

  return (
    <UsersView
      branches={branches}
      currentUserId={user?.id ?? null}
      error={error}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      isConnected={isConnected}
      onDelete={removeUser}
      onRefresh={reload}
      onSave={saveUser}
      onSetStatus={changeUserStatus}
      permissions={permissions}
      roles={roles}
      users={users}
    />
  )
}