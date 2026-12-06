import { useCallback, useMemo, useState } from "react"
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type FlatListProps } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import type { ImagePickerAsset } from "expo-image-picker"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
import { CatalogProductList } from "../../components/catalog-product-list"
import { AppFab } from "../../components/app-fab"
import { AppScrollRevealItem } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { SkeletonList } from "../../components/skeleton-loader"
import { ProductCreateSheet } from "./product-create-sheet"
import { ScreenMessage } from "../../components/screen-message"
import { ScreenHeader } from "../../components/screen-header"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { getCategoryProductCount } from "./category-view-model"
import { getProductSearchSuggestions, matchesProductSearch } from "./product-search"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { InventoryImportSheet } from "./inventory-import-sheet"
import type {
  MobileCategory,
  MobileCategorySummary,
  MobileProduct,
  MobileProductDeleteResult,
  MobileProductFeaturesResponse,
  MobileProductFormOptions,
  MobileProductImageSuggestion,
  MobileProductInput,
  MobileProductPermissions,
  MobileProductSuggestionInput,
} from "../../types/mobile"

export function InventoryView({
  categories,
  categoriesError,
  areCategoriesLoading,
  areCategoriesRefreshing,
  products,
  isLoading,
  isRefreshing,
  error,
  canCreateProduct,
  productPermissions,
  productSearchText,
  onReload,
  onReloadCategories,
  onProductSearchChange,
  onCreateProduct,
  formOptions,
  isLoadingFormOptions,
  formOptionsError,
  onLoadFormOptions,
  onUpdateProduct,
  onSetProductActive,
  onDeleteProduct,
  onViewProduct,
  onViewKardex,
  onUploadProductPhoto,
  onSuggestProductFeatures,
  onSuggestProductImages,
  onSelectCategory,
  onSelectAllCategories,
  selectedCategory,
  token,
}: {
  categories: MobileCategory[]
  categoriesError: string | null
  areCategoriesLoading: boolean
  areCategoriesRefreshing: boolean
  products: MobileProduct[]
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  canCreateProduct: boolean
  productPermissions: MobileProductPermissions
  productSearchText: string
  onReload: () => void
  onReloadCategories: () => void
  onProductSearchChange: (value: string) => void
  onCreateProduct: (input: MobileProductInput) => Promise<void>
  formOptions: MobileProductFormOptions | null
  isLoadingFormOptions: boolean
  formOptionsError: string | null
  onLoadFormOptions: () => void
  onUpdateProduct: (productId: string, input: MobileProductInput) => Promise<void>
  onSetProductActive: (productId: string, active: boolean) => Promise<void>
  onDeleteProduct: (productId: string) => Promise<MobileProductDeleteResult>
  onViewProduct: (product: MobileProduct) => void
  onViewKardex: (product: MobileProduct) => void
  onUploadProductPhoto: (asset: ImagePickerAsset) => Promise<string>
  onSuggestProductFeatures: (input: MobileProductSuggestionInput) => Promise<MobileProductFeaturesResponse>
  onSuggestProductImages: (input: MobileProductSuggestionInput) => Promise<{ suggestions: MobileProductImageSuggestion[] }>
  onSelectCategory: (categoryId: string) => void
  onSelectAllCategories: () => void
  selectedCategory: MobileCategorySummary | null
  token: string | null
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [isProductFormOpen, setIsProductFormOpen] = useState(false)
  const [isInventoryImportOpen, setIsInventoryImportOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<MobileProduct | null>(null)
  const [pendingAction, setPendingAction] = useState<{
    product: MobileProduct
    action: "delete" | "toggle"
  } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isActionWorking, setIsActionWorking] = useState(false)
  const [searchText, setSearchText] = useState("")
  const query = searchText.trim().toLocaleLowerCase()
  const filteredProducts = useMemo(
    () => products.filter((product) => matchesProductSearch(product, productSearchText)),
    [products, productSearchText],
  )
  const productSuggestions = useMemo(
    () => getProductSearchSuggestions(products, productSearchText),
    [products, productSearchText],
  )
  const filteredCategories = useMemo(
    () => categories.filter((category) => `${category.name} ${category.description ?? ""}`.toLocaleLowerCase().includes(query)),
    [categories, query],
  )
  const [visibleCategoryIds, setVisibleCategoryIds] = useState<Set<string>>(() => new Set())
  const categoryViewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 5 }), [])
  const onCategoryViewableItemsChanged = useCallback<NonNullable<FlatListProps<MobileCategory>["onViewableItemsChanged"]>>(
    ({ viewableItems }) => {
      setVisibleCategoryIds((current) => {
        const newlyVisibleIds = viewableItems.map(({ item }) => item.id).filter((id) => !current.has(id))
        return newlyVisibleIds.length ? new Set([...current, ...newlyVisibleIds]) : current
      })
    },
    [],
  )

  async function confirmProductAction() {
    if (!pendingAction) return
    setIsActionWorking(true)
    setActionError(null)
    try {
      if (pendingAction.action === "delete") {
        const result = await onDeleteProduct(pendingAction.product.id)
        showToast(result.message || "Producto eliminado correctamente.", "success")
      } else {
        const activate = pendingAction.product.active === false
        await onSetProductActive(pendingAction.product.id, activate)
        showToast(activate ? "Producto activado correctamente." : "Producto desactivado correctamente.", "success")
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "No se pudo completar la acción.")
    } finally {
      setIsActionWorking(false)
    }
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <View style={styles.headerRow}>
        <ScreenHeader
          style={styles.screenHeader}
          title={selectedCategory?.name ?? "Inventario"}
          subtitle={selectedCategory ? "Existencias de la categoría seleccionada." : "Selecciona una categoría para consultar sus existencias."}
        />
        <AppButton onPress={() => setIsInventoryImportOpen(true)} style={styles.importButton} variant="secondary">
          <Text style={styles.importButtonLabel}>Importar CSV</Text>
        </AppButton>
      </View>
      {selectedCategory ? (
        <>
          <AppButton onPress={onSelectAllCategories} style={styles.allCategoriesButton}>
            <View style={styles.backButtonContent}>
              <AppChevron direction="left" size={16} tintColor={colors.accentText} />
              <Text style={styles.backButtonLabel}>Categorías</Text>
            </View>
          </AppButton>
          <AppSearchInput
            accessibilityLabel="Buscar productos"
            containerStyle={styles.productSearch}
            onChangeText={onProductSearchChange}
            placeholder="Nombre, marca, código, precio..."
            returnKeyType="search"
            value={productSearchText}
          />
          {productSuggestions.length > 0 ? (
            <View style={styles.suggestions}>
              <Text style={styles.suggestionHeading}>Coincidencias</Text>
              <ScrollView contentContainerStyle={styles.suggestionList} horizontal showsHorizontalScrollIndicator={false}>
                {productSuggestions.map((product) => (
                  <Pressable
                    accessibilityLabel={`Buscar ${product.name}`}
                    accessibilityRole="button"
                    key={product.id}
                    onPress={() => onProductSearchChange(product.name)}
                    style={({ pressed }) => [styles.suggestionOption, pressed && styles.suggestionPressed]}
                  >
                    <Text numberOfLines={1} style={styles.suggestionName}>{product.name}</Text>
                    <Text numberOfLines={1} style={styles.suggestionDetail}>{product.code || "Sin código"}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}
          <CatalogProductList
            emptyMessage={productSearchText.trim()
              ? "Prueba con otras palabras o busca por marca, categoría, proveedor, código o precio."
              : "No encontramos productos en esta categoría y sucursal."}
            emptyTitle={productSearchText.trim() ? "Sin coincidencias" : "Inventario vacío"}
            error={error}
            isLoading={isLoading}
            isRefreshing={isRefreshing}
            onReload={onReload}
            permissions={productPermissions}
            onViewProduct={onViewProduct}
            onViewKardex={onViewKardex}
            onEditProduct={(product) => {
              setIsProductFormOpen(false)
              setEditingProduct(product)
              onLoadFormOptions()
            }}
            onToggleProductActive={(product) => {
              setActionError(null)
              setPendingAction({ product, action: "toggle" })
            }}
            onDeleteProduct={(product) => {
              setActionError(null)
              setPendingAction({ product, action: "delete" })
            }}
            products={filteredProducts}
          />
          {canCreateProduct ? (
            <AppFab accessibilityLabel="Agregar producto" onPress={() => {
              setEditingProduct(null)
              setIsProductFormOpen(true)
              onLoadFormOptions()
            }} />
          ) : null}
          {isProductFormOpen || editingProduct ? (
            <ProductCreateSheet
              categories={categories}
              formOptions={formOptions}
              isLoadingOptions={isLoadingFormOptions}
              optionsError={formOptionsError}
              key={editingProduct?.id ?? "new-product"}
              onLoadOptions={onLoadFormOptions}
              onClose={() => {
                setIsProductFormOpen(false)
                setEditingProduct(null)
              }}
              onSubmit={(input) => editingProduct
                ? onUpdateProduct(editingProduct.id, input)
                : onCreateProduct(input)}
              onSuggestFeatures={onSuggestProductFeatures}
              onSuggestImages={onSuggestProductImages}
              onUploadPhoto={onUploadProductPhoto}
              product={editingProduct ?? undefined}
              selectedCategory={selectedCategory}
            />
          ) : null}
        </>
      ) : (
        <FlatList
          contentContainerStyle={[styles.categoryList, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
          data={filteredCategories}
          extraData={visibleCategoryIds}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={areCategoriesLoading && categories.length === 0 ? (
            <SkeletonList count={4} />
          ) : categories.length > 0 ? (
            <ScreenMessage title="Sin resultados" message="Prueba con otro nombre o descripción." />
          ) : categoriesError ? (
            <ScreenMessage title="No se pudieron cargar las categorías" message={categoriesError} actionLabel="Reintentar" onAction={onReloadCategories} />
          ) : (
            <ScreenMessage title="Sin categorías" message="No hay categorías registradas para mostrar en el inventario." />
          )}
          ListHeaderComponent={(
            <>
              <AppSearchInput
                accessibilityLabel="Buscar categorías"
                containerStyle={styles.searchInput}
                onChangeText={setSearchText}
                placeholder="Nombre o descripción"
                returnKeyType="search"
                value={searchText}
              />
              {categoriesError && categories.length > 0 ? (
                <Text style={styles.offlineNotice}>Mostrando las categorías guardadas. No se pudo actualizar: {categoriesError}</Text>
              ) : null}
            </>
          )}
          refreshControl={(
            <RefreshControl
              colors={[colors.accent]}
              onRefresh={onReloadCategories}
              refreshing={areCategoriesRefreshing}
              tintColor={colors.accent}
            />
          )}
          renderItem={({ item, index }) => {
            const productCount = getCategoryProductCount(item)
            return (
              <AppScrollRevealItem index={index} visible={visibleCategoryIds.has(item.id)}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onSelectCategory(item.id)}
                  style={({ pressed }) => [styles.categoryCard, pressed && styles.categoryCardPressed]}
                >
                  <View style={styles.categoryMain}>
                    <View style={styles.categoryCopy}>
                      <Text style={styles.categoryName}>{item.name}</Text>
                      <Text numberOfLines={2} style={styles.categoryDescription}>{item.description || "Sin descripción"}</Text>
                    </View>
                    <View style={styles.productCount}>
                      <Text style={styles.productCountValue}>{productCount}</Text>
                      <Text style={styles.productCountLabel}>
                        {productCount === 1 ? "producto" : "productos"}
                      </Text>
                    </View>
                    <AppChevron direction="right" tintColor={colors.muted} />
                  </View>
                </Pressable>
              </AppScrollRevealItem>
            )
          }}
          onViewableItemsChanged={onCategoryViewableItemsChanged}
          showsVerticalScrollIndicator={false}
          viewabilityConfig={categoryViewabilityConfig}
        />
      )}
      <ConfirmActionDialog
        open={pendingAction !== null}
        title={getProductActionTitle(pendingAction)}
        description={getProductActionMessage(pendingAction)}
        confirmLabel={isActionWorking ? "Procesando…" : getProductActionLabel(pendingAction)}
        confirmVariant={pendingAction?.action === "delete" ? "danger" : "primary"}
        errorMessage={actionError}
        isLoading={isActionWorking}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void confirmProductAction()}
      />
      <InventoryImportSheet
        onClose={() => setIsInventoryImportOpen(false)}
        onImported={() => {
          void onReload()
          void onReloadCategories()
        }}
        token={token}
        visible={isInventoryImportOpen}
      />
    </SafeAreaView>
  )
}

function getProductActionLabel(action: { product: MobileProduct; action: "delete" | "toggle" } | null) {
  if (!action || action.action === "delete") return "Eliminar"
  return action.product.active === false ? "Activar" : "Desactivar"
}

function getProductActionTitle(action: { product: MobileProduct; action: "delete" | "toggle" } | null) {
  if (!action) return "Confirmar acción"
  return `${getProductActionLabel(action)} producto`
}

function getProductActionMessage(action: { product: MobileProduct; action: "delete" | "toggle" } | null) {
  if (!action) return ""
  if (action.action === "delete") {
    return `¿Eliminar «${action.product.name}» de todas las sucursales? También se borrarán las referencias históricas vinculadas a ventas, compras y movimientos.`
  }
  return action.product.active === false
    ? `¿Activar «${action.product.name}»?`
    : `¿Desactivar «${action.product.name}»?`
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    headerRow: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    screenHeader: { flex: 1 },
    importButton: { flexShrink: 0 },
    importButtonLabel: { color: colors.text, fontSize: 11, fontWeight: "600" },
    allCategoriesButton: { marginBottom: 16, width: "100%" },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    backButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    categoryList: { flexGrow: 1, paddingBottom: 24 },
    searchInput: { marginBottom: 16 },
    productSearch: { marginBottom: 12 },
    suggestions: { marginBottom: 12 },
    suggestionHeading: { color: colors.muted, fontSize: 11, fontWeight: "600", marginBottom: 7 },
    suggestionList: { gap: 8 },
    suggestionOption: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, gap: 3, maxWidth: 220, minWidth: 150, paddingHorizontal: 12, paddingVertical: 9 },
    suggestionPressed: { backgroundColor: colors.surfaceRaised },
    suggestionName: { color: colors.text, fontSize: 12, fontWeight: "700" },
    suggestionDetail: { color: colors.muted, fontSize: 10 },
    categoryCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, marginBottom: 12, overflow: "hidden" },
    categoryCardPressed: { backgroundColor: colors.surfaceRaised },
    categoryMain: { alignItems: "center", flexDirection: "row", gap: 12, padding: 16 },
    categoryCopy: { flex: 1 },
    categoryName: { color: colors.text, fontSize: 15, fontWeight: "700" },
    categoryDescription: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
    productCount: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: 12, minWidth: 56, paddingHorizontal: 10, paddingVertical: 7 },
    productCountValue: { color: colors.text, fontSize: 14, fontWeight: "700" },
    productCountLabel: { color: colors.muted, fontSize: 9, marginTop: 2 },
    offlineNotice: { color: colors.muted, fontSize: 11, lineHeight: 16, marginBottom: 12 },
  })
}