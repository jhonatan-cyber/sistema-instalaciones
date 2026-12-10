import { useMemo, useState } from "react"
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
import { AppFormSheet } from "../../components/app-form-sheet"
import { AppListCard } from "../../components/app-list-card"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { useAppToast } from "../../components/app-toast"
import { ScreenHeader } from "../../components/screen-header"
import { SkeletonList } from "../../components/skeleton-loader"
import { ROLE_PERMISSION_ACTION_LABELS, ROLE_PERMISSION_GROUPS } from "../roles/role-permissions"
import {
  arePermissionsEqual,
  canEditRolePermissions,
  getAllPermissionIds,
  isAdministratorRoleName,
  toggleModulePermissions,
} from "./permission-matrix"
import type { MobilePermissionsConfiguration, MobileRole } from "../../types/mobile"
import { useTheme, useThemeStyles } from "../../theme-provider"

type PermissionAccess = { view: boolean; edit: boolean }

export function PermissionsView({
  access,
  configuration,
  error,
  isLoading,
  isLoadingRolePermissions,
  isRefreshing,
  isSaving,
  onRefresh,
  onSave,
  onSelectRole,
  onTogglePermission,
  permissions,
  roles,
  savedPermissions,
  selectedRole,
}: {
  access: PermissionAccess
  configuration: MobilePermissionsConfiguration | null
  error: string | null
  isLoading: boolean
  isLoadingRolePermissions: boolean
  isRefreshing: boolean
  isSaving: boolean
  onRefresh: () => void
  onSave: () => void
  onSelectRole: (roleName: string) => void
  onTogglePermission: (permission: string) => void
  permissions: string[]
  roles: MobileRole[]
  savedPermissions: string[]
  selectedRole: MobileRole | null
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [isRolePickerOpen, setIsRolePickerOpen] = useState(false)
  const moduleIds = useMemo(() => configuration?.modules ?? [], [configuration])
  const moduleActions = useMemo(() => configuration?.moduleActions ?? {}, [configuration])
  const availablePermissions = useMemo(
    () => getAllPermissionIds(moduleIds, moduleActions),
    [moduleActions, moduleIds],
  )
  const isAdministratorSelected = isAdministratorRoleName(selectedRole?.name)
  const visiblePermissions = isAdministratorSelected ? availablePermissions : permissions
  const isDirty = !isAdministratorSelected && !arePermissionsEqual(permissions, savedPermissions)
  const canEditSelectedRole = canEditRolePermissions(access, selectedRole?.name ?? null)
  const controlsDisabled = !canEditSelectedRole || isSaving || isLoadingRolePermissions
  const formattedRoleName = selectedRole ? displayRoleName(selectedRole.name) : "Seleccionar rol"

  function toggleModule(moduleId: string) {
    const actions = moduleActions[moduleId] ?? []
    const nextPermissions = toggleModulePermissions(permissions, moduleId, actions)
    onReplacePermissions(nextPermissions)
  }

  function onReplacePermissions(nextPermissions: string[]) {
    const currentPermissions = new Set(permissions)
    const nextPermissionSet = new Set(nextPermissions)
    for (const permission of permissions) {
      if (!nextPermissionSet.has(permission)) onTogglePermission(permission)
    }
    for (const permission of nextPermissions) {
      if (!currentPermissions.has(permission)) onTogglePermission(permission)
    }
  }

  return (
    <SafeAreaView edges={["left", "right"]} style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={<RefreshControl colors={[colors.accent]} onRefresh={onRefresh} refreshing={isRefreshing} tintColor={colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Permisos granulares" subtitle="Gestiona los permisos de acceso detallados para cada rol del sistema." />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}

        {isLoading && !configuration ? <SkeletonList count={4} /> : null}
        {!isLoading && roles.length === 0 && !error ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No hay roles disponibles</Text>
            <Text style={styles.emptyMessage}>Crea un rol antes de asignar permisos.</Text>
          </AppListCard>
        ) : null}

        {roles.length > 0 ? (
          <>
            <AppButton
              accessibilityLabel={selectedRole ? `Rol seleccionado: ${formattedRoleName}. Cambiar rol` : "Seleccionar rol"}
              onPress={() => setIsRolePickerOpen(true)}
              style={styles.rolePickerButton}
              variant="secondary"
            >
              <Text numberOfLines={1} style={styles.rolePickerLabel}>{formattedRoleName}</Text>
              <AppChevron direction="down" tintColor={colors.accent} />
            </AppButton>

            {isAdministratorSelected ? (
              <Text style={styles.readOnlyMessage}>El rol Administrador tiene acceso completo y no se puede modificar.</Text>
            ) : !access.edit ? (
              <Text style={styles.readOnlyMessage}>Tienes acceso de solo lectura a esta matriz.</Text>
            ) : null}
            {isLoadingRolePermissions ? <Text style={styles.loadingMessage}>Cargando permisos del rol…</Text> : null}

            {selectedRole && configuration && !isLoadingRolePermissions ? moduleIds.map((moduleId) => {
              const actions = moduleActions[moduleId] ?? []
              if (actions.length === 0) return null
              return (
                <PermissionModuleCard
                  actions={actions}
                  disabled={controlsDisabled}
                  key={moduleId}
                  moduleId={moduleId}
                  onToggleModule={() => toggleModule(moduleId)}
                  onTogglePermission={onTogglePermission}
                  permissions={visiblePermissions}
                />
              )
            }) : null}

            {selectedRole ? (
              <AppButton
                accessibilityLabel="Guardar cambios de permisos"
                accessibilityState={{ busy: isSaving, disabled: !canEditSelectedRole || !isDirty || isSaving || isLoadingRolePermissions }}
                disabled={!canEditSelectedRole || !isDirty || isSaving || isLoadingRolePermissions}
                onPress={() => {
                  onSave()
                  if (isDirty) showToast("Guardando cambios de permisos…", "info", 1800)
                }}
                style={styles.saveButton}
              >
                {isSaving ? <ActivityIndicator color={colors.accentText} /> : <Text style={styles.primaryButtonLabel}>{isDirty ? "Guardar cambios" : "Sin cambios"}</Text>}
              </AppButton>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <AppFormSheet
        footer={(
          <AppButton onPress={() => setIsRolePickerOpen(false)} variant="secondary" style={styles.closePickerButton}>
            <Text style={styles.secondaryButtonLabel}>Cerrar</Text>
          </AppButton>
        )}
        onClose={() => setIsRolePickerOpen(false)}
        subtitle="Elige el rol cuya matriz de acceso deseas administrar."
        title="Seleccionar rol"
        visible={isRolePickerOpen}
      >
        <View style={styles.roleOptions}>
          {roles.map((role) => {
            const isSelected = role.name === selectedRole?.name
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                key={role.id}
                onPress={() => {
                  onSelectRole(role.name)
                  setIsRolePickerOpen(false)
                }}
              >
                <AppListCard style={[styles.roleOptionCard, isSelected && styles.roleOptionSelected]}>
                  <Text style={styles.roleOptionName}>{displayRoleName(role.name)}</Text>
                  <Text style={styles.roleOptionDescription}>{role.description || "Sin descripción"}</Text>
                </AppListCard>
              </Pressable>
            )
          })}
        </View>
      </AppFormSheet>
    </SafeAreaView>
  )
}

function PermissionModuleCard({
  actions,
  disabled,
  moduleId,
  onToggleModule,
  onTogglePermission,
  permissions,
}: {
  actions: string[]
  disabled: boolean
  moduleId: string
  onToggleModule: () => void
  onTogglePermission: (permission: string) => void
  permissions: string[]
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const [expanded, setExpanded] = useState(false)
  const module = ROLE_PERMISSION_GROUPS.find(({ id }) => id === moduleId)
  const selectedCount = actions.filter((action) => permissions.includes(`${moduleId}:${action}`)).length
  const allSelected = selectedCount === actions.length

  return (
    <AppListCard style={styles.moduleCard}>
      <View style={styles.moduleHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((current) => !current)}
          style={styles.moduleExpandButton}
        >
          <View style={styles.moduleTitleCopy}>
            <Text style={styles.moduleTitle}>{module?.label ?? displayRoleName(moduleId.replaceAll("_", " "))}</Text>
            <Text style={styles.moduleCount}>{selectedCount}/{actions.length} seleccionados</Text>
          </View>
          <AppChevron direction={expanded ? "up" : "down"} tintColor={colors.accent} />
        </Pressable>
        <Switch
          accessibilityLabel={`${allSelected ? "Quitar" : "Asignar"} todos los permisos de ${module?.label ?? moduleId}`}
          disabled={disabled}
          onValueChange={onToggleModule}
          thumbColor={allSelected ? colors.accent : undefined}
          trackColor={{ false: colors.border, true: colors.accentSurface }}
          value={allSelected}
        />
      </View>
      {expanded ? (
        <View style={styles.moduleActions}>
          {actions.map((action) => {
            const permission = `${moduleId}:${action}`
            const selected = permissions.includes(permission)
            const label = ROLE_PERMISSION_ACTION_LABELS[action as keyof typeof ROLE_PERMISSION_ACTION_LABELS] ?? action
            return (
              <View key={permission} style={styles.permissionRow}>
                <Text style={styles.permissionLabel}>{label}</Text>
                <Switch
                  accessibilityLabel={`${label} · ${module?.label ?? moduleId}`}
                  disabled={disabled}
                  onValueChange={() => onTogglePermission(permission)}
                  thumbColor={selected ? colors.accent : undefined}
                  trackColor={{ false: colors.border, true: colors.accentSurface }}
                  value={selected}
                />
              </View>
            )
          })}
        </View>
      ) : null}
    </AppListCard>
  )
}

function displayRoleName(name: string) {
  return name.split(/\s+/).map((part) => part ? `${part[0].toLocaleUpperCase()}${part.slice(1)}` : part).join(" ")
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1 },
    content: { gap: 12, paddingHorizontal: 20 },
    errorMessage: { backgroundColor: colors.surfaceRaised, borderRadius: 12, color: colors.danger, fontSize: 12, lineHeight: 18, padding: 12 },
    emptyCard: { alignItems: "center", gap: 8, padding: 20 },
    emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    rolePickerButton: { flexDirection: "row", gap: 12, justifyContent: "space-between", width: "100%" },
    rolePickerLabel: { color: colors.text, flex: 1, fontSize: 13, fontWeight: "600", textAlign: "left" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    primaryButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    readOnlyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    loadingMessage: { color: colors.muted, fontSize: 12, paddingVertical: 8 },
    moduleCard: { overflow: "hidden" },
    moduleHeader: { alignItems: "center", flexDirection: "row", gap: 10, paddingHorizontal: 12, paddingVertical: 6 },
    moduleExpandButton: { alignItems: "center", flex: 1, flexDirection: "row", gap: 8, minHeight: 48 },
    moduleTitleCopy: { flex: 1, gap: 3, minWidth: 0 },
    moduleTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
    moduleCount: { color: colors.muted, fontSize: 11 },
    moduleActions: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14 },
    permissionRow: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", minHeight: 52 },
    permissionLabel: { color: colors.text, flex: 1, fontSize: 12, paddingRight: 12 },
    saveButton: { marginTop: 4, width: "100%" },
    closePickerButton: { width: "100%" },
    roleOptions: { gap: 10 },
    roleOptionCard: { gap: 5, padding: 12 },
    roleOptionSelected: { borderColor: colors.accent, borderWidth: 2 },
    roleOptionName: { color: colors.text, fontSize: 13, fontWeight: "700" },
    roleOptionDescription: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  })
}