import { Link } from "expo-router"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppSearchInput } from "../../components/app-search-input"
import { OptionSelector } from "../../components/option-selector"
import { ScreenHeader } from "../../components/screen-header"
import { useThemeStyles } from "../../theme-provider"
import type { MobileBranch, MobileClient, MobileProduct } from "../../types/mobile"

const paymentMethods = [
  { value: "efectivo", label: "Efectivo" },
  { value: "qr", label: "QR" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "transferencia", label: "Transferencia" },
]

const currency = new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB", maximumFractionDigits: 2 })

export function NewSaleView({
  products,
  branchOptions,
  branchId,
  clientName,
  clientSuggestions,
  clientSuggestionsLoading,
  clientLookupError,
  selectedClientId,
  search,
  selectedQuantities,
  paymentMethod,
  total,
  productsError,
  error,
  isSaving,
  onBranchChange,
  onClientNameChange,
  onSelectClient,
  onSearchChange,
  onPaymentMethodChange,
  onChangeQuantity,
  onSubmit,
  getAvailableStock,
  getPrice,
}: {
  products: MobileProduct[]
  branchOptions: MobileBranch[]
  branchId: string
  clientName: string
  clientSuggestions: MobileClient[]
  clientSuggestionsLoading: boolean
  clientLookupError: boolean
  selectedClientId: string | null
  search: string
  selectedQuantities: Record<string, number>
  paymentMethod: string
  total: number
  productsError: string | null
  error: string | null
  isSaving: boolean
  onBranchChange: (branchId: string) => void
  onClientNameChange: (value: string) => void
  onSelectClient: (client: MobileClient) => void
  onSearchChange: (value: string) => void
  onPaymentMethodChange: (value: string) => void
  onChangeQuantity: (product: MobileProduct, delta: number) => void
  onSubmit: () => void
  getAvailableStock: (product: MobileProduct) => number
  getPrice: (product: MobileProduct) => number
}) {
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        keyboardShouldPersistTaps="handled"
      >
        <Link href="/sales" asChild>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}>
            <View style={styles.backButtonContent}>
              <AppChevron direction="left" size={16} />
              <Text style={styles.backLabel}>Ventas</Text>
            </View>
          </Pressable>
        </Link>
        <ScreenHeader style={styles.screenHeader} subtitle="Registro de venta" title="Nueva venta" />

        {branchOptions.length > 1 ? (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Sucursal</Text>
            <OptionSelector
              accessibilityLabel="Seleccionar sucursal"
              onSelect={onBranchChange}
              options={branchOptions.map((branch) => ({ value: branch.id, label: branch.name }))}
              selectedValue={branchId}
            />
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Cliente</Text>
          <AppSearchInput
            accessibilityLabel="Buscar cliente registrado o escribir nombre"
            onChangeText={onClientNameChange}
            placeholder="Buscar cliente o escribir nombre"
            value={clientName}
          />
          {selectedClientId ? (
            <Text style={styles.clientHint}>Venta asociada al historial del cliente registrado.</Text>
          ) : clientSuggestionsLoading ? (
            <Text style={styles.clientHint}>Buscando clientes registrados…</Text>
          ) : clientLookupError ? (
            <Text style={styles.clientHint}>No se pudieron consultar clientes. Puedes continuar con un nombre manual.</Text>
          ) : clientName.trim() && clientSuggestions.length > 0 ? (
            <View style={styles.clientSuggestions}>
              {clientSuggestions.slice(0, 5).map((client) => {
                const name = `${client.firstName} ${client.lastName}`
                const details = [client.ci ? `CI ${client.ci}` : null, client.phone].filter(Boolean).join(" · ")

                return (
                  <Pressable
                    accessibilityLabel={`Seleccionar cliente ${name}`}
                    accessibilityRole="button"
                    key={client.id}
                    onPress={() => onSelectClient(client)}
                    style={({ pressed }) => [styles.clientSuggestion, pressed && styles.backPressed]}
                  >
                    <Text style={styles.clientSuggestionName}>{name}</Text>
                    {details ? <Text style={styles.clientSuggestionDetails}>{details}</Text> : null}
                  </Pressable>
                )
              })}
            </View>
          ) : clientName.trim() ? (
            <Text style={styles.clientHint}>Sin coincidencias. Si continúas, la venta no se sumará a un cliente registrado.</Text>
          ) : (
            <Text style={styles.clientHint}>Selecciona un cliente registrado para sumar esta venta a sus compras.</Text>
          )}
        </View>

        <AppScrollRevealGroup style={styles.fieldGroup}>
          <Text style={styles.sectionTitle}>Productos</Text>
          <AppSearchInput
            accessibilityLabel="Buscar productos para la venta"
            onChangeText={onSearchChange}
            placeholder="Buscar en el catálogo"
            value={search}
          />
          {productsError ? <Text style={styles.error}>{productsError}</Text> : null}
          {products.slice(0, 30).map((product, index) => (
            <AppScrollRevealItem index={index} key={product.id}>
              <View style={styles.productRow}>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{product.name}</Text>
                <Text style={styles.productMeta}>
                  {getAvailableStock(product)} disponibles · {currency.format(getPrice(product))}
                </Text>
              </View>
              <View style={styles.quantityControls}>
                <AppButton
                  accessibilityLabel={`Quitar ${product.name}`}
                  disabled={!selectedQuantities[product.id]}
                  onPress={() => onChangeQuantity(product, -1)}
                  size="compact"
                  variant="secondary"
                  style={styles.quantityButton}
                >
                  <Text style={styles.quantityButtonLabel}>−</Text>
                </AppButton>
                <Text style={styles.quantity}>{selectedQuantities[product.id] || 0}</Text>
                <AppButton
                  accessibilityLabel={`Agregar ${product.name}`}
                  disabled={getAvailableStock(product) <= (selectedQuantities[product.id] || 0)}
                  onPress={() => onChangeQuantity(product, 1)}
                  size="compact"
                  style={styles.addButton}
                >
                  <Text style={styles.addLabel}>＋</Text>
                </AppButton>
              </View>
              </View>
            </AppScrollRevealItem>
          ))}
        </AppScrollRevealGroup>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Método de pago</Text>
          <OptionSelector
            accessibilityLabel="Seleccionar método de pago"
            onSelect={onPaymentMethodChange}
            options={paymentMethods}
            selectedValue={paymentMethod}
          />
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{currency.format(total)}</Text>
        </View>
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
        <AppButton disabled={isSaving} onPress={onSubmit} size="large" style={styles.submitButton}>
          <Text style={styles.submitLabel}>{isSaving ? "Registrando…" : "Registrar venta"}</Text>
        </AppButton>
      </AppScrollRevealScrollView>
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingBottom: 36, paddingHorizontal: 20, paddingTop: 12 },
    backButton: { alignSelf: "flex-start", marginBottom: 20, paddingRight: 12, paddingVertical: 8 },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    backPressed: { opacity: 0.65 },
    backLabel: { color: colors.accent, fontSize: 13, fontWeight: "600" },
    screenHeader: { paddingBottom: 24, paddingTop: 0 },
    fieldGroup: { gap: 10, marginBottom: 22 },
    clientHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    clientSuggestions: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, overflow: "hidden" },
    clientSuggestion: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
    clientSuggestionName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    clientSuggestionDetails: { color: colors.muted, fontSize: 11, marginTop: 4 },
    label: { color: colors.text, fontSize: 12, fontWeight: "600" },
    sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
    productRow: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 8, minHeight: 70, paddingHorizontal: 12 },
    productInfo: { flex: 1 },
    productName: { color: colors.text, fontSize: 12, fontWeight: "600" },
    productMeta: { color: colors.muted, fontSize: 10, marginTop: 5 },
    quantityControls: { alignItems: "center", flexDirection: "row", gap: 8 },
    quantityButton: { height: 32, minHeight: 32, paddingHorizontal: 0, width: 32 },
    addButton: { height: 32, minHeight: 32, paddingHorizontal: 0, width: 32 },
    quantityButtonLabel: { color: colors.text, fontSize: 15, fontWeight: "700" },
    addLabel: { color: colors.accentText, fontSize: 15, fontWeight: "700" },
    quantity: { color: colors.text, fontSize: 12, minWidth: 16, textAlign: "center" },
    totalRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingVertical: 16 },
    totalLabel: { color: colors.muted, fontSize: 13 },
    totalValue: { color: colors.text, fontSize: 22, fontWeight: "700" },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    submitButton: { marginTop: 12 },
    submitLabel: { color: colors.accentText, fontSize: 14, fontWeight: "700" },
  })
}