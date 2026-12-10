import { useMemo, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { OptionSelector } from "../../components/option-selector"
import { SkeletonList } from "../../components/skeleton-loader"
import { ScreenHeader } from "../../components/screen-header"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileBranch, MobileBranchInput, MobileBranchPermissions } from "../../types/mobile"

export type BranchSyncState = MobileBranch & {
  syncStatus?: "pending" | "syncing" | "conflict" | "rejected"
  pendingAction?: "create" | "update" | "set-active" | "delete"
}

type BranchSubmission = { queued: boolean }
type BranchFormValues = Omit<MobileBranchInput, "id">
type PendingBranchAction = { branch: BranchSyncState; action: "delete" | "toggle" }

const branchTypes = [
  { value: "branch", label: "Sucursal" },
  { value: "warehouse", label: "Almacén" },
]

function emptyForm(): BranchFormValues {
  return { name: "", address: "", phone: "", email: "", type: "branch" }
}

function operationStatus(branch: BranchSyncState) {
  if (branch.syncStatus === "conflict") return "Requiere revisión"
  if (branch.syncStatus === "rejected") return "Sincronización rechazada"
  if (branch.syncStatus === "syncing") return "Sincronizando"
  if (branch.pendingAction === "delete") return "Eliminación pendiente"
  if (branch.syncStatus === "pending") return "Pendiente de sincronizar"
  return null
}

export function BranchesView({
  branches,
  permissions,
  isConnected,
  isLoading,
  isRefreshing,
  error,
  actionError,
  onRefresh,
  onSave,
  onToggleActive,
  onDelete,
}: {
  branches: BranchSyncState[]
  permissions: MobileBranchPermissions | null
  isConnected: boolean
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  actionError: string | null
  onRefresh: () => void
  onSave: (branchId: string | null, input: BranchFormValues) => Promise<BranchSubmission>
  onToggleActive: (branchId: string, active: boolean) => Promise<BranchSubmission>
  onDelete: (branchId: string) => Promise<BranchSubmission>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [search, setSearch] = useState("")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState<BranchSyncState | null>(null)
  const [draft, setDraft] = useState<BranchFormValues>(emptyForm)
  const [pendingAction, setPendingAction] = useState<PendingBranchAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)

  const visibleBranches = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    if (!term) return branches
    return branches.filter((branch) =>
      [branch.name, branch.address, branch.phone, branch.email]
        .some((value) => value?.toLocaleLowerCase().includes(term)),
    )
  }, [branches, search])

  function openForm(branch: BranchSyncState | null) {
    setEditingBranch(branch)
    setDraft(branch ? {
      name: branch.name,
      address: branch.address ?? "",
      phone: branch.phone ?? "",
      email: branch.email ?? "",
      type: branch.type === "warehouse" ? "warehouse" : "branch",
    } : emptyForm())
    setFormError(null)
    setIsFormOpen(true)
  }

  async function saveBranch() {
    if (draft.name.trim().length < 3) {
      setFormError("El nombre debe tener al menos 3 caracteres.")
      return
    }
    setIsWorking(true)
    setFormError(null)
    try {
      const result = await onSave(editingBranch?.id ?? null, {
        ...draft,
        name: draft.name.trim(),
        address: draft.address?.trim() || null,
        phone: draft.phone?.trim() || null,
        email: draft.email?.trim() || null,
      })
      showToast(result.queued
        ? "Guardado en este dispositivo; se sincronizará al recuperar la conexión."
        : "Sucursal guardada correctamente.", result.queued ? "info" : "success")
      setIsFormOpen(false)
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar la sucursal.")
    } finally {
      setIsWorking(false)
    }
  }

  function requestAction(branch: BranchSyncState, action: PendingBranchAction["action"]) {
    setConfirmationError(null)
    setPendingAction({ branch, action })
  }

  async function confirmAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setConfirmationError(null)
    try {
      const result = pendingAction.action === "delete"
        ? await onDelete(pendingAction.branch.id)
        : await onToggleActive(pendingAction.branch.id, !pendingAction.branch.active)
      showToast(
        result.queued
          ? pendingAction.action === "delete"
            ? "La eliminación quedó pendiente de sincronización."
            : "El cambio de estado quedó pendiente de sincronización."
          : pendingAction.action === "delete"
            ? "Sucursal eliminada."
            : "Estado de la sucursal actualizado.",
        result.queued ? "info" : "success",
      )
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
        <ScreenHeader title="Sucursales" subtitle="Consulta y administra sucursales y almacenes." />
        {!isConnected ? (
          <View style={styles.connectionBanner}>
            <View style={[styles.connectionDot, styles.disconnected]} />
            <Text style={styles.connectionText}>Sin conexión · se usan datos locales</Text>
          </View>
        ) : null}
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}
        {actionError ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{actionError}</Text> : null}
        <AppTextInput
          accessibilityLabel="Buscar sucursales"
          autoCapitalize="none"
          onChangeText={setSearch}
          placeholder="Buscar por nombre, dirección o contacto"
          style={styles.searchInput}
          value={search}
        />
        {isLoading && !branches.length ? <SkeletonList count={3} /> : null}
        {!isLoading && !branches.length ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No hay sucursales guardadas</Text>
            <Text style={styles.emptyMessage}>
              {permissions ? "Crea una sucursal cuando tengas permiso." : "Conéctate para cargar sucursales disponibles."}
            </Text>
          </View>
        ) : null}
        {branches.length > 0 && !visibleBranches.length ? (
          <Text style={styles.emptyMessage}>No se encontraron sucursales para esa búsqueda.</Text>
        ) : null}
        <AppScrollRevealGroup style={styles.branchList}>
          {visibleBranches.map((branch, index) => {
            const pendingLabel = operationStatus(branch)
            return (
              <AppScrollRevealItem index={index} key={branch.id}>
                <AppListCard style={styles.branchCard}>
                <View style={styles.branchHeading}>
                  <View style={styles.branchTitleGroup}>
                    <Text numberOfLines={1} style={styles.branchName}>{branch.name}</Text>
                    <Text style={styles.branchType}>{branch.type === "warehouse" ? "Almacén" : "Sucursal"}</Text>
                  </View>
                  <Text style={[styles.activeBadge, branch.active ? styles.active : styles.inactive]}>
                    {branch.active ? "Activa" : "Inactiva"}
                  </Text>
                </View>
                {branch.address ? <Text style={styles.branchDetail}>{branch.address}</Text> : null}
                {branch.phone ? <Text style={styles.branchDetail}>Tel. {branch.phone}</Text> : null}
                {branch.email ? <Text style={styles.branchDetail}>{branch.email}</Text> : null}
                {pendingLabel ? <Text style={styles.pendingLabel}>{pendingLabel}</Text> : null}
                <AppRecordActions
                  actions={[
                    ...(permissions?.edit ? [{
                      type: "edit" as const,
                      accessibilityLabel: `Editar ${branch.name}`,
                      disabled: isWorking,
                      onPress: () => openForm(branch),
                    }] : []),
                    ...(permissions?.edit ? [{
                      type: "toggle" as const,
                      active: branch.active ?? false,
                      accessibilityLabel: `${branch.active ? "Desactivar" : "Activar"} ${branch.name}`,
                      disabled: isWorking,
                      onPress: () => requestAction(branch, "toggle"),
                    }] : []),
                    ...(permissions?.delete ? [{
                      type: "delete" as const,
                      accessibilityLabel: `Eliminar ${branch.name}`,
                      disabled: isWorking,
                      onPress: () => requestAction(branch, "delete"),
                    }] : []),
                  ]}
                  style={styles.actions}
                />
                </AppListCard>
              </AppScrollRevealItem>
            )
          })}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      {permissions?.create ? <AppFab accessibilityLabel="Nueva sucursal" onPress={() => openForm(null)} /> : null}

      <AppFormSheet
        closeDisabled={isWorking}
        footer={(
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void saveBranch()}
            submitting={isWorking}
            submitLabel="Guardar"
          />
        )}
        onClose={() => setIsFormOpen(false)}
        title={editingBranch ? "Editar sucursal" : "Nueva sucursal"}
        visible={isFormOpen}
      >
        <Text style={styles.inputLabel}>Nombre</Text>
        <AppTextInput accessibilityLabel="Nombre de sucursal" autoCapitalize="words" onChangeText={(name) => setDraft((current) => ({ ...current, name }))} placeholder="Nombre de la sucursal" value={draft.name} />
        <Text style={styles.inputLabel}>Tipo</Text>
        <View style={styles.typeOptions}>
          <OptionSelector
            accessibilityLabel="Tipo de sucursal"
            onSelect={(type) => setDraft((current) => ({ ...current, type: type as "branch" | "warehouse" }))}
            options={branchTypes}
            selectedValue={draft.type ?? "branch"}
          />
        </View>
        <Text style={styles.inputLabel}>Dirección</Text>
        <AppTextInput accessibilityLabel="Dirección" onChangeText={(address) => setDraft((current) => ({ ...current, address }))} placeholder="Dirección" value={draft.address ?? ""} />
        <Text style={styles.inputLabel}>Teléfono</Text>
        <AppTextInput accessibilityLabel="Teléfono" keyboardType="phone-pad" onChangeText={(phone) => setDraft((current) => ({ ...current, phone }))} placeholder="Teléfono" value={draft.phone ?? ""} />
        <Text style={styles.inputLabel}>Correo electrónico</Text>
        <AppTextInput accessibilityLabel="Correo electrónico" autoCapitalize="none" keyboardType="email-address" onChangeText={(email) => setDraft((current) => ({ ...current, email }))} placeholder="correo@empresa.com" value={draft.email ?? ""} />
        {formError ? <Text style={styles.errorMessage}>{formError}</Text> : null}
      </AppFormSheet>

      <ConfirmActionDialog
        open={pendingAction !== null}
        title={pendingAction?.action === "delete" ? "Eliminar sucursal" : `${pendingAction?.branch.active ? "Desactivar" : "Activar"} sucursal`}
        description={pendingAction?.action === "delete"
          ? `¿Quieres eliminar ${pendingAction.branch.name}? El ERP puede rechazarlo si existen datos asociados.`
          : `¿Quieres ${pendingAction?.branch.active ? "desactivar" : "activar"} ${pendingAction?.branch.name}?`}
        confirmLabel={isWorking ? "Procesando…" : pendingAction?.action === "delete" ? "Eliminar" : pendingAction?.branch.active ? "Desactivar" : "Activar"}
        confirmVariant={pendingAction?.action === "delete" ? "danger" : "primary"}
        errorMessage={confirmationError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmAction()}
      />
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { gap: 14, paddingHorizontal: 20 },
    connectionBanner: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 12, flexDirection: "row", gap: 9, padding: 12 },
    connectionDot: { borderRadius: 5, height: 9, width: 9 },
    disconnected: { backgroundColor: colors.muted },
    connectionText: { color: colors.muted, flex: 1, fontSize: 11 },
    searchInput: { minHeight: 46 },
    branchList: { gap: 12 },
    branchCard: { gap: 10, padding: 15 },
    branchHeading: { alignItems: "flex-start", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    branchTitleGroup: { flex: 1, gap: 4 },
    branchName: { color: colors.text, fontSize: 16, fontWeight: "700" },
    branchType: { color: colors.muted, fontSize: 11 },
    activeBadge: { borderRadius: 999, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    active: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    inactive: { backgroundColor: colors.surfaceRaised, color: colors.muted },
    branchDetail: { color: colors.muted, fontSize: 12 },
    pendingLabel: { color: colors.accentInk, fontSize: 11, fontWeight: "600" },
    actions: { paddingTop: 2 },
    emptyCard: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 16, gap: 8, padding: 24 },
    emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    emptyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    errorMessage: { backgroundColor: colors.surfaceRaised, borderRadius: 10, color: colors.danger, fontSize: 12, lineHeight: 18, padding: 11 },
    inputLabel: { color: colors.text, fontSize: 12, fontWeight: "600", marginBottom: 7, marginTop: 12 },
    typeOptions: { alignItems: "center" },
  })
}