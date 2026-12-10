import { useMemo, useState } from "react"
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppSearchInput } from "../../components/app-search-input"
import { AppSelect } from "../../components/app-select"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { ScreenHeader } from "../../components/screen-header"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type {
  MobileBranch,
  MobileProduct,
  MobilePurchase,
  MobilePurchaseInput,
  MobilePurchaseReceiptInput,
  MobileSupplier,
} from "../../types/mobile"
import { calculatePurchaseStats, filterPurchases, getPurchaseStatusLabel, normalizePurchaseStatus } from "./purchase-view-model"
import { PurchaseDetailSheet } from "./purchase-detail-sheet"
import { PurchaseFormSheet } from "./purchase-form-sheet"
import { PurchaseReceiveSheet } from "./purchase-receive-sheet"

type PurchaseConfirmation = { action: "delete" | "pay"; purchase: MobilePurchase }

export function PurchasesView({
  branches,
  branchId,
  branchError,
  error,
  isAdministrator,
  isLoading,
  isRefreshing,
  onDelete,
  onPay,
  onReceive,
  onRefresh,
  onSave,
  searchProducts,
  onSelectBranch,
  purchases,
  suppliers,
}: {
  branches: MobileBranch[]
  branchId: string | null
  branchError: string | null
  error: string | null
  isAdministrator: boolean
  isLoading: boolean
  isRefreshing: boolean
  onDelete: (purchaseId: string) => Promise<void>
  onPay: (purchaseId: string) => Promise<void>
  onReceive: (purchaseId: string, input: MobilePurchaseReceiptInput) => Promise<void>
  onRefresh: () => void
  onSave: (purchaseId: string | null, input: MobilePurchaseInput) => Promise<void>
  searchProducts: (search: string, branchId: string, supplierId: string) => Promise<MobileProduct[]>
  onSelectBranch: (branchId: string) => void
  purchases: MobilePurchase[]
  suppliers: MobileSupplier[]
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "yesterday" | "thisWeek" | "thisMonth" | "lastMonth" | "thisYear">("all")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [purchaseToEdit, setPurchaseToEdit] = useState<MobilePurchase | null>(null)
  const [purchaseToView, setPurchaseToView] = useState<MobilePurchase | null>(null)
  const [purchaseToReceive, setPurchaseToReceive] = useState<MobilePurchase | null>(null)
  const [confirmation, setConfirmation] = useState<PurchaseConfirmation | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(null)
  const [isActing, setIsActing] = useState(false)

  const visiblePurchases = useMemo(() => filterPurchases(purchases, {
    search,
    status: statusFilter,
    date: dateFilter,
  }), [dateFilter, purchases, search, statusFilter])
  const stats = useMemo(() => calculatePurchaseStats(visiblePurchases), [visiblePurchases])
  const activeBranches = branches.filter((branch) => branch.active !== false)
  const defaultBranch = activeBranches.find((branch) => branch.name.toLocaleLowerCase().includes("principal"))
    ?? activeBranches.find((branch) => `${branch.type ?? ""} ${branch.name}`.toLocaleLowerCase().includes("almacen")
      || `${branch.type ?? ""} ${branch.name}`.toLocaleLowerCase().includes("warehouse"))
    ?? activeBranches[0]
  const branchOptions = [
    ...(isAdministrator ? [{ value: "all", label: "Todas las sucursales" }] : []),
    ...activeBranches.map((branch) => ({ value: branch.id, label: branch.name })),
  ]
  const statusOptions = [
    { value: "all", label: "Todos los estados" },
    { value: "borrador", label: "Borrador" },
    { value: "parcial", label: "Parcial" },
    { value: "recibida", label: "Recibida" },
    { value: "pagada", label: "Pagada" },
    { value: "anulada", label: "Anulada" },
    { value: "pendiente", label: "Pendiente (anterior)" },
    { value: "finalizado", label: "Finalizada (anterior)" },
    { value: "cancelada", label: "Cancelada (anterior)" },
  ]
  const dateOptions = [
    { value: "all", label: "Cualquier fecha" },
    { value: "today", label: "Hoy" },
    { value: "yesterday", label: "Ayer" },
    { value: "thisWeek", label: "Esta semana" },
    { value: "thisMonth", label: "Este mes" },
    { value: "lastMonth", label: "Mes pasado" },
    { value: "thisYear", label: "Este año" },
  ]

  function openCreateForm() {
    setPurchaseToEdit(null)
    setIsFormOpen(true)
  }

  function openEditForm(purchase: MobilePurchase) {
    setPurchaseToEdit(purchase)
    setIsFormOpen(true)
  }

  async function confirmAction() {
    if (!confirmation) return
    setIsActing(true)
    setConfirmationError(null)
    try {
      if (confirmation.action === "delete") {
        await onDelete(confirmation.purchase.id)
        showToast("Compra eliminada.", "success")
      } else {
        await onPay(confirmation.purchase.id)
        showToast("Pago registrado.", "success")
      }
      setConfirmation(null)
      onRefresh()
    } catch (actionError) {
      setConfirmationError(actionError instanceof Error ? actionError.message : "No se pudo completar la acción.")
    } finally {
      setIsActing(false)
    }
  }

  function renderPurchase({ item: purchase }: { item: MobilePurchase }) {
    const status = normalizePurchaseStatus(purchase.status)
    const canEdit = status === "borrador"
    const canDelete = status === "borrador" || status === "anulada"
    const canReceive = status === "borrador" || status === "parcial"
    const canPay = status === "recibida"
    const productNames = purchase.items.map((item) => item.productName || item.product?.name).filter(Boolean)
    const branchName = purchase.branch?.name ?? activeBranches.find((branch) => branch.id === purchase.branchId)?.name

    return (
      <AppListCard style={styles.purchaseCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeading}>
            <Text numberOfLines={1} style={styles.supplierName}>{purchase.supplier?.name ?? purchase.supplierName ?? "Proveedor"}</Text>
            <Text style={styles.dateText}>{formatDate(purchase.date)}</Text>
          </View>
          <View style={[styles.statusBadge, getStatusStyle(status, styles)]}>
            <Text style={[styles.statusText, getStatusTextStyle(status, colors)]}>{getPurchaseStatusLabel(purchase.status)}</Text>
          </View>
        </View>
        <Text numberOfLines={2} style={styles.productSummary}>
          {productNames.length ? `${productNames[0]}${productNames.length > 1 ? ` +${productNames.length - 1}` : ""}` : "Sin productos"}
        </Text>
        <View style={styles.purchaseMeta}>
          <Text style={styles.mutedText}>{purchase.items.length} productos · {getPaymentMethodLabel(purchase.paymentMethod)}</Text>
          <Text style={styles.total}>{formatCurrency(purchase.total)}</Text>
        </View>
        {isAdministrator && branchName ? <Text style={styles.branchText}>{branchName}</Text> : null}
        <View style={styles.actions}>
          <AppRecordActions
            actions={[
              { type: "view", accessibilityLabel: `Ver compra de ${purchase.supplier?.name ?? "proveedor"}`, onPress: () => setPurchaseToView(purchase) },
              ...(canEdit ? [{ type: "edit" as const, accessibilityLabel: "Editar compra", onPress: () => openEditForm(purchase) }] : []),
              ...(canDelete ? [{ type: "delete" as const, accessibilityLabel: "Eliminar compra", onPress: () => {
                setConfirmation({ action: "delete", purchase })
                setConfirmationError(null)
              } }] : []),
            ]}
          />
          {canReceive ? (
            <AppIconButton
              accessibilityLabel={`Recibir compra de ${purchase.supplier?.name ?? "proveedor"}`}
              iconName={{ ios: "shippingbox.fill", android: "inventory_2", web: "inventory_2" }}
              onPress={() => setPurchaseToReceive(purchase)}
              tone="accent"
            />
          ) : null}
          {canPay ? (
            <AppIconButton
              accessibilityLabel={`Registrar pago de compra a ${purchase.supplier?.name ?? "proveedor"}`}
              iconName={{ ios: "banknote", android: "payments", web: "payments" }}
              onPress={() => {
                setConfirmation({ action: "pay", purchase })
                setConfirmationError(null)
              }}
              tone="accent"
            />
          ) : null}
        </View>
      </AppListCard>
    )
  }

  const header = (
    <View style={styles.headerContent}>
      <ScreenHeader title="Compras" subtitle="Registra adquisiciones y controla recepción y pagos." />
      {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
      {isAdministrator && branchError ? <Text style={styles.warning}>{branchError}</Text> : null}
      <View style={styles.stats}>
        <StatCard label="Compras" value={String(stats.total)} />
        <StatCard label="Pendientes" value={String(stats.pending)} />
        <StatCard label="Completadas" value={String(stats.completed)} />
        <StatCard label="Monto filtrado" value={formatCurrency(stats.totalAmount)} compact />
      </View>
      <AppSearchInput
        accessibilityLabel="Buscar compras"
        onChangeText={setSearch}
        placeholder="Proveedor, producto, estado o notas"
        value={search}
      />
      {isAdministrator ? (
        <AppSelect
          label="Sucursal"
          labelAtStart
          onSelect={onSelectBranch}
          options={branchOptions}
          selectedValue={branchId}
        />
      ) : null}
      <View style={styles.filters}>
        <View style={styles.filterColumn}>
          <AppSelect label="Estado" labelAtStart onSelect={setStatusFilter} options={statusOptions} selectedValue={statusFilter} />
        </View>
        <View style={styles.filterColumn}>
          <AppSelect label="Fecha" labelAtStart onSelect={(value) => setDateFilter(value as typeof dateFilter)} options={dateOptions} selectedValue={dateFilter} />
        </View>
      </View>
    </View>
  )

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <FlatList
        contentContainerStyle={[styles.listContent, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        data={visiblePurchases}
        keyExtractor={(purchase) => purchase.id}
        ListEmptyComponent={(
          <View style={styles.emptyState}>
            {isLoading ? <ActivityIndicator color={colors.accent} /> : null}
            <Text style={styles.emptyTitle}>{isLoading ? "Cargando compras…" : purchases.length ? "Sin resultados" : "Aún no hay compras"}</Text>
            {!isLoading ? <Text style={styles.emptyMessage}>{purchases.length ? "Prueba cambiando la búsqueda o los filtros." : "Las compras registradas aparecerán aquí."}</Text> : null}
          </View>
        )}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={styles.listHeader}
        maxToRenderPerBatch={6}
        refreshControl={(
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        )}
        renderItem={renderPurchase}
        showsVerticalScrollIndicator={false}
        windowSize={5}
      />
      <AppFab accessibilityLabel="Registrar compra" onPress={openCreateForm} />
      {isFormOpen ? (
        <PurchaseFormSheet
          key={purchaseToEdit?.id ?? "new"}
          branches={activeBranches}
          defaultBranchId={branchId && branchId !== "all" ? branchId : defaultBranch?.id ?? null}
          onClose={() => setIsFormOpen(false)}
          onSave={onSave}
          purchase={purchaseToEdit}
          searchProducts={searchProducts}
          suppliers={suppliers}
          visible
        />
      ) : null}
      <PurchaseDetailSheet onClose={() => setPurchaseToView(null)} purchase={purchaseToView} />
      {purchaseToReceive ? (
        <PurchaseReceiveSheet
          key={purchaseToReceive.id}
          onClose={() => setPurchaseToReceive(null)}
          onReceive={onReceive}
          purchase={purchaseToReceive}
        />
      ) : null}
      <ConfirmActionDialog
        confirmLabel={confirmation?.action === "delete" ? "Eliminar compra" : "Registrar pago"}
        confirmVariant={confirmation?.action === "delete" ? "danger" : "primary"}
        description={confirmation?.action === "delete"
          ? "Esta acción es irreversible y solo se permite para compras en borrador o anuladas."
          : `Se registrará una salida de ${formatCurrency(confirmation?.purchase.total ?? 0)} en Caja para esta sucursal.`}
        errorMessage={confirmationError}
        isLoading={isActing}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => void confirmAction()}
        open={Boolean(confirmation)}
        title={confirmation?.action === "delete" ? "Eliminar compra" : "Confirmar pago"}
      />
    </SafeAreaView>
  )
}

function StatCard({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  const styles = useThemeStyles(createStyles)
  return (
    <AppListCard style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text adjustsFontSizeToFit minimumFontScale={0.75} numberOfLines={1} style={[styles.statValue, compact && styles.statValueCompact]}>{value}</Text>
    </AppListCard>
  )
}

function getStatusStyle(status: string, styles: ReturnType<typeof createStyles>) {
  if (status === "recibida" || status === "pagada") return styles.statusDone
  if (status === "parcial") return styles.statusPartial
  if (status === "anulada") return styles.statusCancelled
  return styles.statusDraft
}

function getStatusTextStyle(status: string, colors: import("../../theme").ThemeColors) {
  if (status === "recibida" || status === "pagada") return { color: colors.accentInk }
  if (status === "parcial") return { color: colors.warning }
  if (status === "anulada") return { color: colors.danger }
  return { color: colors.muted }
}

function getPaymentMethodLabel(method: string) {
  if (method === "efectivo") return "Efectivo"
  if (method === "transferencia") return "Transferencia"
  if (method === "qr") return "QR"
  return method
}

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(Number(value) || 0)
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/La_Paz",
  }).format(date)
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    listContent: { flexGrow: 1, gap: 12, paddingHorizontal: 18, paddingTop: 8 },
    listHeader: { marginBottom: 4 },
    headerContent: { gap: 12 },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    warning: { color: colors.warning, fontSize: 12, lineHeight: 18 },
    stats: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    statCard: { flexBasis: "48%", flexGrow: 1, gap: 7, minWidth: 0, padding: 11 },
    statLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    statValue: { color: colors.text, fontSize: 19, fontWeight: "700" },
    statValueCompact: { color: colors.accentInk, fontSize: 14 },
    filters: { flexDirection: "row", gap: 8 },
    filterColumn: { flex: 1, minWidth: 0 },
    purchaseCard: { gap: 10, padding: 14 },
    cardHeader: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    cardHeading: { flex: 1, gap: 4, minWidth: 0 },
    supplierName: { color: colors.text, fontSize: 15, fontWeight: "700" },
    dateText: { color: colors.muted, fontSize: 11 },
    statusBadge: { alignSelf: "flex-start", borderRadius: 9999, paddingHorizontal: 9, paddingVertical: 5 },
    statusText: { fontSize: 10, fontWeight: "700" },
    statusDraft: { backgroundColor: colors.surfaceRaised },
    statusPartial: { backgroundColor: colors.surfaceRaised },
    statusDone: { backgroundColor: colors.accentSurface },
    statusCancelled: { backgroundColor: colors.surfaceRaised },
    productSummary: { color: colors.text, fontSize: 13, lineHeight: 18 },
    purchaseMeta: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    mutedText: { color: colors.muted, fontSize: 11 },
    total: { color: colors.accentInk, fontSize: 15, fontWeight: "700" },
    branchText: { color: colors.muted, fontSize: 11 },
    actions: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 10 },
    emptyState: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center", minHeight: 220, padding: 24 },
    emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700", textAlign: "center" },
    emptyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
  })
}