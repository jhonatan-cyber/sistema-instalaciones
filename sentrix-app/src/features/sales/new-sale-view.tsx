import { useState } from "react"
import { Link } from "expo-router"
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
import { AppFormActions } from "../../components/app-form-sheet"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { AppSearchInput } from "../../components/app-search-input"
import { OptionSelector } from "../../components/option-selector"
import { ScreenHeader } from "../../components/screen-header"
import { useThemeStyles } from "../../theme-provider"
import type { MobileBranch, MobileClient, MobileProduct } from "../../types/mobile"
import { getSaleWizardStepError } from "./sale-wizard"

const paymentMethods = [
  { value: "efectivo", label: "Efectivo" },
  { value: "qr", label: "QR" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "transferencia", label: "Transferencia" },
]

const saleWizardSteps = ["Cliente", "Productos", "Resumen"] as const
const currency = new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB", maximumFractionDigits: 2 })

export function NewSaleView({
  products,
  selectedProducts,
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
  onCancel,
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
  selectedProducts: MobileProduct[]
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
  onCancel: () => void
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
  const [formStep, setFormStep] = useState(0)
  const [stepError, setStepError] = useState<string | null>(null)
  const branchName = branchOptions.find((branch) => branch.id === branchId)?.name ?? "Sucursal seleccionada"

  function getCurrentStepError(step: number) {
    return getSaleWizardStepError(step, {
      branchId,
      clientName,
      selectedProductCount: selectedProducts.length,
      total,
    })
  }

  function advanceStep() {
    const validationError = getCurrentStepError(formStep)
    if (validationError) {
      setStepError(validationError)
      return
    }
    setStepError(null)
    setFormStep((current) => Math.min(current + 1, saleWizardSteps.length - 1))
  }

  function submitSale() {
    for (let step = 0; step < saleWizardSteps.length; step += 1) {
      const validationError = getCurrentStepError(step)
      if (validationError) {
        setFormStep(step)
        setStepError(validationError)
        return
      }
    }
    setStepError(null)
    onSubmit()
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.formScreen}>
        <AppScrollRevealScrollView
          key={formStep}
          contentContainerStyle={[styles.content, { paddingBottom: 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.formPageScroll}
        >
          <Link href="/sales" asChild>
            <Pressable accessibilityRole="button" style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}>
              <View style={styles.backButtonContent}>
                <AppChevron direction="left" size={16} />
                <Text style={styles.backLabel}>Ventas</Text>
              </View>
            </Pressable>
          </Link>
          <ScreenHeader style={styles.screenHeader} subtitle="Registra una venta en tres pasos." title="Nueva venta" />
          <SaleStepper currentStep={formStep} onSelectStep={(step) => {
            setStepError(null)
            setFormStep(step)
          }} />

          <View style={styles.formFields}>
            {formStep === 0 ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Datos del cliente</Text>
                  <Text style={styles.sectionHint}>Asocia la venta a un cliente o escribe un nombre para continuar.</Text>
                </View>
                {branchOptions.length > 1 ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Sucursal</Text>
                    <OptionSelector
                      accessibilityLabel="Seleccionar sucursal"
                      onSelect={(value) => {
                        setStepError(null)
                        onBranchChange(value)
                      }}
                      options={branchOptions.map((branch) => ({ value: branch.id, label: branch.name }))}
                      selectedValue={branchId}
                    />
                  </View>
                ) : null}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Cliente</Text>
                  <AppSearchInput
                    accessibilityLabel="Buscar cliente registrado o escribir nombre"
                    onChangeText={(value) => {
                      setStepError(null)
                      onClientNameChange(value)
                    }}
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
                            onPress={() => {
                              setStepError(null)
                              onSelectClient(client)
                            }}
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
              </>
            ) : null}

            {formStep === 1 ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Productos</Text>
                  <Text style={styles.sectionHint}>Busca en el catálogo y elige las cantidades. Seleccionados: {selectedProducts.length}.</Text>
                </View>
                <AppSearchInput
                  accessibilityLabel="Buscar productos para la venta"
                  onChangeText={(value) => {
                    setStepError(null)
                    onSearchChange(value)
                  }}
                  placeholder="Buscar en el catálogo"
                  value={search}
                />
                {productsError ? <Text accessibilityRole="alert" style={styles.error}>{productsError}</Text> : null}
                {!products.length && !productsError ? <Text style={styles.clientHint}>No se encontraron productos.</Text> : null}
                <AppScrollRevealGroup style={styles.productList}>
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
                            onPress={() => {
                              setStepError(null)
                              onChangeQuantity(product, -1)
                            }}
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
                            onPress={() => {
                              setStepError(null)
                              onChangeQuantity(product, 1)
                            }}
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
              </>
            ) : null}

            {formStep === 2 ? (
              <>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>Revisión de la venta</Text>
                  <Text style={styles.sectionHint}>Confirma los datos, el método de pago y el total antes de registrar.</Text>
                </View>
                <View style={styles.totalSummary}>
                  <SummaryLine label="Cliente" value={clientName.trim()} styles={styles} />
                  <SummaryLine label="Sucursal" value={branchName} styles={styles} />
                  <SummaryLine label="Productos" value={String(selectedProducts.length)} styles={styles} />
                </View>
                {selectedProducts.map((product) => {
                  const quantity = selectedQuantities[product.id] || 0
                  const price = getPrice(product)
                  return (
                    <View key={product.id} style={styles.detailItem}>
                      <View style={styles.detailItemCopy}>
                        <Text numberOfLines={2} style={styles.detailItemName}>{product.name}</Text>
                        <Text style={styles.detailItemMeta}>{quantity} × {currency.format(price)}</Text>
                      </View>
                      <Text style={styles.detailItemTotal}>{currency.format(quantity * price)}</Text>
                    </View>
                  )
                })}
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
                  <Text style={styles.totalLabel}>Total de la venta</Text>
                  <Text style={styles.totalValue}>{currency.format(total)}</Text>
                </View>
              </>
            ) : null}

            {stepError ? <Text accessibilityRole="alert" style={styles.error}>{stepError}</Text> : null}
            {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
          </View>
        </AppScrollRevealScrollView>
        <View style={[styles.formFooter, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}>
          <AppFormActions
            cancelDisabled={isSaving}
            cancelLabel={formStep === 0 ? "Cancelar" : "Atrás"}
            onCancel={() => {
              setStepError(null)
              if (formStep === 0) onCancel()
              else setFormStep((current) => Math.max(current - 1, 0))
            }}
            onSubmit={() => {
              if (formStep === saleWizardSteps.length - 1) submitSale()
              else advanceStep()
            }}
            submitDisabled={isSaving}
            submitLabel={formStep === saleWizardSteps.length - 1 ? "Registrar venta" : "Continuar"}
            submitting={isSaving}
            submittingLabel="Registrando…"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function SaleStepper({
  currentStep,
  onSelectStep,
}: {
  currentStep: number
  onSelectStep: (step: number) => void
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <View accessibilityLabel={`Paso ${currentStep + 1} de ${saleWizardSteps.length}`} style={styles.stepper}>
      {saleWizardSteps.map((label, index) => {
        const isCurrent = index === currentStep
        const isComplete = index < currentStep
        const canNavigate = index < currentStep

        return (
          <View key={label} style={styles.stepperGroup}>
            {index < saleWizardSteps.length - 1 ? (
              <View style={[styles.stepperConnector, isComplete && styles.stepperConnectorComplete]} />
            ) : null}
            <Pressable
              accessibilityLabel={`Paso ${index + 1}: ${label}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canNavigate, selected: isCurrent }}
              disabled={!canNavigate}
              onPress={() => onSelectStep(index)}
              style={styles.stepperButton}
            >
              <View style={[styles.stepperCircle, isCurrent && styles.stepperCircleCurrent, isComplete && styles.stepperCircleComplete]}>
                <Text style={[styles.stepperNumber, isCurrent && styles.stepperNumberCurrent, isComplete && styles.stepperNumberComplete]}>
                  {isComplete ? "✓" : index + 1}
                </Text>
              </View>
              <Text numberOfLines={1} style={[styles.stepperLabel, isCurrent && styles.stepperLabelCurrent]}>{label}</Text>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

function SummaryLine({
  label,
  value,
  styles,
}: {
  label: string
  value: string
  styles: ReturnType<typeof createStyles>
}) {
  return (
    <View style={styles.summaryLine}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.summaryValue}>{value}</Text>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    formScreen: { flex: 1 },
    formPageScroll: { flex: 1 },
    content: { gap: 16, paddingHorizontal: 20, paddingTop: 12 },
    backButton: { alignSelf: "flex-start", paddingRight: 12, paddingVertical: 8 },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    backPressed: { opacity: 0.65 },
    backLabel: { color: colors.accentInk, fontSize: 13, fontWeight: "600" },
    screenHeader: { paddingBottom: 8, paddingTop: 0 },
    stepper: { alignItems: "center", backgroundColor: colors.background, flexDirection: "row", marginBottom: 4, paddingVertical: 8 },
    stepperGroup: { alignItems: "center", flex: 1, minWidth: 0, position: "relative" },
    stepperButton: { alignItems: "center", gap: 5, minWidth: 50, zIndex: 1 },
    stepperCircle: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderRadius: 999, borderWidth: 1, height: 28, justifyContent: "center", width: 28 },
    stepperCircleCurrent: { backgroundColor: colors.accent, borderColor: colors.accent },
    stepperCircleComplete: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
    stepperNumber: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    stepperNumberCurrent: { color: colors.accentText },
    stepperNumberComplete: { color: colors.accentInk },
    stepperLabel: { color: colors.muted, fontSize: 10, fontWeight: "600", textAlign: "center" },
    stepperLabelCurrent: { color: colors.text },
    stepperConnector: { backgroundColor: colors.border, height: StyleSheet.hairlineWidth, left: "50%", position: "absolute", top: 14, width: "100%" },
    stepperConnectorComplete: { backgroundColor: colors.accent },
    formFields: { gap: 16 },
    sectionHeading: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4, paddingBottom: 8, paddingTop: 4 },
    fieldGroup: { gap: 10 },
    clientHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    clientSuggestions: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, overflow: "hidden" },
    clientSuggestion: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
    clientSuggestionName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    clientSuggestionDetails: { color: colors.muted, fontSize: 11, marginTop: 4 },
    label: { color: colors.text, fontSize: 12, fontWeight: "600" },
    sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
    sectionHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    productList: { gap: 8 },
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
    totalSummary: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 10, padding: 14 },
    summaryLine: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    summaryLabel: { color: colors.muted, fontSize: 12 },
    summaryValue: { color: colors.text, flexShrink: 1, fontSize: 12, fontWeight: "600", textAlign: "right" },
    detailItem: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 10, justifyContent: "space-between", paddingVertical: 10 },
    detailItemCopy: { flex: 1, gap: 3, minWidth: 0 },
    detailItemName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    detailItemMeta: { color: colors.muted, fontSize: 11 },
    detailItemTotal: { color: colors.text, fontSize: 12, fontWeight: "700" },
    totalRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingVertical: 16 },
    totalLabel: { color: colors.muted, fontSize: 13 },
    totalValue: { color: colors.text, fontSize: 22, fontWeight: "700" },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    formFooter: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingTop: 12 },
  })
}