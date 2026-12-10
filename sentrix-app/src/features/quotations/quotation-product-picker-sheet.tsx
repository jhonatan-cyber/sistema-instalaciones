import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native"
import { AppButton } from "../../components/app-button"
import { AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppSearchInput } from "../../components/app-search-input"
import type { QuotationProductOption } from "./quotation-products"
import type { QuotationViewStyles } from "./quotation-view-styles"
import { formatCurrency } from "./quotation-view-utils"
import type { ThemeColors } from "../../theme"

export function QuotationProductPickerSheet({
  colors,
  isLoadingMoreProducts,
  isProductPickerOpen,
  isSearchingProducts,
  onChangeProductSearch,
  onChooseProduct,
  onClose,
  onLoadNextProducts,
  productLoadMoreError,
  productLookupError,
  productOptions,
  productPickerIndex,
  productSearch,
  selectedProductId,
  styles,
}: {
  colors: ThemeColors
  isLoadingMoreProducts: boolean
  isProductPickerOpen: boolean
  isSearchingProducts: boolean
  onChangeProductSearch: (search: string) => void
  onChooseProduct: (value: string) => void
  onClose: () => void
  onLoadNextProducts: () => void
  productLoadMoreError: string | null
  productLookupError: string | null
  productOptions: QuotationProductOption[]
  productPickerIndex: number | null
  productSearch: string
  selectedProductId: string | null
  styles: QuotationViewStyles
}) {
  return (
    <AppFormSheet
      footer={
        <Text style={styles.productPickerHint}>
          La selección se aplicará al producto{" "}
          {productPickerIndex === null ? "" : productPickerIndex + 1}.
        </Text>
      }
      onClose={onClose}
      scrollable={false}
      subtitle="Busca y selecciona un producto del catálogo."
      title="Buscar producto"
      visible={isProductPickerOpen}
    >
      <View style={styles.productPickerContent}>
        <AppSearchInput
          accessibilityLabel="Buscar productos del catálogo"
          onChangeText={onChangeProductSearch}
          placeholder="Buscar productos"
          value={productSearch}
        />
        {isSearchingProducts ? (
          <Text style={styles.loadingHint}>Buscando productos…</Text>
        ) : null}
        {productLookupError ? (
          <Text accessibilityRole="alert" style={styles.errorMessage}>
            {productLookupError}
          </Text>
        ) : null}
        <FlatList
          data={productOptions}
          keyExtractor={(product) => product.value}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            !isSearchingProducts && !productLookupError ? (
              <Text style={styles.loadingHint}>
                No se encontraron productos.
              </Text>
            ) : undefined
          }
          ListFooterComponent={
            isLoadingMoreProducts ? (
              <ActivityIndicator
                color={colors.accent}
                style={styles.productPickerLoadingMore}
              />
            ) : productLoadMoreError ? (
              <View style={styles.productPickerRetry}>
                <Text accessibilityRole="alert" style={styles.errorMessage}>
                  {productLoadMoreError}
                </Text>
                <AppButton
                  onPress={onLoadNextProducts}
                  size="compact"
                  variant="secondary"
                >
                  <Text style={styles.secondaryButtonLabel}>Reintentar</Text>
                </AppButton>
              </View>
            ) : undefined
          }
          onEndReached={onLoadNextProducts}
          onEndReachedThreshold={0.4}
          renderItem={({ item: product }) => {
            const isSelected = selectedProductId === product.value
            return (
              <Pressable
                accessibilityLabel={`${product.name}, ${formatCurrency(product.price)}`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => onChooseProduct(product.value)}
                style={styles.productPickerOption}
              >
                <View style={styles.productPickerOptionCopy}>
                  <Text
                    numberOfLines={2}
                    style={styles.productPickerOptionName}
                  >
                    {product.name}
                  </Text>
                  <Text style={styles.productPickerOptionPrice}>
                    {formatCurrency(product.price)}
                  </Text>
                </View>
                <Text style={styles.productPickerOptionAction}>
                  {isSelected ? "✓" : "+"}
                </Text>
              </Pressable>
            )
          }}
          showsVerticalScrollIndicator={false}
          style={styles.productPickerList}
          contentContainerStyle={styles.productPickerListContent}
        />
      </View>
    </AppFormSheet>
  )
}
