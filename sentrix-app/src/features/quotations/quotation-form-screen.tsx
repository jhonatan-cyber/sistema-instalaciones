import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native"
import { AppFormActions } from "../../components/app-form-sheet.tsx"
import { AppSelect } from "../../components/app-select"
import { AppTextInput } from "../../components/app-text-input"
import type { MobileQuotation } from "../../types/mobile"
import type { ThemeColors } from "../../theme"
import { QuotationDatePicker } from "./quotation-date-picker"
import { QuotationFormProductsStep } from "./quotation-form-products-step"
import {
  AmountField,
  QuotationStepper,
  quotationWizardSteps,
  SummaryLine,
} from "./quotation-view-components"
import type { QuotationDraft, QuotationItemDraft } from "./quotation-form-model"
import { parseNumber } from "./quotation-form-model"
import type { QuotationViewStyles } from "./quotation-view-styles"
import { formatCurrency } from "./quotation-view-utils"

type SelectOption = { value: string; label: string }

export function QuotationFormScreen({
  clientLoadError,
  clientOptions,
  colors,
  draft,
  editingQuotation,
  formError,
  formScrollRef,
  formStep,
  isLoadingFormData,
  isManualClient,
  isSaving,
  onAdvanceFormStep,
  onAddItem,
  onCancelOrBack,
  onChangeManualClient,
  onGoToFormStep,
  onOpenProductPicker,
  onRemoveItem,
  onSave,
  onSelectClient,
  onToggleManualItem,
  onUpdateDraft,
  onUpdateItem,
  styles,
  tabBarContentPadding,
  totals,
}: {
  clientLoadError: string | null
  clientOptions: SelectOption[]
  colors: ThemeColors
  draft: QuotationDraft
  editingQuotation: MobileQuotation | null
  formError: string | null
  formScrollRef: { current: ScrollViewInstance | null }
  formStep: number
  isLoadingFormData: boolean
  isManualClient: boolean
  isSaving: boolean
  onAdvanceFormStep: () => void
  onAddItem: () => void
  onCancelOrBack: () => void
  onChangeManualClient: (value: boolean) => void
  onGoToFormStep: (step: number) => void
  onOpenProductPicker: (index: number) => void
  onRemoveItem: (index: number) => void
  onSave: () => void
  onSelectClient: (value: string) => void
  onToggleManualItem: (index: number, isManual: boolean) => void
  onUpdateDraft: <K extends keyof QuotationDraft>(
    key: K,
    value: QuotationDraft[K],
  ) => void
  onUpdateItem: (index: number, patch: Partial<QuotationItemDraft>) => void
  styles: QuotationViewStyles
  tabBarContentPadding: number
  totals: { subtotal: number; tax: number; total: number }
}) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.formScreen}
    >
      <View style={styles.formPageHeader}>
        <View style={styles.formPageHeading}>
          <Text accessibilityRole="header" style={styles.formPageTitle}>
            {editingQuotation ? "Editar cotización" : "Nueva cotización"}
          </Text>
          <Text style={styles.formPageSubtitle}>
            {editingQuotation
              ? "Actualiza los datos y productos de la propuesta."
              : "Completa los datos del cliente y los importes."}
          </Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.formPageContent}
        keyboardShouldPersistTaps="handled"
        ref={formScrollRef}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        style={styles.formPageScroll}
      >
        <QuotationStepper
          currentStep={formStep}
          onSelectStep={onGoToFormStep}
          styles={styles}
        />
        <View style={styles.formFields}>
          {isLoadingFormData ? (
            <Text style={styles.loadingHint}>
              Cargando clientes y sucursales…
            </Text>
          ) : null}
          {formStep === 0 ? (
            <>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Datos del cliente</Text>
                <Text style={styles.sectionHint}>
                  Selecciona un cliente registrado o ingresa sus datos.
                </Text>
              </View>
              <View style={styles.formField}>
                <View style={styles.clientModeRow}>
                  <View style={styles.clientModeCopy}>
                    <Text style={styles.fieldLabel}>
                      {isManualClient ? "Ingreso manual" : "Cliente registrado"}
                    </Text>
                    <Text style={styles.clientModeHint}>
                      {isManualClient
                        ? "Escribe el nombre y teléfono del cliente."
                        : "Selecciona un cliente de la lista."}
                    </Text>
                  </View>
                  <Switch
                    accessibilityLabel="Ingresar los datos del cliente manualmente"
                    ios_backgroundColor={colors.border}
                    onValueChange={onChangeManualClient}
                    trackColor={{ false: colors.border, true: colors.accent }}
                    value={isManualClient}
                  />
                </View>
                {isManualClient ? (
                  <>
                    <Text style={styles.fieldLabel}>Nombre del cliente *</Text>
                    <AppTextInput
                      accessibilityLabel="Nombre del cliente"
                      autoCapitalize="words"
                      onChangeText={(clientName) =>
                        onUpdateDraft("clientName", clientName)
                      }
                      placeholder="Nombre del cliente"
                      value={draft.clientName}
                    />
                    <AppTextInput
                      accessibilityLabel="Teléfono del cliente"
                      keyboardType="phone-pad"
                      onChangeText={(clientPhone) =>
                        onUpdateDraft("clientPhone", clientPhone)
                      }
                      placeholder="Teléfono (opcional)"
                      value={draft.clientPhone}
                    />
                  </>
                ) : (
                  <>
                    <AppSelect
                      label="Cliente *"
                      onSelect={onSelectClient}
                      options={clientOptions}
                      searchable
                      selectedValue={draft.clientId}
                    />
                    {clientLoadError ? (
                      <Text
                        accessibilityRole="alert"
                        style={styles.errorMessage}
                      >
                        {clientLoadError}
                      </Text>
                    ) : null}
                    {!isLoadingFormData &&
                    !clientLoadError &&
                    clientOptions.length === 0 ? (
                      <Text style={styles.sectionHint}>
                        No hay clientes registrados para seleccionar.
                      </Text>
                    ) : null}
                  </>
                )}
              </View>
            </>
          ) : null}

          {formStep === 1 ? (
            <QuotationFormProductsStep
              colors={colors}
              draft={draft}
              editingQuotation={editingQuotation}
              onAddItem={onAddItem}
              onOpenProductPicker={onOpenProductPicker}
              onRemoveItem={onRemoveItem}
              onToggleManualItem={onToggleManualItem}
              onUpdateItem={onUpdateItem}
              styles={styles}
            />
          ) : null}

          {formStep === 2 ? (
            <>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>
                  Revisión de la cotización
                </Text>
                <Text style={styles.sectionHint}>
                  Verifica el cliente y los productos antes de guardar.
                </Text>
              </View>
              <View style={styles.totalSummary}>
                <SummaryLine
                  label="Cliente"
                  value={draft.clientName.trim() || "Cliente no registrado"}
                  styles={styles}
                />
                {draft.clientPhone.trim() ? (
                  <SummaryLine
                    label="Teléfono"
                    value={draft.clientPhone.trim()}
                    styles={styles}
                  />
                ) : null}
                <SummaryLine
                  label="Productos"
                  value={String(draft.items.length)}
                  styles={styles}
                />
              </View>
              {draft.items.map((item, index) => (
                <View
                  key={`${editingQuotation?.id ?? "new"}-review-${index}`}
                  style={styles.detailItem}
                >
                  <View style={styles.detailItemCopy}>
                    <Text numberOfLines={2} style={styles.detailItemName}>
                      {item.productName.trim() || `Producto ${index + 1}`}
                    </Text>
                    <Text style={styles.detailItemMeta}>
                      {item.quantity} ×{" "}
                      {formatCurrency(parseNumber(item.price))}
                    </Text>
                  </View>
                  <Text style={styles.detailItemTotal}>
                    {formatCurrency(
                      parseNumber(item.quantity) * parseNumber(item.price),
                    )}
                  </Text>
                </View>
              ))}
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Resumen y vigencia</Text>
                <Text style={styles.sectionHint}>
                  El IVA se aplica al subtotal más envío e instalación.
                </Text>
              </View>
              <View style={styles.itemNumericRow}>
                <AmountField
                  label="Descuento"
                  value={draft.discount}
                  onChange={(value) => onUpdateDraft("discount", value)}
                  styles={styles}
                />
                <AmountField
                  label="Envío"
                  value={draft.shippingCost}
                  onChange={(value) => onUpdateDraft("shippingCost", value)}
                  styles={styles}
                />
              </View>
              <View style={styles.itemNumericRow}>
                <AmountField
                  label="Instalación"
                  value={draft.installationCost}
                  onChange={(value) => onUpdateDraft("installationCost", value)}
                  styles={styles}
                />
                <AmountField
                  label="IVA (%)"
                  value={draft.iva}
                  onChange={(value) => onUpdateDraft("iva", value)}
                  styles={styles}
                />
              </View>
              <View style={styles.totalSummary}>
                <SummaryLine
                  label="Subtotal productos"
                  value={formatCurrency(totals.subtotal)}
                  styles={styles}
                />
                <SummaryLine
                  label="IVA"
                  value={formatCurrency(totals.tax)}
                  styles={styles}
                />
                <SummaryLine
                  label="Total"
                  value={formatCurrency(totals.total)}
                  styles={styles}
                  highlight
                />
              </View>
              <View style={styles.formField}>
                <QuotationDatePicker
                  colors={colors}
                  onChange={(validUntil) =>
                    onUpdateDraft("validUntil", validUntil)
                  }
                  styles={styles}
                  value={draft.validUntil}
                />
              </View>
              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Detalle de instalación</Text>
                <AppTextInput
                  accessibilityLabel="Detalle de instalación"
                  multiline
                  onChangeText={(installationDetail) =>
                    onUpdateDraft("installationDetail", installationDetail)
                  }
                  placeholder="Detalle opcional"
                  style={styles.multilineInput}
                  value={draft.installationDetail}
                />
              </View>
              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Notas</Text>
                <AppTextInput
                  accessibilityLabel="Notas de la cotización"
                  multiline
                  onChangeText={(notes) => onUpdateDraft("notes", notes)}
                  placeholder="Información adicional (opcional)"
                  style={styles.multilineInput}
                  value={draft.notes}
                />
              </View>
            </>
          ) : null}
          {formError ? (
            <Text accessibilityRole="alert" style={styles.errorMessage}>
              {formError}
            </Text>
          ) : null}
        </View>
      </ScrollView>
      <View
        style={[styles.formFooter, { paddingBottom: tabBarContentPadding }]}
      >
        <AppFormActions
          cancelDisabled={isSaving}
          cancelLabel={formStep === 0 ? "Cancelar" : "Atrás"}
          onCancel={onCancelOrBack}
          onSubmit={() => {
            if (formStep === quotationWizardSteps.length - 1) onSave()
            else onAdvanceFormStep()
          }}
          submitDisabled={isLoadingFormData}
          submitLabel={
            formStep === quotationWizardSteps.length - 1
              ? editingQuotation
                ? "Guardar cambios"
                : "Crear cotización"
              : "Continuar"
          }
          submitting={isSaving}
        />
      </View>
    </KeyboardAvoidingView>
  )
}
