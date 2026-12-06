import { useCallback, useMemo, useState } from "react"
import { Link } from "expo-router"
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, type FlatListProps } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { AppScrollRevealItem } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { SaleSummaryRow } from "../../components/sale-summary-row"
import { SkeletonList } from "../../components/skeleton-loader"
import { ScreenHeader } from "../../components/screen-header"
import { ScreenMessage } from "../../components/screen-message"
import { AppButton } from "../../components/app-button"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type { MobileSale } from "../../types/mobile"

export function SalesView({
  sales,
  isLoading,
  isRefreshing,
  isLoadingMore,
  hasMoreSales,
  error,
  onLoadMore,
  onReload,
}: {
  sales: MobileSale[]
  isLoading: boolean
  isRefreshing: boolean
  isLoadingMore: boolean
  hasMoreSales: boolean
  error: string | null
  onLoadMore: () => void
  onReload: () => void
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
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

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScreenHeader title="Ventas" subtitle="Consulta y registra ventas de tu sucursal." />
      <Link href="/sales/new" asChild>
        <AppFab accessibilityLabel="Nueva venta" />
      </Link>
      {error && sales.length === 0 ? (
        <ScreenMessage title="No se pudo cargar" message={error} actionLabel="Reintentar" onAction={onReload} />
      ) : (
        <FlatList
          contentContainerStyle={[styles.list, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
          data={sales}
          extraData={visibleSaleIds}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={isLoading
            ? <SkeletonList variant="sale" count={4} />
            : <ScreenMessage title="Sin ventas todavía" message="Las ventas de tu sucursal aparecerán aquí." />}
          ListFooterComponent={hasMoreSales ? (
            <AppButton disabled={isLoadingMore} onPress={onLoadMore} style={styles.loadMore} variant="secondary">
              <Text style={styles.loadMoreLabel}>{isLoadingMore ? "Cargando…" : "Cargar más ventas"}</Text>
            </AppButton>
          ) : null}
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
                <Pressable accessibilityRole="button">
                  <SaleSummaryRow
                    clientName={item.clientName}
                    detail={`${item.paymentMethod} · ${item.status}`}
                    total={item.total}
                  />
                </Pressable>
              </Link>
            </AppScrollRevealItem>
          )}
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.4}
          showsVerticalScrollIndicator={false}
          viewabilityConfig={viewabilityConfig}
        />
      )}
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    list: { flexGrow: 1 },
    loadMore: { alignSelf: "center", marginVertical: 12 },
    loadMoreLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}