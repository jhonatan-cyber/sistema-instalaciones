import { Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import {
  AppFormActions,
  AppFormSheet,
} from "../../components/app-form-sheet.tsx"
import { AppSelect } from "../../components/app-select"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import type { MobileQuotation } from "../../types/mobile"
import { DetailField, SummaryLine } from "./quotation-view-components"
import type { QuotationViewStyles } from "./quotation-view-styles"
import {
  formatCurrency,
  formatDate,
  getStatusLabel,
} from "./quotation-view-utils"
import { getEffectiveQuotationStatus } from "./quotation-view-model"

type SelectOption = { value: string; label: string }

export function QuotationViewDialogs({
  branchOptions,
  conversionBranchId,
  conversionError,
  conversionPaymentMethod,
  conversionTotal,
  deleteError,
  detailsQuotation,
  isAdministrator,
  isConverting,
  isDeleting,
  isLoadingConversionBranches,
  onCancelDelete,
  onCloseConversion,
  onCloseDetails,
  onConfirmConversion,
  onConfirmDelete,
  onSelectConversionBranch,
  onSelectPaymentMethod,
  paymentOptions,
  quotationToConvert,
  quotationToDelete,
  styles,
}: {
  branchOptions: SelectOption[]
  conversionBranchId: string
  conversionError: string | null
  conversionPaymentMethod: string
  conversionTotal: number
  deleteError: string | null
  detailsQuotation: MobileQuotation | null
  isAdministrator: boolean
  isConverting: boolean
  isDeleting: boolean
  isLoadingConversionBranches: boolean
  onCancelDelete: () => void
  onCloseConversion: () => void
  onCloseDetails: () => void
  onConfirmConversion: () => void
  onConfirmDelete: () => void
  onSelectConversionBranch: (value: string) => void
  onSelectPaymentMethod: (value: string) => void
  paymentOptions: SelectOption[]
  quotationToConvert: MobileQuotation | null
  quotationToDelete: MobileQuotation | null
  styles: QuotationViewStyles
}) {
  return (
    <>
      <AppFormSheet
        closeDisabled={isConverting}
        footer={
          <AppFormActions
            cancelDisabled={isConverting}
            onCancel={onCloseConversion}
            onSubmit={onConfirmConversion}
            submitDisabled={isLoadingConversionBranches}
            submitLabel="Registrar venta"
            submitting={isConverting}
          />
        }
        onClose={onCloseConversion}
        subtitle="La venta conservará los productos, el descuento y el IVA de la cotización."
        title="Convertir a venta"
        visible={Boolean(quotationToConvert)}
      >
        {quotationToConvert ? (
          <View style={styles.formFields}>
            <Text style={styles.conversionClient}>
              {quotationToConvert.clientName || "Cliente no registrado"}
            </Text>
            <View style={styles.totalSummary}>
              <SummaryLine
                label="Productos"
                value={String(quotationToConvert.items.length)}
                styles={styles}
              />
              <SummaryLine
                label="Importe estimado de venta"
                value={formatCurrency(conversionTotal)}
                styles={styles}
                highlight
              />
            </View>
            <Text style={styles.sectionHint}>
              Se validarán caja abierta, sucursal y stock antes de registrar la
              venta.
            </Text>
            {isAdministrator ? (
              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Sucursal</Text>
                <AppSelect
                  label="Sucursal"
                  onSelect={onSelectConversionBranch}
                  options={branchOptions}
                  selectedValue={conversionBranchId || null}
                />
              </View>
            ) : (
              <Text style={styles.sectionHint}>
                Se usará la sucursal asignada a tu cuenta.
              </Text>
            )}
            {isLoadingConversionBranches ? (
              <Text style={styles.loadingHint}>Cargando sucursales…</Text>
            ) : null}
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Método de pago</Text>
              <AppSelect
                label="Método de pago"
                onSelect={onSelectPaymentMethod}
                options={paymentOptions}
                selectedValue={conversionPaymentMethod}
              />
            </View>
            {conversionError ? (
              <Text accessibilityRole="alert" style={styles.errorMessage}>
                {conversionError}
              </Text>
            ) : null}
          </View>
        ) : null}
      </AppFormSheet>

      <AppFormSheet
        footer={
          <AppButton onPress={onCloseDetails} variant="secondary">
            <Text style={styles.secondaryButtonLabel}>Cerrar</Text>
          </AppButton>
        }
        onClose={onCloseDetails}
        subtitle={
          detailsQuotation
            ? `Vendedor: ${detailsQuotation.sellerName || "No asignado"}`
            : undefined
        }
        title="Detalles de cotización"
        visible={Boolean(detailsQuotation)}
      >
        {detailsQuotation ? (
          <View style={styles.detailsContent}>
            <Text style={styles.detailsClient}>
              {detailsQuotation.clientName || "Cliente no registrado"}
            </Text>
            <View style={styles.detailsGrid}>
              <DetailField
                label="Código"
                value={detailsQuotation.id}
                styles={styles}
              />
              <DetailField
                label="Fecha"
                value={formatDate(detailsQuotation.date)}
                styles={styles}
              />
              <DetailField
                label="Estado"
                value={getStatusLabel(
                  getEffectiveQuotationStatus(detailsQuotation),
                )}
                styles={styles}
              />
              <DetailField
                label="Válida hasta"
                value={formatDate(detailsQuotation.validUntil)}
                styles={styles}
              />
              {detailsQuotation.clientPhone ? (
                <DetailField
                  label="Teléfono"
                  value={detailsQuotation.clientPhone}
                  styles={styles}
                />
              ) : null}
            </View>
            <Text style={styles.sectionTitle}>Productos</Text>
            {detailsQuotation.items.map((item, index) => (
              <View
                key={item.id ?? `${item.productId ?? "manual"}-${index}`}
                style={styles.detailItem}
              >
                <View style={styles.detailItemCopy}>
                  <Text style={styles.detailItemName}>
                    {item.productName || "Producto"}
                  </Text>
                  <Text style={styles.detailItemMeta}>
                    {item.quantity} × {formatCurrency(item.price)}
                  </Text>
                </View>
                <Text style={styles.detailItemTotal}>
                  {formatCurrency(item.subtotal)}
                </Text>
              </View>
            ))}
            <View style={styles.totalSummary}>
              <SummaryLine
                label="Subtotal"
                value={formatCurrency(detailsQuotation.subtotal)}
                styles={styles}
              />
              {detailsQuotation.shippingCost > 0 ? (
                <SummaryLine
                  label="Envío"
                  value={formatCurrency(detailsQuotation.shippingCost)}
                  styles={styles}
                />
              ) : null}
              {detailsQuotation.installationCost > 0 ? (
                <SummaryLine
                  label="Instalación"
                  value={formatCurrency(detailsQuotation.installationCost)}
                  styles={styles}
                />
              ) : null}
              {detailsQuotation.iva > 0 ? (
                <SummaryLine
                  label={`IVA (${detailsQuotation.iva}%)`}
                  value={formatCurrency(detailsQuotation.tax)}
                  styles={styles}
                />
              ) : null}
              {detailsQuotation.discount > 0 ? (
                <SummaryLine
                  label="Descuento"
                  value={`−${formatCurrency(detailsQuotation.discount)}`}
                  styles={styles}
                />
              ) : null}
              <SummaryLine
                label="Total"
                value={formatCurrency(detailsQuotation.total)}
                styles={styles}
                highlight
              />
            </View>
            {detailsQuotation.installationDetail ? (
              <DetailField
                label="Detalle de instalación"
                value={detailsQuotation.installationDetail}
                styles={styles}
              />
            ) : null}
            {detailsQuotation.notes ? (
              <DetailField
                label="Notas"
                value={detailsQuotation.notes}
                styles={styles}
              />
            ) : null}
          </View>
        ) : null}
      </AppFormSheet>

      <ConfirmActionDialog
        confirmLabel="Eliminar cotización"
        confirmVariant="danger"
        description={
          quotationToDelete
            ? `Se eliminará la cotización de ${quotationToDelete.clientName || "Cliente no registrado"}. Esta acción no se puede deshacer.`
            : "Esta acción no se puede deshacer."
        }
        errorMessage={deleteError}
        isLoading={isDeleting}
        onCancel={onCancelDelete}
        onConfirm={onConfirmDelete}
        open={Boolean(quotationToDelete)}
        title="¿Eliminar cotización?"
      />
    </>
  )
}
