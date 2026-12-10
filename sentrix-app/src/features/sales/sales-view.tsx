import { useCallback, useMemo, useState } from "react"
import { Link } from "expo-router"
import { FlatList, Pressable, StyleSheet, Text, View, type FlatListProps } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { AppSearchInput } from "../../components/app-search-input"
import { AppSelect } from "../../components/app-select"
import { AppScrollRevealItem } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { SkeletonList } from "../../components/skeleton-loader"
import { ScreenHeader } from "../../components/screen-header"
import { ScreenMessage } from "../../components/screen-message"
import { AppButton } from "../../components/app-button"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileBranch, MobileSale, MobileSalesStats } from "../../types/mobile"
import { CashDateRangeSelector } from "../cash/cash-date-range-selector"
import { getPaymentMethodLabel, getSaleAmount, getSaleFinancialSummary, getSalePaymentBreakdown, isValidSalesDateRange, type SalesFilters, type SaleDateFilter } from "./sales-view-model"

const currency = new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB", maximumFractionDigits: 2 })

const statusOptions = [
  { value: "all", label: "Todos" },
  { value: "completada", label: "Completadas" },
  { value: "pendiente", label: "Pendientes" },
  { value: "cancelada", label: "Canceladas" },
]

const paymentOptions = [
  { value: "all", label: "Todos" },
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "qr", label: "QR" },
  { value: "credito", label: "Crédito" },
  { value: "mixto", label: "Mixto" },
]

const dateOptions = [
  { value: "all", label: "Todas" },
  { value: "today", label: "Hoy" },
  { value: "week", label: "Esta semana" },
  { value: "month", label: "Este mes" },
  { value: "previous-month", label: "Mes anterior" },
  { value: "year", label: "Este año" },
  { value: "custom", label: "Personalizado" },
]

const pageSizeOptions = [10, 25, 50, 100].map((value) => ({ value: String(value), label: `${value} por página` }))

export function SalesView({
  branches,
  filters,
  sales,
  stats,
  isLoadingStats,
  isLoading,
  isRefreshing,
  isLoadingMore,
  hasMoreSales,
  error,
  onSearchChange,
  onFiltersChange,
  onLoadMore,
  onReload,
}: {
  branches: MobileBranch[]
  filters: SalesFilters
  sales: MobileSale[]
  stats: MobileSalesStats | null
  isLoadingStats: boolean
  isLoading: boolean
  isRefreshing: boolean
  isLoadingMore: boolean
  hasMoreSales: boolean
  error: string | null
  onSearchChange: (search: string) => void
  onFiltersChange: (updates: Partial<SalesFilters>) => void
  onLoadMore: () => void
  onReload: () => void
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const activeBranches = useMemo(() => branches.filter((branch) => branch.active !== false), [branches])
  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.status !== "all" || filters.paymentMethod !== "all" ||
    filters.dateFilter !== "all" || filters.branchId !== "all",
  )
  const isDateRangeValid = isValidSalesDateRange(filters.startDate, filters.endDate)
  const displayedStats = useMemo(() => stats ?? calculateFallbackStats(sales), [sales, stats])
  const [visibleSaleIds, setVisibleSaleIds] = useState<Set<string>>(() => new Set())
  const viewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 5 }), [])
  const onViewableItemsChanged = useCallback<NonNullable<FlatListProps<MobileSale>["onViewableItemsChanged"]>>(
    ({ viewableItems }) => {
      setVisibleSaleIds((current) => {
        const newlyVisibleIds = viewableItems.map(({ item }) => item.id).filter((id) => !current.has(id))
        return newlyVisibleIds.length ? new Set([...current, ...newlyVisibleIds]) : current
      })
    },
    [],
  )

  const listHeader = (
    <View style={styles.listHeader}>
      <View style={styles.statsGrid}>
        <SalesStatCard label="Efectivo" description="Ventas efectivas" value={currency.format(getSaleAmount(displayedStats.totalSold))} loading={isLoadingStats} />
        <SalesStatCard label="Completadas" description={currency.format(getSaleAmount(displayedStats.totalCompleted))} value={String(displayedStats.completedSales)} loading={isLoadingStats} />
        <SalesStatCard label="Canceladas" description={currency.format(getSaleAmount(displayedStats.totalCancelled))} value={String(displayedStats.cancelledSales)} loading={isLoadingStats} />
        <SalesStatCard label="Total" description="Transacciones" value={String(displayedStats.totalSales)} loading={isLoadingStats} />
      </View>

      <View style={styles.filters}>
        <AppSearchInput
          accessibilityLabel="Buscar ventas por cliente o código"
          inputMode="search"
          onChangeText={onSearchChange}
          placeholder="Buscar por cliente o código"
          value={filters.search}
        />
        <View style={styles.filterGrid}>
          <View style={styles.filterOption}>
            <AppSelect
              label="Estado"
              onSelect={(status) => onFiltersChange({ status })}
              options={statusOptions}
              selectedValue={filters.status}
            />
          </View>
          <View style={styles.filterOption}>
            <AppSelect
              label="Método"
              onSelect={(paymentMethod) => onFiltersChange({ paymentMethod })}
              options={paymentOptions}
              selectedValue={filters.paymentMethod}
            />
          </View>
          <View style={styles.filterOption}>
            <AppSelect
              label="Fecha"
              onSelect={(dateFilter) => onFiltersChange({ dateFilter: dateFilter as SaleDateFilter })}
              options={dateOptions}
              selectedValue={filters.dateFilter}
            />
          </View>
          {activeBranches.length > 1 ? (
            <View style={styles.filterOption}>
              <AppSelect
                label="Sucursal"
                onSelect={(branchId) => onFiltersChange({ branchId })}
                options={[{ value: "all", label: "Todas" }, ...activeBranches.map((branch) => ({ value: branch.id, label: branch.name }))]}
                searchable
                selectedValue={filters.branchId}
              />
            </View>
          ) : null}
          <View style={styles.filterOption}>
            <AppSelect
              label="Registros"
              onSelect={(limit) => onFiltersChange({ limit: Number(limit) })}
              options={pageSizeOptions}
              selectedValue={String(filters.limit)}
            />
          </View>
        </View>
        {filters.dateFilter === "custom" ? (
          <CashDateRangeSelector
            endDate={filters.endDate}
            onChange={(startDate, endDate) => onFiltersChange({ startDate, endDate })}
            startDate={filters.startDate}
          />
        ) : null}
        {!isDateRangeValid ? <Text accessibilityRole="alert" style={styles.error}>La fecha final no puede ser anterior a la inicial.</Text> : null}
        {error && sales.length > 0 ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  )

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScreenHeader title="Ventas" subtitle="Gestiona las ventas a clientes." />
      <Link href="/sales/new" asChild>
        <AppFab accessibilityLabel="Nueva venta" />
      </Link>
      <FlatList
        contentContainerStyle={[styles.list, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        data={sales}
        extraData={visibleSaleIds}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={isLoading
          ? <SkeletonList variant="sale" count={4} />
          : error
            ? <ScreenMessage title="No se pudo cargar" message={error} actionLabel="Reintentar" onAction={onReload} />
            : <ScreenMessage
                title={hasActiveFilters ? "Sin coincidencias" : "Sin ventas todavía"}
                message={hasActiveFilters ? "No hay ventas que coincidan con los filtros seleccionados." : "Las ventas de tu sucursal aparecerán aquí."}
              />}
        ListFooterComponent={hasMoreSales ? (
          <AppButton disabled={isLoadingMore} onPress={onLoadMore} style={styles.loadMore} variant="secondary">
            <Text style={styles.loadMoreLabel}>{isLoadingMore ? "Cargando…" : "Cargar más ventas"}</Text>
          </AppButton>
        ) : undefined}
        ListHeaderComponent={listHeader}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onReload}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        onViewableItemsChanged={onViewableItemsChanged}
        renderItem={({ item, index }) => (
          <AppScrollRevealItem index={index} visible={visibleSaleIds.has(item.id)}>
            <Link href={{ pathname: "/sales/[id]", params: { id: item.id } }} asChild>
              <Pressable
                accessibilityLabel={`Abrir detalle de venta: ${item.clientName || "Sin cliente"}, ${currency.format(getSaleFinancialSummary(item).total)}`}
                accessibilityRole="button"
                style={({ pressed }) => [styles.salePressable, pressed && styles.salePressed]}
              >
                <SaleCard sale={item} />
              </Pressable>
            </Link>
          </AppScrollRevealItem>
        )}
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.4}
        showsVerticalScrollIndicator={false}
        viewabilityConfig={viewabilityConfig}
      />
    </SafeAreaView>
  )
}

function SalesStatCard({ label, description, value, loading }: { label: string; description: string; value: string; loading: boolean }) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.statValue}>{loading ? "…" : value}</Text>
      <Text numberOfLines={1} style={styles.statDescription}>{loading ? " " : description}</Text>
    </View>
  )
}

function SaleCard({ sale }: { sale: MobileSale }) {
  const styles = useThemeStyles(createStyles)
  const status = sale.status.toLocaleLowerCase()
  const statusStyle = status === "completada" || status === "completed"
    ? styles.statusCompleted
    : status === "pendiente"
      ? styles.statusPending
      : status === "cancelada"
        ? styles.statusCancelled
        : styles.statusUnknown
  const paymentBreakdown = getSalePaymentBreakdown(sale)
  const paymentText = paymentBreakdown
    .map((payment) => `${getPaymentMethodLabel(payment.method)} ${currency.format(getSaleAmount(payment.amount))}`)
    .join(" + ")
  const financialSummary = getSaleFinancialSummary(sale)

  return (
    <View style={styles.saleCard}>
      <View style={styles.saleCardHeader}>
        <Text style={[styles.statusBadge, statusStyle]}>{getSaleStatusLabel(status)}</Text>
        <Text numberOfLines={2} style={styles.paymentLabel}>{paymentText}</Text>
      </View>
      <View style={styles.saleDetails}>
        <SaleDetail label="Cliente" value={sale.clientName || "N/A"} />
        <SaleDetail label="Vendedor" value={sale.sellerName || "N/A"} />
        <SaleDetail label="Sucursal" value={sale.branchName || "Sin sucursal"} />
        <SaleDetail label="Fecha" value={`${formatSaleDate(sale.date)} · ${formatSaleTime(sale.date)}`} />
      </View>
      <View style={styles.financialDetails}>
        <FinancialValue label="Subtotal" value={currency.format(financialSummary.subtotal)} />
        <FinancialValue label="IVA" value={currency.format(financialSummary.tax)} />
        {financialSummary.discount > 0 ? <FinancialValue label="Descuento" value={`−${currency.format(financialSummary.discount)}`} /> : null}
      </View>
      <View style={styles.saleTotal}>
        <Text style={styles.saleTotalLabel}>Total de venta</Text>
        <Text style={styles.saleTotalValue}>{currency.format(financialSummary.total)}</Text>
      </View>
    </View>
  )
}

function SaleDetail({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}:</Text>
      <Text numberOfLines={1} style={styles.detailValue}>{value}</Text>
    </View>
  )
}

function FinancialValue({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.financialValue}>
      <Text style={styles.financialLabel}>{label}</Text>
      <Text style={styles.financialAmount}>{value}</Text>
    </View>
  )
}

function calculateFallbackStats(sales: MobileSale[]): MobileSalesStats {
  const completed = sales.filter((sale) => sale.status === "completada" || sale.status === "completed")
  const cancelled = sales.filter((sale) => sale.status === "cancelada")

  return {
    totalSales: sales.length,
    completedSales: completed.length,
    pendingSales: sales.filter((sale) => sale.status === "pendiente").length,
    cancelledSales: cancelled.length,
    totalSold: sales.reduce((sum, sale) => sum + getSaleFinancialSummary(sale).total, 0),
    totalCompleted: completed.reduce((sum, sale) => sum + getSaleFinancialSummary(sale).total, 0),
    totalCancelled: cancelled.reduce((sum, sale) => sum + getSaleFinancialSummary(sale).total, 0),
  }
}

function getSaleStatusLabel(status: string) {
  if (status === "completada" || status === "completed") return "Completada"
  if (status === "pendiente") return "Pendiente"
  if (status === "cancelada") return "Cancelada"
  return status || "Sin estado"
}

function formatSaleDate(value: string) {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const date = dateOnly
    ? new Date(Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12))
    : new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/La_Paz",
  }).format(date)
}

function formatSaleTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("es-BO", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/La_Paz",
  }).format(date)
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    list: { flexGrow: 1, paddingBottom: 8 },
    listHeader: { gap: 16, paddingBottom: 16 },
    statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    statCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexGrow: 1, gap: 6, minHeight: 82, padding: 12, width: "48%" },
    statLabel: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    statValue: { color: colors.text, fontSize: 14, fontWeight: "700" },
    statDescription: { color: colors.muted, fontSize: 10, fontWeight: "500" },
    filters: { gap: 12 },
    filterGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    filterOption: { flexGrow: 1, width: "48%" },
    error: { color: colors.danger, fontSize: 12 },
    salePressable: { marginBottom: 10 },
    salePressed: { opacity: 0.8 },
    saleCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, padding: 14 },
    saleCardHeader: { alignItems: "flex-start", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 8, justifyContent: "space-between", paddingBottom: 12 },
    statusBadge: { borderRadius: 9999, borderWidth: 1, fontSize: 10, fontWeight: "700", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    statusCompleted: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder, color: colors.accentInk },
    statusPending: { backgroundColor: colors.surfaceRaised, borderColor: colors.warning, color: colors.warning },
    statusCancelled: { backgroundColor: colors.surfaceRaised, borderColor: colors.danger, color: colors.danger },
    statusUnknown: { backgroundColor: colors.surfaceRaised, borderColor: colors.border, color: colors.muted },
    paymentLabel: { color: colors.muted, flex: 1, fontSize: 10, lineHeight: 15, textAlign: "right" },
    saleDetails: { gap: 8, paddingVertical: 12 },
    detailRow: { alignItems: "center", flexDirection: "row", gap: 6 },
    detailLabel: { color: colors.muted, fontSize: 11 },
    detailValue: { color: colors.text, flex: 1, fontSize: 12, fontWeight: "500" },
    financialDetails: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
    financialValue: { flex: 1, gap: 4 },
    financialLabel: { color: colors.muted, fontSize: 10 },
    financialAmount: { color: colors.text, fontSize: 11, fontWeight: "600" },
    saleTotal: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 12 },
    saleTotalLabel: { color: colors.muted, fontSize: 12 },
    saleTotalValue: { color: colors.accentInk, fontSize: 17, fontWeight: "700" },
    loadMore: { alignSelf: "center", marginVertical: 12 },
    loadMoreLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}