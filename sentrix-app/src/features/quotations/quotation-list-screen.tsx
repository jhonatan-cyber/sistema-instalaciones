import {
  FlatList,
  Pressable,
  Text,
  View,
  type FlatListProps,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { AppListCard } from "../../components/app-list-card"
import { AppScrollRevealItem } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { AppSelect } from "../../components/app-select"
import { ScreenHeader } from "../../components/screen-header"
import { SkeletonList } from "../../components/skeleton-loader"
import { CashDateRangeSelector } from "../cash/cash-date-range-selector"
import type { MobileQuotation } from "../../types/mobile"
import type { ThemeColors } from "../../theme"
import { QuotationCard, SummaryMetric } from "./quotation-view-components"
import type { QuotationViewStyles } from "./quotation-view-styles"
import {
  calculateQuotationStats,
  type QuotationFilters,
} from "./quotation-view-model"

export function QuotationListScreen({
  colors,
  error,
  filters,
  filteredQuotations,
  isLoading,
  isRefreshing,
  onChangeDateRange,
  onChangeSearch,
  onChangeStatus,
  onConvert,
  onDelete,
  onEdit,
  onRefresh,
  onView,
  onViewableItemsChanged,
  stats,
  styles,
  tabBarContentPadding,
  visibleQuotationIds,
  viewabilityConfig,
}: {
  colors: ThemeColors
  error: string | null
  filters: QuotationFilters
  filteredQuotations: MobileQuotation[]
  isLoading: boolean
  isRefreshing: boolean
  onChangeDateRange: (dateFrom: string | null, dateTo: string | null) => void
  onChangeSearch: (search: string) => void
  onChangeStatus: (status: string) => void
  onConvert: (quotation: MobileQuotation) => void
  onDelete: (quotation: MobileQuotation) => void
  onEdit: (quotation: MobileQuotation) => void
  onRefresh: () => void
  onView: (quotation: MobileQuotation) => void
  onViewableItemsChanged: NonNullable<
    FlatListProps<MobileQuotation>["onViewableItemsChanged"]
  >
  stats: ReturnType<typeof calculateQuotationStats>
  styles: QuotationViewStyles
  tabBarContentPadding: number
  visibleQuotationIds: Set<string>
  viewabilityConfig: FlatListProps<MobileQuotation>["viewabilityConfig"]
}) {
  const statusOptions = [
    { value: "all", label: "Todos los estados" },
    { value: "activa", label: "Activas" },
    { value: "vencida", label: "Vencidas" },
    { value: "vendida", label: "Vendidas" },
  ]
  const header = (
    <View>
      <ScreenHeader
        title="Cotizaciones"
        subtitle="Consulta, crea y administra propuestas para tus clientes."
      />
      <View style={styles.statsGrid}>
        <SummaryMetric
          label="Cotizaciones"
          value={String(stats.total)}
          styles={styles}
        />
        <SummaryMetric
          label="Activas"
          value={String(stats.active)}
          styles={styles}
        />
        <SummaryMetric
          label="Vencidas"
          value={String(stats.expired)}
          styles={styles}
        />
        <SummaryMetric
          label="Vendidas"
          value={String(stats.sold)}
          styles={styles}
        />
      </View>
      <AppSearchInput
        accessibilityLabel="Buscar cotizaciones"
        containerStyle={styles.searchInput}
        onChangeText={onChangeSearch}
        placeholder="Cliente, vendedor o código"
        returnKeyType="search"
        value={filters.search}
      />
      <View style={styles.filters}>
        <AppSelect
          accessibilityLabel="Filtrar cotizaciones por estado"
          centered
          labelAtStart
          label="Estado"
          onSelect={onChangeStatus}
          options={statusOptions}
          selectedValue={filters.status}
        />
        <CashDateRangeSelector
          centered
          endDate={filters.dateTo}
          labelAtStart
          onChange={onChangeDateRange}
          startDate={filters.dateFrom}
        />
      </View>
      {error ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRefresh}
          style={styles.errorBanner}
        >
          <Text style={styles.errorMessage}>{error}</Text>
          <Text style={styles.retryLabel}>Toca para reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  )

  return (
    <FlatList
      contentContainerStyle={[
        styles.listContent,
        { paddingBottom: tabBarContentPadding },
      ]}
      data={filteredQuotations}
      extraData={visibleQuotationIds}
      initialNumToRender={8}
      ItemSeparatorComponent={() => <View style={styles.listSeparator} />}
      keyExtractor={(quotation) => quotation.id}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        isLoading ? (
          <SkeletonList count={3} />
        ) : (
          <AppListCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {error
                ? "No se pudieron cargar las cotizaciones"
                : "Sin cotizaciones"}
            </Text>
            <Text style={styles.emptyMessage}>
              {filters.search ||
              filters.status !== "all" ||
              filters.dateFrom ||
              filters.dateTo
                ? "Prueba cambiando la búsqueda o los filtros."
                : "Las cotizaciones registradas aparecerán aquí."}
            </Text>
          </AppListCard>
        )
      }
      ListHeaderComponent={header}
      ListHeaderComponentStyle={styles.listHeader}
      maxToRenderPerBatch={6}
      onViewableItemsChanged={onViewableItemsChanged}
      refreshControl={
        <RefreshControl
          colors={[colors.accent]}
          onRefresh={onRefresh}
          refreshing={isRefreshing}
          tintColor={colors.accent}
        />
      }
      renderItem={({ item: quotation, index }) => (
        <AppScrollRevealItem
          index={index}
          visible={visibleQuotationIds.has(quotation.id)}
        >
          <QuotationCard
            onConvert={() => onConvert(quotation)}
            onDelete={() => onDelete(quotation)}
            onEdit={() => onEdit(quotation)}
            onView={() => onView(quotation)}
            quotation={quotation}
            styles={styles}
          />
        </AppScrollRevealItem>
      )}
      showsVerticalScrollIndicator={false}
      viewabilityConfig={viewabilityConfig}
      windowSize={5}
    />
  )
}
