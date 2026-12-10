import { useEffect, useRef, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { RolesView } from "../../features/roles/roles-view"
import {
  createRole,
  deleteRole,
  getRole,
  getRoles,
  toggleRoleStatus,
  updateRole,
} from "../../lib/mobile-api"
import type { MobileRole, MobileRoleInput } from "../../types/mobile"

function sortRoles(roles: MobileRole[]) {
  return [...roles].sort((left, right) => left.name.localeCompare(right.name, "es", { sensitivity: "base" }))
}

export default function RolesScreen() {
  const { token, user } = useAuth()
  const [roles, setRoles] = useState<MobileRole[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [loadedForIdentity, setLoadedForIdentity] = useState<string | null>(null)
  const requestVersion = useRef(0)
  const identity = user?.id ?? token

  useEffect(() => {
    if (!token) return

    let active = true
    const version = ++requestVersion.current

    void getRoles(token)
      .then(({ data }) => {
        if (!active) return
        setRoles(sortRoles(data))
        setLoadedForIdentity(identity)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los roles.")
      })
      .finally(() => {
        if (!active || version !== requestVersion.current) return
        setIsLoading(false)
        setIsRefreshing(false)
      })

    return () => {
      active = false
      requestVersion.current += 1
    }
  }, [identity, refreshVersion, token])

  async function saveRole(roleId: string | null, input: MobileRoleInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar roles.")
    const role = roleId
      ? await updateRole(token, roleId, input)
      : await createRole(token, input)
    setRoles((current) => sortRoles([role, ...current.filter(({ id }) => id !== role.id)]))
    return role
  }

  async function getRoleDetails(roleId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para consultar el rol.")
    return getRole(token, roleId)
  }

  async function changeRoleStatus(roleId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para cambiar el estado del rol.")
    const { role } = await toggleRoleStatus(token, roleId)
    setRoles((current) => current.map((item) => item.id === roleId ? role : item))
    return role
  }

  async function removeRole(roleId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para eliminar roles.")
    const result = await deleteRole(token, roleId)
    setRoles((current) => current.filter((role) => role.id !== roleId))
    return result
  }

  function refreshRoles() {
    if (!token) return
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }

  return (
    <RolesView
      error={error ?? (!token ? "Inicia sesión con conexión para administrar roles." : null)}
      isLoading={Boolean(token) && isLoading}
      isRefreshing={Boolean(token) && isRefreshing}
      onDelete={removeRole}
      onGetDetails={getRoleDetails}
      onRefresh={refreshRoles}
      onSave={saveRole}
      onToggleStatus={changeRoleStatus}
      roles={token && loadedForIdentity === identity ? roles : []}
      userRole={token ? user?.role ?? null : null}
    />
  )
}