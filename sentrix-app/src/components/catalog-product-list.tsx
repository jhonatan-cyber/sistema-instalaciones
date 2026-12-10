import { useCallback, useMemo, useState } from "react"
import { FlatList, StyleSheet, type FlatListProps } from "react-native"
import { RefreshControl } from "./app-refresh-control"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { AppScrollRevealItem } from "./app-scroll-reveal"
import { ProductRow } from "./product-row"
import { SkeletonList } from "./skeleton-loader"
import { ScreenMessage } from "./screen-message"
import { getAppTabBarContentPadding } from "./app-tab-bar-layout"
import { useTheme, useThemeStyles } from "../theme-provider"
import type { MobileProduct, MobileProductPermissions } from "../types/mobile"

export function CatalogProductList({
  products,
  isLoading,
  isRefreshing,
  error,
  onReload,
  permissions,
  onViewProduct,
  onViewKardex,
  onEditProduct,
  onToggleProductActive,
  onDeleteProduct,
  emptyTitle,
  emptyMessage,
}: {
  products: MobileProduct[]
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onReload: () => void
  permissions: MobileProductPermissions
  onViewProduct: (product: MobileProduct) => void
  onViewKardex: (product: MobileProduct) => void
  onEditProduct: (product: MobileProduct) => void
  onToggleProductActive: (product: MobileProduct) => void
  onDeleteProduct: (product: MobileProduct) => void
  emptyTitle: string
  emptyMessage: string
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [visibleProductIds, setVisibleProductIds] = useState<Set<string>>(() => new Set())
  const viewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 5 }), [])
  const onViewableItemsChanged = useCallback<NonNullable<FlatListProps<MobileProduct>["onViewableItemsChanged"]>>(
    ({ viewableItems }) => {
      setVisibleProductIds((current) => {
        const newlyVisibleIds = viewableItems.map(({ item }) => item.id).filter((id) => !current.has(id))
        return newlyVisibleIds.length ? new Set([...current, ...newlyVisibleIds]) : current
      })
    },
    [],
  )

  if (error && products.length === 0) {
    return <ScreenMessage title="No se pudo cargar" message={error} actionLabel="Reintentar" onAction={onReload} />
  }

  return (
    <FlatList
      contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
      data={products}
      extraData={visibleProductIds}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        isLoading ? (
          <SkeletonList variant="product" count={5} />
        ) : (
          <ScreenMessage title={emptyTitle} message={emptyMessage} />
        )
      }
      refreshControl={
        <RefreshControl
          colors={[colors.accent]}
          onRefresh={() => void onReload()}
          refreshing={isRefreshing}
          tintColor={colors.accent}
        />
      }
      onViewableItemsChanged={onViewableItemsChanged}
      renderItem={({ item, index }) => (
        <AppScrollRevealItem index={index} visible={visibleProductIds.has(item.id)}>
          <ProductRow
            onDelete={() => onDeleteProduct(item)}
            onEdit={() => onEditProduct(item)}
            onKardex={() => onViewKardex(item)}
            onToggleActive={() => onToggleProductActive(item)}
            onView={() => onViewProduct(item)}
            permissions={permissions}
            product={item}
          />
        </AppScrollRevealItem>
      )}
      showsVerticalScrollIndicator={false}
      style={styles.list}
      viewabilityConfig={viewabilityConfig}
    />
  )
}

function createStyles() {
  return StyleSheet.create({
    list: { flex: 1 },
    content: { flexGrow: 1 },
  })
}