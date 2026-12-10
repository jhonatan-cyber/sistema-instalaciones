import { Pressable, Text, View } from "react-native"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppTextInput } from "../../components/app-text-input"
import type { MobileQuotation } from "../../types/mobile"
import {
  calculateQuotationTotals,
  getEffectiveQuotationStatus,
} from "./quotation-view-model"
import type { QuotationViewStyles } from "./quotation-view-styles"
import {
  formatCurrency,
  formatDate,
  getStatusLabel,
} from "./quotation-view-utils"

export const quotationWizardSteps = ["Cliente", "Productos", "Resumen"] as const

export function QuotationStepper({
  currentStep,
  onSelectStep,
  styles,
}: {
  currentStep: number
  onSelectStep: (step: number) => void
  styles: QuotationViewStyles
}) {
  return (
    <View
      accessibilityLabel={`Paso ${currentStep + 1} de ${quotationWizardSteps.length}`}
      style={styles.stepper}
    >
      {quotationWizardSteps.map((label, index) => {
        const isCurrent = index === currentStep
        const isComplete = index < currentStep
        const canNavigate = index < currentStep

        return (
          <View key={label} style={styles.stepperGroup}>
            {index < quotationWizardSteps.length - 1 ? (
              <View
                style={[
                  styles.stepperConnector,
                  isComplete && styles.stepperConnectorComplete,
                ]}
              />
            ) : null}
            <Pressable
              accessibilityLabel={`Paso ${index + 1}: ${label}`}
              accessibilityRole="button"
              accessibilityState={{
                disabled: !canNavigate,
                selected: isCurrent,
              }}
              disabled={!canNavigate}
              onPress={() => onSelectStep(index)}
              style={styles.stepperButton}
            >
              <View
                style={[
                  styles.stepperCircle,
                  isCurrent && styles.stepperCircleCurrent,
                  isComplete && styles.stepperCircleComplete,
                ]}
              >
                <Text
                  style={[
                    styles.stepperNumber,
                    isCurrent && styles.stepperNumberCurrent,
                    isComplete && styles.stepperNumberComplete,
                  ]}
                >
                  {isComplete ? "✓" : index + 1}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.stepperLabel,
                  isCurrent && styles.stepperLabelCurrent,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

export function QuotationCard({
  onConvert,
  onDelete,
  onEdit,
  onView,
  quotation,
  styles,
}: {
  onConvert: () => void
  onDelete: () => void
  onEdit: () => void
  onView: () => void
  quotation: MobileQuotation
  styles: QuotationViewStyles
}) {
  const status = getEffectiveQuotationStatus(quotation)
  const conversionTotal = calculateQuotationTotals(
    quotation.items.map((item) => ({
      quantity: item.quantity,
      price: item.price,
    })),
    {
      discount: quotation.discount,
      shippingCost: 0,
      installationCost: 0,
      iva: quotation.iva,
    },
  ).total
  const hasRegisteredItems =
    quotation.items.length > 0 &&
    quotation.items.every((item) => Boolean(item.productId))
  const canConvert =
    status === "activa" && hasRegisteredItems && conversionTotal > 0
  const canModify = status !== "vendida"

  return (
    <AppListCard style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderCopy}>
          <Text style={styles.cardDate}>{formatDate(quotation.date)}</Text>
          <Text numberOfLines={2} style={styles.cardClient}>
            {quotation.clientName || "Cliente no registrado"}
          </Text>
          <Text numberOfLines={1} style={styles.cardSeller}>
            Vendedor: {quotation.sellerName || "No asignado"}
          </Text>
        </View>
        <Text
          style={[
            styles.statusBadge,
            status === "activa"
              ? styles.statusActive
              : status === "vencida"
                ? styles.statusExpired
                : styles.statusConverted,
          ]}
        >
          {getStatusLabel(status)}
        </Text>
      </View>
      <View style={styles.cardTotals}>
        <View style={styles.cardTotal}>
          <Text style={styles.cardTotalLabel}>Subtotal</Text>
          <Text style={styles.cardTotalValue}>
            {formatCurrency(quotation.subtotal)}
          </Text>
        </View>
        <View style={styles.cardTotal}>
          <Text style={styles.cardTotalLabel}>Descuento</Text>
          <Text style={styles.cardTotalValue}>
            {formatCurrency(quotation.discount)}
          </Text>
        </View>
        <View style={styles.cardTotal}>
          <Text style={styles.cardTotalLabel}>Total</Text>
          <Text style={styles.cardTotalHighlight}>
            {formatCurrency(quotation.total)}
          </Text>
        </View>
      </View>
      <Text style={styles.cardValidity}>
        Válida hasta {formatDate(quotation.validUntil)} ·{" "}
        {quotation.items.length} productos
      </Text>
      <View style={styles.cardActions}>
        <AppRecordActions
          actions={[
            {
              type: "view",
              accessibilityLabel: "Ver detalles de cotización",
              onPress: onView,
            },
            {
              type: "edit",
              accessibilityLabel: "Editar cotización",
              disabled: !canModify,
              onPress: onEdit,
            },
            {
              type: "delete",
              accessibilityLabel: "Eliminar cotización",
              disabled: !canModify,
              onPress: onDelete,
            },
          ]}
        />
        {status === "activa" ? (
          <AppIconButton
            accessibilityLabel="Convertir a venta"
            disabled={!canConvert}
            iconName={{
              ios: "cart.fill",
              android: "point_of_sale",
              web: "point_of_sale",
            }}
            onPress={onConvert}
            tone="warning"
          />
        ) : null}
      </View>
      {status === "activa" && !canConvert ? (
        <Text style={styles.sectionHint}>
          {!hasRegisteredItems
            ? "Solo se pueden convertir cotizaciones con productos registrados."
            : "La venta requiere un total mayor a cero."}
        </Text>
      ) : null}
    </AppListCard>
  )
}

export function SummaryMetric({
  label,
  value,
  styles,
}: {
  label: string
  value: string
  styles: QuotationViewStyles
}) {
  return (
    <View style={styles.summaryMetric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.metricValue}>
        {value}
      </Text>
    </View>
  )
}

export function AmountField({
  label,
  onChange,
  styles,
  value,
}: {
  label: string
  onChange: (value: string) => void
  styles: QuotationViewStyles
  value: string
}) {
  return (
    <View style={styles.formFieldHalf}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <AppTextInput
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        onChangeText={onChange}
        placeholder="0"
        value={value}
      />
    </View>
  )
}

export function SummaryLine({
  highlight = false,
  label,
  styles,
  value,
}: {
  highlight?: boolean
  label: string
  styles: QuotationViewStyles
  value: string
}) {
  return (
    <View style={[styles.totalLine, highlight && styles.totalLineHighlight]}>
      <Text
        style={
          highlight ? styles.totalLineLabelHighlight : styles.totalLineLabel
        }
      >
        {label}
      </Text>
      <Text
        style={
          highlight ? styles.totalLineValueHighlight : styles.totalLineValue
        }
      >
        {value}
      </Text>
    </View>
  )
}

export function DetailField({
  label,
  styles,
  value,
}: {
  label: string
  styles: QuotationViewStyles
  value: string
}) {
  return (
    <View style={styles.detailField}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  )
}
