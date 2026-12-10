import { SymbolView } from "expo-symbols"
import { useMemo, useRef, useState, type ComponentProps } from "react"
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppTextInput } from "../../components/app-text-input"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { ScreenHeader } from "../../components/screen-header"
import { SkeletonList } from "../../components/skeleton-loader"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type {
  MobileSupplier,
  MobileSupplierInput,
  MobileSupplierPermissions,
  MobileSupplierPriceHistoryItem,
} from "../../types/mobile"

type SupplierDraft = {
  name: string
  company: string
  phone: string
  email: string
  address: string
}

type PendingAction =
  | { type: "delete"; supplier: MobileSupplier }
  | { type: "toggle"; supplier: MobileSupplier; active: boolean }

function emptyDraft(): SupplierDraft {
  return { name: "", company: "", phone: "", email: "", address: "" }
}

export function SuppliersView({
  suppliers,
  permissions,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
  onSave,
  onToggleActive,
  onDelete,
  onGetPriceHistory,
}: {
  suppliers: MobileSupplier[]
  permissions: MobileSupplierPermissions | null
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onRefresh: () => void
  onSave: (supplierId: string | null, input: MobileSupplierInput) => Promise<MobileSupplier>
  onToggleActive: (supplierId: string, active: boolean) => Promise<MobileSupplier>
  onDelete: (supplierId: string) => Promise<void>
  onGetPriceHistory: (supplierId: string) => Promise<MobileSupplierPriceHistoryItem[]>
}) {
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [search, setSearch] = useState("")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<MobileSupplier | null>(null)
  const [draft, setDraft] = useState<SupplierDraft>(emptyDraft)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [detailsSupplier, setDetailsSupplier] = useState<MobileSupplier | null>(null)
  const [priceHistory, setPriceHistory] = useState<MobileSupplierPriceHistoryItem[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const historyRequestVersion = useRef(0)

  const visibleSuppliers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return suppliers.filter((supplier) =>
      !term || [supplier.name, supplier.company, supplier.phone, supplier.email, supplier.address]
        .some((value) => value?.toLocaleLowerCase().includes(term))
    )
  }, [search, suppliers])

  function openForm(supplier: MobileSupplier | null) {
    setEditingSupplier(supplier)
    setDraft(supplier ? {
      name: supplier.name,
      company: supplier.company ?? "",
      phone: supplier.phone,
      email: supplier.email ?? "",
      address: supplier.address ?? "",
    } : emptyDraft())
    setFormError(null)
    setIsFormOpen(true)
  }

  async function saveSupplier() {
    const name = draft.name.trim()
    const phone = draft.phone.trim()
    const email = draft.email.trim()
    if (name.length < 3) {
      setFormError("El nombre debe tener al menos 3 caracteres.")
      return
    }
    if (phone.length < 7) {
      setFormError("El teléfono debe tener al menos 7 caracteres.")
      return
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      setFormError("Ingresa un correo electrónico válido.")
      return
    }

    const input: MobileSupplierInput = {
      name,
      company: draft.company.trim() || null,
      phone,
      email: email || null,
      address: draft.address.trim() || null,
    }
    setIsWorking(true)
    setFormError(null)
    try {
      await onSave(editingSupplier?.id ?? null, input)
      setIsFormOpen(false)
      showToast(editingSupplier ? "Proveedor actualizado." : "Proveedor creado.", "success")
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar el proveedor.")
    } finally {
      setIsWorking(false)
    }
  }

  async function openDetails(supplier: MobileSupplier) {
    const requestVersion = ++historyRequestVersion.current
    setDetailsSupplier(supplier)
    setPriceHistory([])
    setHistoryError(null)
    setIsLoadingHistory(true)
    try {
      const history = await onGetPriceHistory(supplier.id)
      if (requestVersion === historyRequestVersion.current) setPriceHistory(history)
    } catch (loadError) {
      if (requestVersion === historyRequestVersion.current) {
        setHistoryError(loadError instanceof Error ? loadError.message : "No se pudo cargar el historial.")
      }
    } finally {
      if (requestVersion === historyRequestVersion.current) setIsLoadingHistory(false)
    }
  }

  function closeDetails() {
    historyRequestVersion.current += 1
    setDetailsSupplier(null)
    setIsLoadingHistory(false)
  }

  async function confirmAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setConfirmationError(null)
    try {
      if (pendingAction.type === "delete") {
        await onDelete(pendingAction.supplier.id)
        showToast("Proveedor eliminado.", "success")
      } else {
        await onToggleActive(pendingAction.supplier.id, pendingAction.active)
        showToast(pendingAction.active ? "Proveedor activado." : "Proveedor desactivado.", "success")
      }
      setPendingAction(null)
    } catch (actionError) {
      setConfirmationError(actionError instanceof Error ? actionError.message : "No se pudo completar la acción.")
    } finally {
      setIsWorking(false)
    }
  }

  const actionConfirmation = pendingAction ? {
    title: pendingAction.type === "delete"
      ? "Eliminar proveedor"
      : pendingAction.active ? "Activar proveedor" : "Desactivar proveedor",
    description: pendingAction.type === "delete"
      ? `¿Eliminar a ${pendingAction.supplier.name}? No se puede eliminar si tiene productos o compras asociadas.`
      : pendingAction.active
        ? `¿Activar a ${pendingAction.supplier.name}?`
        : `¿Desactivar a ${pendingAction.supplier.name}? Podrás volver a activarlo más adelante.`,
    confirmLabel: isWorking
      ? pendingAction.type === "delete" ? "Eliminando…" : pendingAction.active ? "Activando…" : "Desactivando…"
      : pendingAction.type === "delete" ? "Eliminar" : pendingAction.active ? "Activar" : "Desactivar",
    confirmVariant: pendingAction.type === "delete" ? "danger" as const : "primary" as const,
  } : null

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={(
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        )}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Proveedores" subtitle="Gestiona la información de tus proveedores." />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.errorMessage}>{error}</Text> : null}

        <AppSearchInput
          accessibilityLabel="Buscar proveedores"
          onChangeText={setSearch}
          placeholder="Nombre, empresa, teléfono, email o dirección"
          returnKeyType="search"
          value={search}
        />

        {isLoading && suppliers.length === 0 ? <SkeletonList count={3} /> : null}
        {!isLoading && !error && suppliers.length === 0 ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No hay proveedores registrados</Text>
            <Text style={styles.emptyMessage}>Los proveedores que registres aparecerán aquí.</Text>
          </AppListCard>
        ) : null}
        {!isLoading && suppliers.length > 0 && visibleSuppliers.length === 0 ? (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No se encontraron proveedores</Text>
            <Text style={styles.emptyMessage}>Prueba con otro término.</Text>
          </AppListCard>
        ) : null}

        <AppScrollRevealGroup style={styles.supplierList}>
          {visibleSuppliers.map((supplier, index) => (
            <AppScrollRevealItem index={index} key={supplier.id}>
              <AppListCard style={styles.supplierCard}>
                <View style={styles.supplierHeading}>
                  <View style={styles.supplierTitleGroup}>
                    <Text style={styles.supplierName}>{supplier.name}</Text>
                    {supplier.company ? (
                      <SupplierDetail
                        iconName={{ ios: "building.2", android: "business", web: "business" }}
                        label="Empresa"
                        styles={styles}
                        tintColor={colors.muted}
                        value={supplier.company}
                      />
                    ) : null}
                  </View>
                  <Text style={[styles.statusBadge, supplier.active ? styles.activeBadge : styles.inactiveBadge]}>
                    {supplier.active ? "Activo" : "Inactivo"}
                  </Text>
                </View>

                <View style={styles.detailsList}>
                  <SupplierDetail
                    iconName={{ ios: "phone", android: "call", web: "call" }}
                    label="Teléfono"
                    styles={styles}
                    tintColor={colors.muted}
                    value={supplier.phone}
                  />
                  {supplier.email ? (
                    <SupplierDetail
                      iconName={{ ios: "envelope", android: "mail", web: "mail" }}
                      label="Email"
                      styles={styles}
                      tintColor={colors.muted}
                      value={supplier.email}
                    />
                  ) : null}
                  {supplier.address ? (
                    <SupplierDetail
                      iconName={{ ios: "mappin.and.ellipse", android: "location_on", web: "location_on" }}
                      label="Dirección"
                      styles={styles}
                      tintColor={colors.muted}
                      value={supplier.address}
                    />
                  ) : null}
                </View>

                <View style={styles.purchaseRow}>
                  <Text style={styles.metricLabel}>Compras</Text>
                  <Text style={styles.purchaseValue}>{formatCurrency(supplier.totalPurchases)}</Text>
                </View>

                <View style={styles.actionsRow}>
                  <AppRecordActions
                    actions={[
                      ...(permissions?.edit ? [{
                        type: "edit" as const,
                        accessibilityLabel: `Editar proveedor ${supplier.name}`,
                        disabled: isWorking,
                        onPress: () => openForm(supplier),
                      }] : []),
                      ...(permissions?.edit ? [{
                        type: "toggle" as const,
                        active: supplier.active,
                        accessibilityLabel: `${supplier.active ? "Desactivar" : "Activar"} proveedor ${supplier.name}`,
                        disabled: isWorking,
                        onPress: () => setPendingAction({ type: "toggle", supplier, active: !supplier.active }),
                      }] : []),
                      ...(permissions?.delete ? [{
                        type: "delete" as const,
                        accessibilityLabel: `Eliminar proveedor ${supplier.name}`,
                        disabled: isWorking,
                        onPress: () => {
                          setConfirmationError(null)
                          setPendingAction({ type: "delete", supplier })
                        },
                      }] : []),
                    ]}
                  />
                  {permissions?.details ? (
                    <AppIconButton
                      accessibilityLabel={`Ver detalles del proveedor ${supplier.name}`}
                      disabled={isWorking}
                      iconName={{ ios: "eye", android: "visibility", web: "visibility" }}
                      onPress={() => void openDetails(supplier)}
                      tone="purple"
                    />
                  ) : null}
                </View>
              </AppListCard>
            </AppScrollRevealItem>
          ))}
        </AppScrollRevealGroup>
      </AppScrollRevealScrollView>

      {permissions?.create ? <AppFab accessibilityLabel="Nuevo proveedor" onPress={() => openForm(null)} /> : null}

      <AppFormSheet
        closeDisabled={isWorking}
        footer={(
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsFormOpen(false)}
            onSubmit={() => void saveSupplier()}
            submitting={isWorking}
            submitLabel="Guardar proveedor"
          />
        )}
        onClose={() => setIsFormOpen(false)}
        subtitle="Completa los datos de contacto del proveedor."
        title={editingSupplier ? "Editar proveedor" : "Nuevo proveedor"}
        visible={isFormOpen}
      >
        <Text style={styles.inputLabel}>Nombre *</Text>
        <AppTextInput
          accessibilityLabel="Nombre del proveedor"
          autoCapitalize="words"
          onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
          placeholder="Nombre del proveedor"
          value={draft.name}
        />
        <Text style={styles.inputLabel}>Empresa</Text>
        <AppTextInput
          accessibilityLabel="Empresa del proveedor"
          autoCapitalize="words"
          onChangeText={(company) => setDraft((current) => ({ ...current, company }))}
          placeholder="Nombre de la empresa"
          value={draft.company}
        />
        <Text style={styles.inputLabel}>Teléfono *</Text>
        <AppTextInput
          accessibilityLabel="Teléfono del proveedor"
          keyboardType="phone-pad"
          onChangeText={(phone) => setDraft((current) => ({ ...current, phone }))}
          placeholder="Teléfono"
          value={draft.phone}
        />
        <Text style={styles.inputLabel}>Email</Text>
        <AppTextInput
          accessibilityLabel="Email del proveedor"
          autoCapitalize="none"
          keyboardType="email-address"
          onChangeText={(email) => setDraft((current) => ({ ...current, email }))}
          placeholder="proveedor@ejemplo.com"
          value={draft.email}
        />
        <Text style={styles.inputLabel}>Dirección</Text>
        <AppTextInput
          accessibilityLabel="Dirección del proveedor"
          multiline
          onChangeText={(address) => setDraft((current) => ({ ...current, address }))}
          placeholder="Dirección"
          style={styles.addressInput}
          value={draft.address}
        />
        {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
      </AppFormSheet>

      <Modal animationType="slide" onRequestClose={closeDetails} transparent visible={detailsSupplier !== null}>
        <View style={styles.detailsBackdrop}>
          <View style={styles.detailsSheet}>
            <ScrollView contentContainerStyle={styles.detailsContent} showsVerticalScrollIndicator={false}>
              {detailsSupplier ? (
                <>
                  <View style={styles.detailsHeading}>
                    <View style={styles.supplierTitleGroup}>
                      <Text accessibilityRole="header" style={styles.modalTitle}>{detailsSupplier.name}</Text>
                      {detailsSupplier.company ? <Text style={styles.modalSubtitle}>{detailsSupplier.company}</Text> : null}
                    </View>
                    <Text style={[styles.statusBadge, detailsSupplier.active ? styles.activeBadge : styles.inactiveBadge]}>
                      {detailsSupplier.active ? "Activo" : "Inactivo"}
                    </Text>
                  </View>
                  {detailsSupplier.phone ? (
                    <SupplierDetail
                      iconName={{ ios: "phone", android: "call", web: "call" }}
                      label="Teléfono"
                      styles={styles}
                      tintColor={colors.muted}
                      value={detailsSupplier.phone}
                    />
                  ) : null}
                  {detailsSupplier.email ? (
                    <SupplierDetail
                      iconName={{ ios: "envelope", android: "mail", web: "mail" }}
                      label="Email"
                      styles={styles}
                      tintColor={colors.muted}
                      value={detailsSupplier.email}
                    />
                  ) : null}
                  {detailsSupplier.address ? (
                    <SupplierDetail
                      iconName={{ ios: "mappin.and.ellipse", android: "location_on", web: "location_on" }}
                      label="Dirección"
                      styles={styles}
                      tintColor={colors.muted}
                      value={detailsSupplier.address}
                    />
                  ) : null}
                  <View style={styles.detailsMeta}>
                    <Text style={styles.metricLabel}>Total compras</Text>
                    <Text style={styles.purchaseValue}>{formatCurrency(detailsSupplier.totalPurchases)}</Text>
                  </View>
                  <View style={styles.detailsMeta}>
                    <Text style={styles.metricLabel}>Creado el</Text>
                    <Text style={styles.actionLabel}>{formatDate(detailsSupplier.createdAt)}</Text>
                  </View>
                  <Text style={styles.historyTitle}>Historial de precios</Text>
                  {isLoadingHistory ? <Text style={styles.emptyMessage}>Cargando historial…</Text> : null}
                  {historyError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{historyError}</Text> : null}
                  {!isLoadingHistory && !historyError && priceHistory.length === 0 ? (
                    <Text style={styles.emptyMessage}>Sin compras recibidas o pagadas.</Text>
                  ) : null}
                  {priceHistory.map((item) => (
                    <AppListCard key={item.id} style={styles.historyCard}>
                      <Text style={styles.historyProduct}>{item.productName}</Text>
                      <Text style={styles.historyMetadata}>
                        {[item.productCode, item.branchName].filter(Boolean).join(" · ")}
                      </Text>
                      <View style={styles.historyFooter}>
                        <Text style={styles.historyMetadata}>{item.quantity} un. · {formatDate(item.date)}</Text>
                        <Text style={styles.purchaseValue}>{formatCurrency(item.price)}</Text>
                      </View>
                    </AppListCard>
                  ))}
                  <AppButton onPress={closeDetails} style={styles.modalAction} variant="secondary">
                    <Text style={styles.actionLabel}>Cerrar</Text>
                  </AppButton>
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ConfirmActionDialog
        open={pendingAction !== null}
        title={actionConfirmation?.title ?? "Confirmar acción"}
        description={actionConfirmation?.description ?? ""}
        confirmLabel={actionConfirmation?.confirmLabel ?? "Confirmar"}
        confirmVariant={actionConfirmation?.confirmVariant}
        errorMessage={confirmationError}
        isLoading={isWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmAction()}
      />
    </SafeAreaView>
  )
}

function SupplierDetail({
  iconName,
  label,
  styles,
  tintColor,
  value,
}: {
  iconName: ComponentProps<typeof SymbolView>["name"]
  label: string
  styles: ReturnType<typeof createStyles>
  tintColor: string
  value: string
}) {
  return (
    <View accessibilityLabel={`${label}: ${value}`} accessible style={styles.detailItem}>
      <SymbolView name={iconName} size={14} tintColor={tintColor} />
      <Text style={styles.detailText}>{value}</Text>
    </View>
  )
}

function formatCurrency(value: number | string) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return "—"
  return new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(amount)
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("es-BO")
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    content: { flexGrow: 1, gap: 14 },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    metricLabel: { color: colors.muted, fontSize: 11, fontWeight: "500" },
    emptyCard: { alignItems: "center", gap: 8, padding: 22 },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" },
    emptyMessage: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" },
    supplierList: { gap: 12 },
    supplierCard: { gap: 10, padding: 14 },
    supplierHeading: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    supplierTitleGroup: { flex: 1, gap: 4, minWidth: 0 },
    supplierName: { color: colors.text, fontSize: 16, fontWeight: "700" },
    detailsList: { gap: 7 },
    detailItem: { alignItems: "flex-start", flexDirection: "row", gap: 7, maxWidth: "100%", minWidth: 0 },
    detailText: { color: colors.muted, flexShrink: 1, fontSize: 12, lineHeight: 18, minWidth: 0 },
    statusBadge: { borderRadius: 999, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    activeBadge: { backgroundColor: colors.accentSurface, color: colors.accentInk },
    inactiveBadge: { backgroundColor: colors.surfaceRaised, color: colors.muted },
    purchaseRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
    purchaseValue: { color: colors.info, fontSize: 14, fontWeight: "700" },
    actionsRow: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "flex-start" },
    modalTitle: { color: colors.text, fontSize: 20, fontWeight: "700" },
    modalSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 17, marginBottom: 4 },
    inputLabel: { color: colors.text, fontSize: 12, fontWeight: "600", marginTop: 4 },
    addressInput: { minHeight: 86, paddingTop: 13, textAlignVertical: "top" },
    modalAction: { marginTop: 4 },
    actionLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    detailsBackdrop: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.58)", flex: 1, justifyContent: "center", padding: 16 },
    detailsSheet: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 22, borderWidth: 1, maxHeight: "88%", maxWidth: 520, width: "100%" },
    detailsContent: { gap: 12, padding: 20 },
    detailsHeading: { alignItems: "flex-start", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    detailsMeta: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
    historyTitle: { borderTopColor: colors.border, borderTopWidth: 1, color: colors.text, fontSize: 15, fontWeight: "700", paddingTop: 14 },
    historyCard: { gap: 4, padding: 12 },
    historyProduct: { color: colors.text, fontSize: 13, fontWeight: "600" },
    historyMetadata: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    historyFooter: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  })
}