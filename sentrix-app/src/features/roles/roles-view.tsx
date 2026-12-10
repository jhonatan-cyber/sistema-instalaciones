import { useMemo, useState } from "react"
import { Pressable, StyleSheet, Switch, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppChevron } from "../../components/app-chevron"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { OptionSelector } from "../../components/option-selector"
import { ScreenHeader } from "../../components/screen-header"
import { SectionHeading } from "../../components/section-heading"
import { SkeletonList } from "../../components/skeleton-loader"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileRole, MobileRoleDeleteResult, MobileRoleInput } from "../../types/mobile"
import {
  getRoleManagementAccess,
  getRolePermissionLabel,
  ROLE_PERMISSION_ACTION_LABELS,
  ROLE_PERMISSION_GROUPS,
  ROLE_PERMISSION_OPTIONS,
} from "./role-permissions"

type RoleDraft = { name: string; description: string; permissions: string[] }
type PendingRoleAction = { role: MobileRole; action: "delete" | "toggle" }

const statusFilters = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
]

function emptyDraft(): RoleDraft {
  return { name: "", description: "", permissions: [] }
}

function isRoleActive(role: MobileRole) {
  return role.status !== "inactive"
}

function roleUserCount(role: MobileRole) {
  return role.userCount ?? role._count?.users ?? 0
}

function isBuiltInRole(role: MobileRole) {
  const name = role.name.trim().toLocaleLowerCase()
  return name === "admin" || name === "administrador"
}

function displayRoleName(name: string) {
  return name.split(/\s+/).map((part) => part ? `${part[0].toLocaleUpperCase()}${part.slice(1)}` : part).join(" ")
}

function formatRoleDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Fecha no disponible"
  return date.toLocaleDateString("es-BO", { year: "numeric", month: "short", day: "numeric" })
}

function groupPermissions(permissions: string[]) {
  const groups = new Map<string, { label: string; permissions: string[] }>()

  for (const permission of permissions) {
    const [moduleId] = permission.split(":")
    const module = ROLE_PERMISSION_GROUPS.find(({ id }) => id === moduleId)
    const label = module?.label ?? "Otros permisos"
    const key = module?.id ?? "other"
    const group = groups.get(key) ?? { label, permissions: [] }
    group.permissions.push(permission)
    groups.set(key, group)
  }

  return [...groups.values()]
}

export function RolesView({
  roles,
  userRole,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
  onGetDetails,
  onSave,
  onToggleStatus,
  onDelete,
}: {
  roles: MobileRole[]
  userRole: string | null
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onRefresh: () => void
  onGetDetails: (roleId: string) => Promise<MobileRole>
  onSave: (roleId: string | null, input: MobileRoleInput) => Promise<MobileRole>
  onToggleStatus: (roleId: string) => Promise<MobileRole>
  onDelete: (roleId: string) => Promise<MobileRoleDeleteResult>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const access = getRoleManagementAccess(roles, userRole)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [collapsedPermissionGroups, setCollapsedPermissionGroups] = useState<string[]>([])
  const [editingRole, setEditingRole] = useState<MobileRole | null>(null)
  const [draft, setDraft] = useState<RoleDraft>(emptyDraft)
  const [formError, setFormError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [pendingAction, setPendingAction] = useState<PendingRoleAction | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)
  const [detailsRole, setDetailsRole] = useState<MobileRole | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)

  const visibleRoles = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return roles.filter((role) => {
      const matchesSearch = !term || [role.name, role.description]
        .some((value) => value?.toLocaleLowerCase().includes(term))
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? isRoleActive(role) : !isRoleActive(role))
      return matchesSearch && matchesStatus
    })
  }, [roles, search, statusFilter])

  const activeCount = roles.filter(isRoleActive).length
  const assignedUserCount = roles.reduce((total, role) => total + roleUserCount(role), 0)
  const confirmationLabel = pendingAction === null
    ? "Confirmar"
    : pendingAction.action === "delete"
      ? "Eliminar rol"
      : isRoleActive(pendingAction.role) ? "Desactivar" : "Activar"
  const confirmationTitle = pendingAction === null
    ? "Confirmar acción"
    : pendingAction.action === "delete"
      ? "¿Eliminar rol?"
      : `¿${isRoleActive(pendingAction.role) ? "Desactivar" : "Activar"} rol?`
  const confirmationDescription = pendingAction === null
    ? ""
    : pendingAction.action === "delete"
      ? roleUserCount(pendingAction.role) > 0
        ? `El rol tiene ${roleUserCount(pendingAction.role)} usuario(s) asignado(s). Al eliminarlo, el backend desactivará esas cuentas.`
        : `Esta acción no se puede deshacer. Se eliminará el rol ${pendingAction.role.name}.`
      : `Se ${isRoleActive(pendingAction.role) ? "desactivará" : "activará"} el rol ${pendingAction.role.name}.`

  function openForm(role: MobileRole | null) {
    setEditingRole(role)
    setCollapsedPermissionGroups([])
    setDraft(role ? {
      name: displayRoleName(role.name),
      description: role.description ?? "",
      permissions: role.permissions ?? [],
    } : emptyDraft())
    setFormError(null)
    setIsFormOpen(true)
  }

  function togglePermission(permission: string) {
    setDraft((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((value) => value !== permission)
        : [...current.permissions, permission],
    }))
  }

  async function saveRole() {
    const name = draft.name.trim()
    if (name.length < 2) {
      setFormError("El nombre debe tener al menos 2 caracteres.")
      return
    }
    if (name.length > 50) {
      setFormError("El nombre no puede superar los 50 caracteres.")
      return
    }
    if (draft.description.trim().length > 200) {
      setFormError("La descripción no puede superar los 200 caracteres.")
      return
    }
    if (draft.permissions.length === 0) {
      setFormError("Selecciona al menos un permiso para este rol.")
      return
    }

    setIsWorking(true)
    setFormError(null)
    const input: MobileRoleInput = {
      name,
      description: draft.description.trim() || null,
      permissions: draft.permissions,
    }

    try {
      await onSave(editingRole?.id ?? null, input)
      showToast(editingRole ? "Rol actualizado correctamente." : "Rol creado correctamente.", "success")
      setIsFormOpen(false)
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar el rol.")
    } finally {
      setIsWorking(false)
    }
  }

  async function openDetails(role: MobileRole) {
    setDetailsRole(role)
    setDetailsError(null)
    setIsDetailsOpen(true)
    setIsLoadingDetails(true)

    try {
      setDetailsRole(await onGetDetails(role.id))
    } catch (detailsLoadError) {
      setDetailsError(detailsLoadError instanceof Error ? detailsLoadError.message : "No se pudieron cargar los detalles del rol.")
    } finally {
      setIsLoadingDetails(false)
    }
  }

  function requestAction(role: MobileRole, action: PendingRoleAction["action"]) {
    setConfirmationError(null)
    setPendingAction({ role, action })
  }

  async function confirmAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setConfirmationError(null)

    try {
      if (pendingAction.action === "delete") {
        const result = await onDelete(pendingAction.role.id)
        showToast(result.affectedUsers > 0
          ? `Rol eliminado; ${result.affectedUsers} usuario(s) fueron desactivados.`
          : "Rol eliminado correctamente.", "success")
      } else {
        const updatedRole = await onToggleStatus(pendingAction.role.id)
        showToast(`Rol ${isRoleActive(updatedRole) ? "activado" : "desactivado"} correctamente.`, "success")
      }
      setPendingAction(null)
    } catch (actionError) {
      setConfirmationError(actionError instanceof Error ? actionError.message : "No se pudo completar la acción.")
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Roles" subtitle="Administra los perfiles y permisos de acceso del equipo." />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}

        <View style={styles.summaryGrid}>
          <SummaryMetric label="Total de roles" value={String(roles.length)} styles={styles} />
          <SummaryMetric label="Activos" value={String(activeCount)} styles={styles} />
          <SummaryMetric label="Usuarios asignados" value={String(assignedUserCount)} styles={styles} />
        </View>

        <AppSearchInput
          accessibilityLabel="Buscar roles"
          onChangeText={setSearch}
          placeholder="Buscar por nombre o descripción"
          returnKeyType="search"
          value={search}
        />
        <OptionSelector
          accessibilityLabel="Filtrar roles por estado"
          centered
          onSelect={setStatusFilter}
          options={statusFilters}
          selectedValue={statusFilter}
        />

        {isLoading && roles.length === 0 ? <SkeletonList count={3} /> : null}
        {!isLoading && !error && roles.length === 0 ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Aún no hay roles</Text>
            <Text style={styles.emptyMessage}>
              {access.create ? "Crea el primer rol para definir permisos del equipo." : "No hay roles disponibles para mostrar."}
            </Text>
          </AppListCard>
        ) : null}
        {!isLoading && roles.length > 0 && visibleRoles.length === 0 ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No se encontraron roles</Text>
            <Text style={styles.emptyMessage}>Prueba con otra búsqueda o estado.</Text>
          </AppListCard>
        ) : null}

        <AppScrollRevealGroup style={styles.roleList}>
          {visibleRoles.map((role, index) => {
            const active = isRoleActive(role)
            const actions = [
              ...(access.edit ? [{
                type: "edit" as const,
                accessibilityLabel: `Editar rol ${role.name}`,
                onPress: () => openForm(role),
              }, {
                type: "toggle" as const,
                accessibilityLabel: `${active ? "Desactivar" : "Activar"} rol ${role.name}`,
                active,
                onPress: () => requestAction(role, "toggle"),
              }] : []),
              ...(access.delete ? [{
                type: "delete" as const,
                accessibilityLabel: `Eliminar rol ${role.name}`,
                disabled: isBuiltInRole(role),
                onPress: () => requestAction(role, "delete"),
              }] : []),
            ]

            return (
              <AppScrollRevealItem index={index} key={role.id}>
                <AppListCard style={styles.roleCard}>
                  <View style={styles.roleHeading}>
                    <View style={styles.roleCopy}>
                      <Text numberOfLines={1} style={styles.roleName}>{displayRoleName(role.name)}</Text>
                      <Text style={styles.userCount}>
                        {roleUserCount(role)} {roleUserCount(role) === 1 ? "usuario asignado" : "usuarios asignados"}
                      </Text>
                    </View>
                    <Text style={[styles.statusBadge, active ? styles.activeBadge : styles.inactiveBadge]}>
                      {active ? "Activo" : "Inactivo"}
                    </Text>
                  </View>
                  {role.description ? <Text numberOfLines={2} style={styles.description}>{role.description}</Text> : null}
                  <View style={styles.roleMeta}>
                    <Text style={styles.metaText}>
                      {role.permissions.length} {role.permissions.length === 1 ? "permiso asignado" : "permisos asignados"}
                    </Text>
                    <Text style={styles.metaText}>{formatRoleDate(role.createdAt)}</Text>
                  </View>
                  <View style={styles.actionsRow}>
                    <AppIconButton
                      accessibilityLabel={`Ver detalles del rol ${role.name}`}
                      iconName={{ ios: "eye", android: "visibility", web: "visibility" }}
                      onPress={() => void openDetails(role)}
                      tone="purple"
                    />
                    <AppRecordActions actions={actions} />
                  </View>
                </AppListCard>
              </AppScrollRevealItem>
            )
          })}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      {access.create ? (
        <AppFab accessibilityLabel="Crear rol" onPress={() => openForm(null)} />
      ) : null}

      <AppFormSheet
        closeDisabled={isWorking}
        footer={
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void saveRole()}
            submitDisabled={draft.permissions.length === 0}
            submitLabel={editingRole ? "Guardar cambios" : "Crear rol"}
            submitting={isWorking}
          />
        }
        onClose={() => setIsFormOpen(false)}
        subtitle="Asigna los permisos que tendrá este perfil en el sistema."
        title={editingRole ? "Editar rol" : "Nuevo rol"}
        visible={isFormOpen}
      >
        <Text style={styles.fieldLabel}>Nombre del rol</Text>
        <AppTextInput
          autoCapitalize="words"
          maxLength={50}
          onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
          placeholder="Ej.: Vendedor, Supervisor"
          value={draft.name}
        />
        <Text style={styles.fieldHint}>Nombre único de hasta 50 caracteres.</Text>

        <Text style={styles.fieldLabel}>Descripción</Text>
        <AppTextInput
          maxLength={200}
          multiline
          numberOfLines={3}
          onChangeText={(description) => setDraft((current) => ({ ...current, description }))}
          placeholder="Describe las funciones y responsabilidades de este rol."
          style={styles.descriptionInput}
          value={draft.description}
        />

        <SectionHeading
          title="Permisos"
          note={`${draft.permissions.length} seleccionados · ${ROLE_PERMISSION_OPTIONS.length} disponibles`}
        />
        {ROLE_PERMISSION_GROUPS.map((module) => {
          const isCollapsed = collapsedPermissionGroups.includes(module.id)
          const selectedCount = module.actions.filter((action) => draft.permissions.includes(`${module.id}:${action}`)).length

          return (
            <View key={module.id} style={styles.permissionGroup}>
              <Pressable
                accessibilityHint={isCollapsed ? "Expande los permisos del módulo." : "Contrae los permisos del módulo."}
                accessibilityLabel={`${module.label}. ${selectedCount} de ${module.actions.length} permisos seleccionados.`}
                accessibilityRole="button"
                accessibilityState={{ expanded: !isCollapsed }}
                onPress={() => setCollapsedPermissionGroups((current) => (
                  isCollapsed ? current.filter((id) => id !== module.id) : [...current, module.id]
                ))}
                style={({ pressed }) => [styles.permissionGroupHeader, pressed && styles.permissionGroupHeaderPressed]}
              >
                <View style={styles.permissionGroupHeading}>
                  <Text style={styles.permissionGroupTitle}>{module.label}</Text>
                  <Text style={styles.permissionGroupCount}>{selectedCount}/{module.actions.length} seleccionados</Text>
                </View>
                <AppChevron direction={isCollapsed ? "down" : "up"} tintColor={colors.accent} />
              </Pressable>
              {isCollapsed ? null : module.actions.map((action) => {
                const permission = `${module.id}:${action}`
                const selected = draft.permissions.includes(permission)

                return (
                  <View key={permission} style={styles.permissionRow}>
                    <Text style={styles.permissionLabel}>{ROLE_PERMISSION_ACTION_LABELS[action]}</Text>
                    <Switch
                      accessibilityLabel={getRolePermissionLabel(permission)}
                      onValueChange={() => togglePermission(permission)}
                      thumbColor={selected ? colors.accent : undefined}
                      trackColor={{ false: colors.border, true: colors.accentSurface }}
                      value={selected}
                    />
                  </View>
                )
              })}
            </View>
          )
        })}
        {formError ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{formError}</Text> : null}
      </AppFormSheet>

      <AppFormSheet
        footer={
          <AppFormActions
            cancelLabel="Cerrar"
            onCancel={() => setIsDetailsOpen(false)}
            onSubmit={() => setIsDetailsOpen(false)}
            submitLabel="Listo"
          />
        }
        onClose={() => setIsDetailsOpen(false)}
        subtitle="Información y permisos asignados."
        title={detailsRole ? displayRoleName(detailsRole.name) : "Detalle del rol"}
        visible={isDetailsOpen}
      >
        {detailsError ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{detailsError}</Text> : null}
        {isLoadingDetails ? <Text style={styles.detailsLoading}>Cargando detalles…</Text> : null}
        {detailsRole ? (
          <>
            <View style={styles.detailsInfo}>
              <View style={styles.detailsSummaryRow}>
                <DetailField inline label="Estado" value={isRoleActive(detailsRole) ? "Activo" : "Inactivo"} styles={styles} />
                <DetailField inline label="Creado" value={formatRoleDate(detailsRole.createdAt)} styles={styles} />
                <DetailField inline label="Usuarios asignados" value={String(roleUserCount(detailsRole))} styles={styles} />
              </View>
              <DetailField label="Descripción" value={detailsRole.description || "Sin descripción"} styles={styles} />
            </View>
            <SectionHeading title="Permisos asignados" note={`${detailsRole.permissions.length} en total`} />
            {detailsRole.permissions.length === 0 ? (
              <Text style={styles.emptyMessage}>Este rol no tiene permisos asignados.</Text>
            ) : groupPermissions(detailsRole.permissions).map((group) => (
              <View key={group.label} style={styles.detailsPermissionGroup}>
                <Text style={styles.permissionGroupTitle}>{group.label}</Text>
                <View style={styles.permissionChips}>
                  {group.permissions.map((permission) => {
                    const action = permission.split(":")[1]
                    const label = action && Object.hasOwn(ROLE_PERMISSION_ACTION_LABELS, action)
                      ? ROLE_PERMISSION_ACTION_LABELS[action as keyof typeof ROLE_PERMISSION_ACTION_LABELS]
                      : getRolePermissionLabel(permission)
                    return <Text key={permission} style={styles.permissionChip}>{label}</Text>
                  })}
                </View>
              </View>
            ))}
          </>
        ) : null}
      </AppFormSheet>

      <ConfirmActionDialog
        cancelLabel="Cancelar"
        confirmLabel={confirmationLabel}
        confirmVariant={pendingAction?.action === "delete" ? "danger" : "primary"}
        description={confirmationDescription}
        errorMessage={confirmationError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmAction()}
        open={pendingAction !== null}
        title={confirmationTitle}
      />
    </SafeAreaView>
  )
}

function SummaryMetric({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.summaryMetric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function DetailField({ label, value, styles, inline = false }: { label: string; value: string; styles: ReturnType<typeof createStyles>; inline?: boolean }) {
  return (
    <View style={inline ? [styles.detailField, styles.detailFieldInline] : styles.detailField}>
      <Text numberOfLines={inline ? 1 : undefined} style={inline ? [styles.metricLabel, styles.detailInlineLabel] : styles.metricLabel}>{label}</Text>
      <Text numberOfLines={inline ? 1 : undefined} style={inline ? [styles.detailValue, styles.detailInlineValue] : styles.detailValue}>{value}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { flexGrow: 1, gap: 14, paddingHorizontal: 20 },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    summaryMetric: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flex: 1, gap: 5, minWidth: 92, padding: 12 },
    metricLabel: { color: colors.muted, fontSize: 10, fontWeight: "500" },
    metricValue: { color: colors.text, fontSize: 17, fontWeight: "700" },
    emptyCard: { alignItems: "center", gap: 8, padding: 22 },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" },
    emptyMessage: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" },
    roleList: { gap: 12 },
    roleCard: { gap: 12, padding: 16 },
    roleHeading: { alignItems: "flex-start", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    roleCopy: { flex: 1, gap: 5, minWidth: 0 },
    roleName: { color: colors.text, fontSize: 16, fontWeight: "700" },
    userCount: { color: colors.muted, fontSize: 11 },
    statusBadge: { borderRadius: 9999, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6 },
    activeBadge: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    inactiveBadge: { backgroundColor: colors.surfaceRaised, color: colors.muted },
    description: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    roleMeta: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
    metaText: { color: colors.muted, fontSize: 10 },
    actionsRow: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "flex-start" },
    fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "600", marginBottom: 8, marginTop: 6 },
    fieldHint: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: -2 },
    descriptionInput: { minHeight: 92, paddingTop: 13, textAlignVertical: "top" },
    permissionGroup: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginBottom: 10, paddingHorizontal: 14, paddingVertical: 6 },
    permissionGroupHeader: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between", minHeight: 48 },
    permissionGroupHeaderPressed: { opacity: 0.7 },
    permissionGroupHeading: { flex: 1, gap: 3, minWidth: 0 },
    permissionGroupTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
    permissionGroupCount: { color: colors.muted, fontSize: 10 },
    permissionRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", minHeight: 46 },
    permissionLabel: { color: colors.muted, flex: 1, fontSize: 12, paddingVertical: 10 },
    detailsLoading: { color: colors.muted, fontSize: 12, paddingVertical: 20, textAlign: "center" },
    detailsInfo: { gap: 12, paddingVertical: 6 },
    detailsSummaryRow: { flexDirection: "row", gap: 8 },
    detailField: { gap: 4 },
    detailFieldInline: { flex: 1, minWidth: 0 },
    detailValue: { color: colors.text, fontSize: 13, lineHeight: 18 },
    detailInlineLabel: { fontSize: 9 },
    detailInlineValue: { fontSize: 11 },
    detailsPermissionGroup: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 8, paddingTop: 12 },
    permissionChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    permissionChip: { backgroundColor: colors.surfaceRaised, borderRadius: 9999, color: colors.muted, fontSize: 10, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 6 },
  })
}