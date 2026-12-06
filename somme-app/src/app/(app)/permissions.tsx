import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { useAppToast } from "../../components/app-toast"
import { PermissionsView } from "../../features/permissions/permissions-view"
import { getPermissionManagementAccess, isAdministratorRoleName } from "../../features/permissions/permission-matrix"
import { getPermissionsConfiguration, getRolePermissions, getRoles, updateRolePermissions } from "../../lib/mobile-api"
import type { MobilePermissionsConfiguration, MobileRole } from "../../types/mobile"

function sortRoles(roles: MobileRole[]) {
  return [...roles].sort((left, right) => left.name.localeCompare(right.name, "es", { sensitivity: "base" }))
}

export default function PermissionsScreen() {
  const { token, user } = useAuth()
  const { showToast } = useAppToast()
  const [roles, setRoles] = useState<MobileRole[]>([])
  const [configuration, setConfiguration] = useState<MobilePermissionsConfiguration | null>(null)
  const [selectedRoleName, setSelectedRoleName] = useState("")
  const [permissions, setPermissions] = useState<string[]>([])
  const [savedPermissions, setSavedPermissions] = useState<string[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorIdentity, setErrorIdentity] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [loadedIdentity, setLoadedIdentity] = useState<string | null>(null)
  const [settledIdentity, setSettledIdentity] = useState<string | null>(null)
  const [settledRolePermissionKey, setSettledRolePermissionKey] = useState<string | null>(null)
  const selectedRoleRef = useRef<string | null>(null)
  const currentIdentity = user?.id ?? token
  const lastIdentityRef = useRef<string | null>(null)
  const loadVersion = useRef(0)
  const rolePermissionVersion = useRef(0)

  useEffect(() => {
    if (!token) return

    if (lastIdentityRef.current !== currentIdentity) {
      lastIdentityRef.current = currentIdentity ?? null
      selectedRoleRef.current = null
    }

    let active = true
    const version = ++loadVersion.current

    void Promise.all([getRoles(token), getPermissionsConfiguration(token)])
      .then(([roleResponse, permissionConfiguration]) => {
        if (!active || version !== loadVersion.current) return
        const nextRoles = sortRoles(roleResponse.data)
        setRoles(nextRoles)
        setConfiguration(permissionConfiguration)
        setLoadedIdentity(currentIdentity ?? null)
        const selectedRole = nextRoles.find(({ name }) => name === selectedRoleRef.current) ?? nextRoles[0]
        if (selectedRole?.name !== selectedRoleRef.current) {
          setPermissions([])
          setSavedPermissions([])
        }
        selectedRoleRef.current = selectedRole?.name ?? null
        setSelectedRoleName(selectedRole?.name ?? "")
        if (!selectedRole) {
          setPermissions([])
          setSavedPermissions([])
        }
      })
      .catch((loadError: unknown) => {
        if (!active || version !== loadVersion.current) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los permisos.")
        setErrorIdentity(currentIdentity ?? null)
      })
      .finally(() => {
        if (!active || version !== loadVersion.current) return
        setSettledIdentity(currentIdentity ?? null)
        setIsRefreshing(false)
      })

    return () => {
      active = false
      loadVersion.current += 1
    }
  }, [currentIdentity, refreshVersion, token])

  const rolePermissionKey = token && selectedRoleName && loadedIdentity === currentIdentity
    ? JSON.stringify([currentIdentity, selectedRoleName, refreshVersion])
    : null

  useEffect(() => {
    if (!token || !selectedRoleName || !rolePermissionKey) return

    let active = true
    const version = ++rolePermissionVersion.current

    void getRolePermissions(token, selectedRoleName)
      .then((response) => {
        if (!active || version !== rolePermissionVersion.current) return
        setPermissions(response.permissions)
        setSavedPermissions(response.permissions)
      })
      .catch((loadError: unknown) => {
        if (!active || version !== rolePermissionVersion.current) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los permisos del rol.")
        setErrorIdentity(currentIdentity ?? null)
      })
      .finally(() => {
        if (!active || version !== rolePermissionVersion.current) return
        setSettledRolePermissionKey(rolePermissionKey)
      })

    return () => {
      active = false
      rolePermissionVersion.current += 1
    }
  }, [currentIdentity, rolePermissionKey, selectedRoleName, token])

  const selectRole = useCallback((roleName: string) => {
    if (roleName !== selectedRoleRef.current) {
      setPermissions([])
      setSavedPermissions([])
      setSettledRolePermissionKey(null)
    }
    selectedRoleRef.current = roleName
    setSelectedRoleName(roleName)
    setError(null)
    setErrorIdentity(null)
  }, [])

  const togglePermission = useCallback((permission: string) => {
    setPermissions((current) => current.includes(permission)
      ? current.filter((value) => value !== permission)
      : [...current, permission])
  }, [])

  async function savePermissions() {
    if (!token || !selectedRoleName) return
    if (isAdministratorRoleName(selectedRoleName)) {
      const message = "El rol Administrador tiene acceso completo y no se puede modificar."
      setError(message)
      setErrorIdentity(currentIdentity ?? null)
      return
    }
    const access = getPermissionManagementAccess(roles, user?.role ?? null)
    if (!access.edit) {
      const message = "No tienes permiso para modificar los permisos de los roles."
      setError(message)
      setErrorIdentity(currentIdentity ?? null)
      return
    }

    setIsSaving(true)
    setError(null)
    setErrorIdentity(null)
    try {
      const result = await updateRolePermissions(token, selectedRoleName, permissions)
      setPermissions(result.permissions)
      setSavedPermissions(result.permissions)
      setRoles((current) => sortRoles(current.map((role) => role.name === selectedRoleName
        ? { ...role, permissions: result.permissions }
        : role)))
      showToast(
        result.synchronizedPermissions.length > 0
          ? `Permisos guardados; ${result.synchronizedPermissions.length} permisos relacionados se sincronizaron.`
          : "Permisos actualizados correctamente.",
        "success",
      )
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "No se pudieron guardar los permisos."
      setError(message)
      setErrorIdentity(currentIdentity ?? null)
      showToast(message, "error")
    } finally {
      setIsSaving(false)
    }
  }

  function refresh() {
    if (!token) return
    setError(null)
    setErrorIdentity(null)
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }

  const hasLoadedCurrentIdentity = Boolean(token) && loadedIdentity === currentIdentity
  const visibleRoles = hasLoadedCurrentIdentity ? roles : []
  const visibleConfiguration = hasLoadedCurrentIdentity ? configuration : null
  const selectedRole = visibleRoles.find(({ name }) => name === selectedRoleName) ?? null
  const access = getPermissionManagementAccess(visibleRoles, user?.role ?? null)
  const isLoading = Boolean(token) && settledIdentity !== currentIdentity
  const isLoadingRolePermissions = Boolean(rolePermissionKey) && settledRolePermissionKey !== rolePermissionKey
  const visibleError = errorIdentity === currentIdentity ? error : null

  return (
    <PermissionsView
      access={access}
      configuration={visibleConfiguration}
      error={visibleError ?? (!token ? "Inicia sesión con conexión para administrar permisos." : null)}
      isLoading={isLoading}
      isLoadingRolePermissions={Boolean(token) && isLoadingRolePermissions}
      isRefreshing={Boolean(token) && isRefreshing}
      isSaving={isSaving}
      onRefresh={refresh}
      onSave={() => void savePermissions()}
      onSelectRole={selectRole}
      onTogglePermission={togglePermission}
      permissions={permissions}
      roles={visibleRoles}
      savedPermissions={savedPermissions}
      selectedRole={selectedRole}
    />
  )
}