import { useMemo, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppSelect } from "../../components/app-select"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppTextInput } from "../../components/app-text-input"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { OptionSelector } from "../../components/option-selector"
import { ScreenHeader } from "../../components/screen-header"
import { SectionHeading } from "../../components/section-heading"
import { SkeletonList } from "../../components/skeleton-loader"
import { useAppToast } from "../../components/app-toast"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileBranch, MobileManagedUser, MobileRole, MobileUserInput, MobileUserManagementPermissions } from "../../types/mobile"

type UserDraft = {
  ci: string
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  password: string
  roleId: string
  branchId: string
}

type PendingUserAction = { user: MobileManagedUser; action: "delete" | "toggle" }

const statusFilters = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
]

function emptyDraft(): UserDraft {
  return {
    ci: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    roleId: "",
    branchId: "none",
  }
}

function isActive(user: MobileManagedUser) {
  return user.status !== "inactive"
}

function userInitials(user: MobileManagedUser) {
  return `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toLocaleUpperCase()
}

function validateDraft(draft: UserDraft, editing: boolean): string | null {
  if (!draft.ci.trim()) return "El CI es requerido."
  if (!draft.firstName.trim()) return "El nombre es requerido."
  if (!draft.lastName.trim()) return "El apellido es requerido."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) return "Ingresa un correo válido."
  if (!editing && !draft.roleId) return "Selecciona un rol para el nuevo usuario."
  if (editing && draft.password && !/^(?=.*[A-Za-z])(?=.*\d).{10,}$/.test(draft.password)) {
    return "La contraseña debe tener 10 caracteres como mínimo, con letras y números."
  }
  return null
}

export function UsersView({
  users,
  roles,
  branches,
  currentUserId,
  permissions,
  isConnected,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
  onSave,
  onSetStatus,
  onDelete,
}: {
  users: MobileManagedUser[]
  roles: MobileRole[]
  branches: MobileBranch[]
  currentUserId: string | null
  permissions: MobileUserManagementPermissions | null
  isConnected: boolean
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onRefresh: () => void
  onSave: (userId: string | null, input: MobileUserInput) => Promise<MobileManagedUser>
  onSetStatus: (userId: string, status: "active" | "inactive") => Promise<MobileManagedUser>
  onDelete: (userId: string) => Promise<void>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<MobileManagedUser | null>(null)
  const [draft, setDraft] = useState<UserDraft>(emptyDraft)
  const [pendingAction, setPendingAction] = useState<PendingUserAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)

  const visibleUsers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return users.filter((user) => {
      const matchesStatus = statusFilter === "all" || (statusFilter === "active") === isActive(user)
      const matchesSearch = !term || [user.firstName, user.lastName, user.email, user.ci, user.role, user.branch?.name]
        .some((value) => value?.toLocaleLowerCase().includes(term))
      return matchesStatus && matchesSearch
    })
  }, [search, statusFilter, users])

  function openForm(user: MobileManagedUser | null) {
    setEditingUser(user)
    setDraft(user ? {
      ci: user.ci,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone ?? "",
      address: user.address ?? "",
      password: "",
      roleId: user.roleId ?? "",
      branchId: user.branchId ?? "none",
    } : emptyDraft())
    setFormError(null)
    setIsFormOpen(true)
  }

  async function saveUser() {
    const validationError = validateDraft(draft, Boolean(editingUser))
    if (validationError) {
      setFormError(validationError)
      return
    }

    setIsWorking(true)
    setFormError(null)
    const input: MobileUserInput = {
      ci: draft.ci.trim(),
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      email: draft.email.trim().toLocaleLowerCase(),
      phone: draft.phone.trim() || null,
      address: draft.address.trim() || null,
      roleId: draft.roleId && draft.roleId !== "none" ? draft.roleId : null,
      branchId: draft.branchId !== "none" ? draft.branchId : null,
    }
    if (draft.password.trim()) input.password = draft.password.trim()

    try {
      await onSave(editingUser?.id ?? null, input)
      setIsFormOpen(false)
      showToast(editingUser ? "Usuario actualizado." : "Usuario creado.", "success")
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar el usuario.")
    } finally {
      setIsWorking(false)
    }
  }

  async function confirmAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setConfirmationError(null)
    try {
      if (pendingAction.action === "delete") {
        await onDelete(pendingAction.user.id)
        showToast("Usuario eliminado.", "success")
      } else {
        await onSetStatus(pendingAction.user.id, isActive(pendingAction.user) ? "inactive" : "active")
        showToast("Estado del usuario actualizado.", "success")
      }
      setPendingAction(null)
    } catch (actionError) {
      setConfirmationError(actionError instanceof Error ? actionError.message : "No se pudo completar la acción.")
    } finally {
      setIsWorking(false)
    }
  }

  const roleOptions = [
    { value: "none", label: "Sin rol" },
    ...roles.map((role) => ({
      value: role.id,
      label: `${role.name}${role.status === "inactive" ? " · Inactivo" : ""}`,
    })),
  ]
  if (editingUser?.roleId && !roles.some((role) => role.id === editingUser.roleId)) {
    roleOptions.push({ value: editingUser.roleId, label: editingUser.roleDetails?.name ?? editingUser.role ?? "Rol asignado" })
  }

  const branchOptions = [
    { value: "none", label: "Sin sucursal" },
    ...branches.map((branch) => ({ value: branch.id, label: branch.name })),
  ]
  if (editingUser?.branchId && !branches.some((branch) => branch.id === editingUser.branchId)) {
    branchOptions.push({ value: editingUser.branchId, label: editingUser.branch?.name ?? "Sucursal asignada" })
  }
  const pendingUserActive = pendingAction ? isActive(pendingAction.user) : false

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
        <ScreenHeader title="Usuarios" subtitle="Administra cuentas, roles y sucursales." />
        {!isConnected ? (
          <View style={styles.connectionBanner}>
            <Text style={styles.connectionText}>Sin conexión · la administración requiere acceso al ERP</Text>
          </View>
        ) : null}
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}
        <AppSearchInput
          accessibilityLabel="Buscar usuarios"
          onChangeText={setSearch}
          placeholder="Buscar por nombre, CI, correo o rol"
          value={search}
        />
        <OptionSelector
          accessibilityLabel="Filtrar usuarios por estado"
          onSelect={setStatusFilter}
          options={statusFilters}
          selectedValue={statusFilter}
        />
        <SectionHeading title="Directorio de usuarios" note={`${visibleUsers.length} ${visibleUsers.length === 1 ? "usuario" : "usuarios"}`} />
        {isLoading && users.length === 0 ? <SkeletonList count={4} /> : null}
        {!isLoading && users.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No hay usuarios para mostrar</Text>
            <Text style={styles.emptyMessage}>Verifica tu permiso de lectura o crea una cuenta si tienes autorización.</Text>
          </View>
        ) : null}
        {users.length > 0 && visibleUsers.length === 0 ? (
          <Text style={styles.emptyMessage}>No se encontraron usuarios con esos criterios.</Text>
        ) : null}
        <AppScrollRevealGroup style={styles.userList}>
          {visibleUsers.map((user, index) => {
            const active = isActive(user)
            const actions = []
            if (permissions?.edit) {
              actions.push({ type: "edit" as const, accessibilityLabel: `Editar a ${user.firstName} ${user.lastName}`, disabled: !isConnected, onPress: () => openForm(user) })
              if (user.id !== currentUserId) {
                actions.push({
                  type: "toggle" as const,
                  active,
                  accessibilityLabel: `${active ? "Desactivar" : "Activar"} a ${user.firstName} ${user.lastName}`,
                  disabled: !isConnected,
                  onPress: () => {
                    setConfirmationError(null)
                    setPendingAction({ user, action: "toggle" })
                  },
                })
              }
            }
            if (permissions?.delete && user.id !== currentUserId) {
              actions.push({
                type: "delete" as const,
                accessibilityLabel: `Eliminar a ${user.firstName} ${user.lastName}`,
                disabled: !isConnected,
                onPress: () => {
                  setConfirmationError(null)
                  setPendingAction({ user, action: "delete" })
                },
              })
            }

            return (
              <AppScrollRevealItem index={index} key={user.id}>
                <AppListCard style={styles.userCard}>
                  <View style={styles.cardHeader}>
                    <View style={styles.avatar}><Text style={styles.avatarText}>{userInitials(user)}</Text></View>
                    <View style={styles.identity}>
                      <Text numberOfLines={1} style={styles.userName}>{user.firstName} {user.lastName}</Text>
                      <Text numberOfLines={1} style={styles.userEmail}>{user.email}</Text>
                    </View>
                    <View style={[styles.statusBadge, active ? styles.activeBadge : styles.inactiveBadge]}>
                      <Text style={[styles.statusText, active ? styles.activeText : styles.inactiveText]}>{active ? "Activo" : "Inactivo"}</Text>
                    </View>
                  </View>
                  <View style={styles.details}>
                    <Detail label="CI" value={user.ci} />
                    <Detail label="Rol" value={user.roleDetails?.name ?? user.role ?? "Sin rol"} />
                    <Detail label="Sucursal" value={user.branch?.name ?? "Sin sucursal"} />
                    {user.phone ? <Detail label="Teléfono" value={user.phone} /> : null}
                  </View>
                  <AppRecordActions actions={actions} />
                </AppListCard>
              </AppScrollRevealItem>
            )
          })}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      {permissions?.create ? (
        <AppFab
          accessibilityLabel="Crear usuario"
          disabled={!isConnected}
          onPress={() => openForm(null)}
        />
      ) : null}

      <AppFormSheet
        closeDisabled={isWorking}
        footer={
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void saveUser()}
            submitDisabled={!isConnected}
            submitLabel={editingUser ? "Guardar cambios" : "Crear usuario"}
            submitting={isWorking}
          />
        }
        onClose={() => setIsFormOpen(false)}
        subtitle="Los cambios se aplican directamente en el ERP."
        title={editingUser ? "Editar usuario" : "Nuevo usuario"}
        visible={isFormOpen}
      >
        {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>CI *</Text>
          <AppTextInput autoCapitalize="characters" onChangeText={(value) => setDraft((current) => ({ ...current, ci: value }))} placeholder="Número de documento" value={draft.ci} />
          {!editingUser ? <Text style={styles.helperText}>El CI será la contraseña inicial del usuario.</Text> : null}
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Nombre(s) *</Text>
          <AppTextInput autoCapitalize="words" onChangeText={(value) => setDraft((current) => ({ ...current, firstName: value }))} placeholder="Nombre" value={draft.firstName} />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Apellido(s) *</Text>
          <AppTextInput autoCapitalize="words" onChangeText={(value) => setDraft((current) => ({ ...current, lastName: value }))} placeholder="Apellido" value={draft.lastName} />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Correo electrónico *</Text>
          <AppTextInput autoCapitalize="none" keyboardType="email-address" onChangeText={(value) => setDraft((current) => ({ ...current, email: value }))} placeholder="usuario@empresa.com" value={draft.email} />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Teléfono</Text>
          <AppTextInput keyboardType="phone-pad" onChangeText={(value) => setDraft((current) => ({ ...current, phone: value }))} placeholder="Teléfono" value={draft.phone} />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Dirección</Text>
          <AppTextInput onChangeText={(value) => setDraft((current) => ({ ...current, address: value }))} placeholder="Zona, calle y número" value={draft.address} />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Rol {editingUser ? "" : "*"}</Text>
          {roles.length ? (
            <AppSelect
              accessibilityLabel="Asignar rol"
              label="Rol"
              onSelect={(value) => setDraft((current) => ({ ...current, roleId: value === "none" ? "" : value }))}
              options={roleOptions}
              showLabel={false}
              selectedValue={draft.roleId || (editingUser ? "none" : null)}
            />
          ) : (
            <Text style={styles.helperText}>No se pudieron cargar roles. Comprueba el permiso de lectura de Roles.</Text>
          )}
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Sucursal</Text>
          <AppSelect
            accessibilityLabel="Asignar sucursal"
            label="Sucursal"
            onSelect={(value) => setDraft((current) => ({ ...current, branchId: value }))}
            options={branchOptions}
            showLabel={false}
            selectedValue={draft.branchId}
          />
        </View>
        {editingUser ? (
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Contraseña (opcional)</Text>
            <AppTextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(value) => setDraft((current) => ({ ...current, password: value }))}
              placeholder="Déjala vacía para no cambiarla"
              secureTextEntry
              value={draft.password}
            />
            <Text style={styles.helperText}>Si la cambias, se cerrarán las sesiones activas de esta cuenta.</Text>
          </View>
        ) : null}
      </AppFormSheet>

      <ConfirmActionDialog
        confirmLabel={pendingAction?.action === "delete" ? "Eliminar usuario" : pendingUserActive ? "Desactivar" : "Activar"}
        confirmVariant={pendingAction?.action === "delete" ? "danger" : "primary"}
        description={pendingAction?.action === "delete"
          ? `Se eliminará la cuenta de ${pendingAction.user.firstName} ${pendingAction.user.lastName} y los datos asociados según las reglas del ERP. Esta acción no se puede deshacer.`
          : `¿Quieres ${pendingUserActive ? "desactivar" : "activar"} la cuenta de ${pendingAction?.user.firstName ?? "este usuario"}? El usuario deberá iniciar sesión nuevamente después del cambio.`}
        errorMessage={confirmationError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmAction()}
        open={Boolean(pendingAction)}
        title={pendingAction?.action === "delete" ? "Eliminar usuario" : "Cambiar estado"}
      />
    </SafeAreaView>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles)
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.detailValue}>{value}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { gap: 14, paddingHorizontal: 20 },
    connectionBanner: { backgroundColor: colors.surfaceRaised, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11 },
    connectionText: { color: colors.warning, fontSize: 11, lineHeight: 16 },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    userList: { gap: 12 },
    userCard: { gap: 14, padding: 14 },
    cardHeader: { alignItems: "center", flexDirection: "row", gap: 11 },
    avatar: { alignItems: "center", backgroundColor: colors.accentSurface, borderRadius: 24, height: 46, justifyContent: "center", width: 46 },
    avatarText: { color: colors.accentInk, fontSize: 14, fontWeight: "700" },
    identity: { flex: 1, gap: 4, minWidth: 0 },
    userName: { color: colors.text, fontSize: 14, fontWeight: "700" },
    userEmail: { color: colors.muted, fontSize: 11 },
    statusBadge: { borderRadius: 9999, paddingHorizontal: 9, paddingVertical: 5 },
    activeBadge: { backgroundColor: colors.accentSurface },
    inactiveBadge: { backgroundColor: colors.surfaceRaised },
    statusText: { fontSize: 10, fontWeight: "600" },
    activeText: { color: colors.accentInk },
    inactiveText: { color: colors.muted },
    details: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 8, paddingTop: 12 },
    detailRow: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    detailLabel: { color: colors.muted, fontSize: 10 },
    detailValue: { color: colors.text, flex: 1, fontSize: 11, textAlign: "right" },
    emptyState: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 8, padding: 20 },
    emptyTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    field: { gap: 8, marginBottom: 14 },
    fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    helperText: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  })
}