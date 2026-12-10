import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useLocalSearchParams } from "expo-router"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useAuth } from "../../../auth/auth-provider"
import { AppButton } from "../../../components/app-button"
import { AppChevron } from "../../../components/app-chevron"
import { AppFormActions, AppFormSheet } from "../../../components/app-form-sheet.tsx"
import { AppSelect } from "../../../components/app-select"
import { AppTextInput } from "../../../components/app-text-input"
import { ScreenHeader } from "../../../components/screen-header"
import { ScreenMessage } from "../../../components/screen-message"
import { useAppToast } from "../../../components/app-toast"
import { useThemeStyles } from "../../../theme-provider"
import { cancelSale, getSaleDetail, getSaleRefunds, refundSale, updateSale } from "../../../lib/mobile-api"
import {
  calculateSaleEditTotals,
  getCashRefundableAmount,
  getRefundableSaleQuantities,
  reallocateSalePayments,
} from "../../../features/sales/sale-edit"
import { getPaymentMethodLabel, getSaleAmount, getSaleFinancialSummary, getSalePaymentBreakdown } from "../../../features/sales/sales-view-model"
import type { MobileSaleDetail, MobileSaleRefund } from "../../../types/mobile"

const currency = new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB", maximumFractionDigits: 2 })

type EditedSaleItem = {
  key: string
  productId: string | null
  name: string
  quantity: string
  price: string
  priceType?: "installer" | "customer" | "custom" | null
  serialNumbers?: string[]
}

export default function SaleDetailScreen() {
  const { id: saleIdParam } = useLocalSearchParams<{ id: string }>()
  const saleId = Array.isArray(saleIdParam) ? saleIdParam[0] : saleIdParam
  const { token } = useAuth()
  const styles = useThemeStyles(createStyles)
  const { showToast } = useAppToast()
  const [sale, setSale] = useState<MobileSaleDetail | null>(null)
  const [saleRefunds, setSaleRefunds] = useState<MobileSaleRefund[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [form, setForm] = useState<"edit" | "refund" | "cancel" | null>(null)
  const [clientName, setClientName] = useState("")
  const [notes, setNotes] = useState("")
  const [editedItems, setEditedItems] = useState<EditedSaleItem[]>([])
  const [editedTax, setEditedTax] = useState("0")
  const [editedDiscount, setEditedDiscount] = useState("0")
  const [refundReason, setRefundReason] = useState("")
  const [refundMethod, setRefundMethod] = useState("efectivo")
  const [cancelReason, setCancelReason] = useState("")
  const [refundQuantities, setRefundQuantities] = useState<Record<string, string>>({})

  const fetchSale = useCallback(async () => {
    if (!token || !saleId) return { sale: null, refunds: [], error: null }
    try {
      const [result, refunds] = await Promise.all([
        getSaleDetail(token, saleId),
        getSaleRefunds(token, saleId),
      ])
      return { sale: result, refunds, error: null }
    } catch (loadError) {
      return {
        sale: null,
        refunds: [],
        error: loadError instanceof Error ? loadError.message : "No se pudo cargar el detalle de la venta.",
      }
    }
  }, [saleId, token])

  const applySaleLoad = useCallback((result: Awaited<ReturnType<typeof fetchSale>>) => {
    if (result.sale) {
      setSale(result.sale)
      setSaleRefunds(result.refunds)
      setClientName(result.sale.clientName ?? "")
      setNotes(result.sale.notes ?? "")
      setError(null)
    } else if (result.error) {
      setError(result.error)
    }
    setIsLoading(false)
  }, [])

  const reload = useCallback(async () => {
    setIsLoading(true)
    applySaleLoad(await fetchSale())
  }, [applySaleLoad, fetchSale])

  useEffect(() => {
    let active = true
    void fetchSale().then((result) => {
      if (active) applySaleLoad(result)
    })
    return () => { active = false }
  }, [applySaleLoad, fetchSale])

  const refundableQuantities = useMemo(() => sale
    ? getRefundableSaleQuantities(sale.items, saleRefunds)
    : [], [sale, saleRefunds])
  const saleFinancialSummary = useMemo(() => sale ? getSaleFinancialSummary(sale) : null, [sale])
  const cashRefundAvailable = useMemo(() => sale && saleFinancialSummary
    ? getCashRefundableAmount(saleFinancialSummary.total, sale.payments, saleRefunds)
    : 0, [sale, saleFinancialSummary, saleRefunds])
  const refundAmount = useMemo(() => sale?.items.reduce((sum, item, index) => {
    const key = item.id ?? `item-${index}`
    const quantity = Math.min(refundableQuantities[index] ?? 0, Math.max(0, Number(refundQuantities[key]) || 0))
    return sum + quantity * Number(item.price)
  }, 0) ?? 0, [refundQuantities, refundableQuantities, sale])
  const editTotals = useMemo(() => calculateSaleEditTotals(
    editedItems.map((item) => ({ quantity: Number(item.quantity), price: Number(item.price) })),
    Number(editedTax),
    Number(editedDiscount),
  ), [editedDiscount, editedItems, editedTax])

  function openForm(action: "edit" | "refund" | "cancel") {
    setForm(action)
    setError(null)
    if (action === "edit" && sale) {
      setEditedItems(sale.items.map((item, index) => ({
        key: item.id ?? `${item.productId ?? "item"}-${index}`,
        productId: item.productId,
        name: item.productName || item.product?.name || "Producto",
        quantity: String(item.quantity),
        price: String(item.price),
        priceType: item.priceType,
        serialNumbers: item.serialNumbers,
      })))
      setEditedTax(String(getSaleAmount(sale.tax)))
      setEditedDiscount(String(getSaleAmount(sale.discount)))
    }
    if (action === "refund") {
      setRefundReason("")
      setRefundQuantities({})
    }
    if (action === "cancel") {
      setCancelReason("")
      setRefundMethod("efectivo")
    }
  }

  async function saveEdit() {
    if (!token || !sale) return
    const hasInvalidItem = editedItems.some((item) => {
      const quantity = Number(item.quantity)
      const price = Number(item.price)
      return !item.productId || !Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0 || (item.serialNumbers?.length ?? 0) > quantity
    })
    if (!clientName.trim() || !editedItems.length || hasInvalidItem || !Number.isFinite(editTotals.total) || editTotals.total <= 0) {
      setError("Revisa el cliente, productos y total: las cantidades deben ser enteras y positivas, los precios válidos, las series no pueden superar la cantidad y el total debe ser mayor que cero.")
      return
    }
    const items = editedItems.map((item) => {
      const quantity = Number(item.quantity)
      const price = Number(item.price)
      return {
        productId: item.productId as string,
        quantity,
        price,
        subtotal: Math.round(quantity * price * 100) / 100,
        priceType: item.priceType,
        serialNumbers: item.serialNumbers,
      }
    })
    const payments = reallocateSalePayments(
      sale.payments?.map((payment) => ({ method: payment.method, amount: Number(payment.amount) })),
      editTotals.total,
      sale.paymentMethod,
    )

    setIsWorking(true)
    try {
      const updated = await updateSale(token, sale.id, {
        branchId: sale.branchId,
        clientId: sale.clientId,
        clientName: clientName.trim(),
        items,
        subtotal: editTotals.subtotal,
        tax: editTotals.tax,
        discount: editTotals.discount,
        total: editTotals.total,
        paymentMethod: sale.paymentMethod,
        payments,
        notes: notes.trim() || null,
        date: sale.date,
      })
      setSale(updated)
      setForm(null)
      showToast("Venta actualizada correctamente.", "success")
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "No se pudo actualizar la venta.")
    } finally {
      setIsWorking(false)
    }
  }

  async function submitRefund() {
    if (!token || !sale) return
    const quantitiesByProduct = new Map<string, number>()
    sale.items.forEach((item, index) => {
      if (!item.productId) return
      const key = item.id ?? `item-${index}`
      const quantity = Math.min(refundableQuantities[index] ?? 0, Math.max(0, Number(refundQuantities[key]) || 0))
      if (quantity > 0) quantitiesByProduct.set(item.productId, (quantitiesByProduct.get(item.productId) ?? 0) + quantity)
    })
    const items = [...quantitiesByProduct].map(([productId, quantity]) => ({ productId, quantity }))
    if (!items.length || refundAmount <= 0) {
      setError("Selecciona al menos una unidad para devolver.")
      return
    }
    if (refundAmount > cashRefundAvailable) {
      setError(`El reembolso excede el efectivo disponible (${currency.format(cashRefundAvailable)}).`)
      return
    }

    setIsWorking(true)
    try {
      await refundSale(token, sale.id, {
        amount: Math.round(refundAmount * 100) / 100,
        reason: refundReason.trim(),
        items,
        idempotencyKey: `mobile-${sale.id}-${Date.now()}`,
      })
      setForm(null)
      await reload()
      showToast("Devolución registrada.", "success")
    } catch (refundError) {
      setError(refundError instanceof Error ? refundError.message : "No se pudo registrar la devolución.")
    } finally {
      setIsWorking(false)
    }
  }

  async function submitCancellation() {
    if (!token || !sale) return
    setIsWorking(true)
    try {
      const updated = await cancelSale(token, sale.id, {
        cancelReason: cancelReason.trim(),
        refundMethod,
      })
      setSale(updated)
      setForm(null)
      showToast("Venta anulada y ajuste de caja registrado.", "success")
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "No se pudo anular la venta.")
    } finally {
      setIsWorking(false)
    }
  }

  if (isLoading && !sale) {
    return <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}><ScreenHeader title="Detalle de venta" /><Text style={styles.muted}>Cargando venta…</Text></SafeAreaView>
  }
  if (!sale) {
    return <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScreenHeader title="Detalle de venta" />
      <ScreenMessage title="No se pudo abrir la venta" message={error ?? "La venta no está disponible."} actionLabel="Reintentar" onAction={() => void reload()} />
    </SafeAreaView>
  }

  const isCancelled = sale.status.toLocaleLowerCase().includes("cancel")
  const financialSummary = saleFinancialSummary ?? getSaleFinancialSummary(sale)
  const paymentText = getSalePaymentBreakdown(sale)
    .map((payment) => `${getPaymentMethodLabel(payment.method)} ${currency.format(getSaleAmount(payment.amount))}`)
    .join(" + ")
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Link href="/sales" asChild>
          <Pressable accessibilityRole="button" style={styles.backButton}>
            <AppChevron direction="left" size={16} />
            <Text style={styles.backLabel}>Ventas</Text>
          </Pressable>
        </Link>
        <ScreenHeader subtitle={sale.branchName ?? "Detalle y operaciones"} title={sale.clientName || "Venta sin cliente"} />
        <View style={styles.card}>
          <DetailRow label="Fecha" value={new Date(sale.date).toLocaleString("es-BO")} />
          <DetailRow label="Estado" value={sale.status} />
          <DetailRow label="Vendedor" value={sale.sellerName || "—"} />
          <DetailRow label="Pago" value={paymentText} />
          <DetailRow label="Subtotal" value={currency.format(financialSummary.subtotal)} />
          <DetailRow label="IVA" value={currency.format(financialSummary.tax)} />
          {financialSummary.discount > 0 ? <DetailRow label="Descuento" value={`−${currency.format(financialSummary.discount)}`} /> : null}
          <DetailRow label="Total" value={currency.format(financialSummary.total)} strong />
        </View>
        <Text style={styles.sectionTitle}>Productos</Text>
        <View style={styles.card}>
          {sale.items.map((item, index) => (
            <View key={item.id ?? `${item.productId}-${index}`} style={styles.item}>
              <Text style={styles.itemName}>{item.productName || item.product?.name || "Producto"}</Text>
              <Text style={styles.muted}>{item.quantity} × {currency.format(Number(item.price))}</Text>
              <Text style={styles.itemTotal}>{currency.format(Number(item.subtotal))}</Text>
            </View>
          ))}
        </View>
        {sale.notes ? <Text style={styles.note}>{sale.notes}</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <AppButton disabled={isWorking} onPress={() => openForm("edit")} variant="secondary"><Text style={styles.buttonSecondary}>Editar</Text></AppButton>
          {!isCancelled ? <AppButton disabled={isWorking || cashRefundAvailable <= 0 || !refundableQuantities.some((quantity) => quantity > 0)} onPress={() => openForm("refund")} variant="secondary"><Text style={styles.buttonSecondary}>Devolución</Text></AppButton> : null}
          {!isCancelled ? <AppButton disabled={isWorking} onPress={() => openForm("cancel")}><Text style={styles.buttonPrimary}>Anular</Text></AppButton> : null}
        </View>
      </ScrollView>
      <AppFormSheet
        closeDisabled={isWorking}
        footer={<AppFormActions cancelDisabled={isWorking} onCancel={() => setForm(null)} onSubmit={() => void saveEdit()} submitting={isWorking} submitLabel="Guardar cambios" />}
        onClose={() => setForm(null)}
        title="Editar venta"
        visible={form === "edit"}
      >
        <View style={styles.formFields}>
          <Text style={styles.label}>Cliente</Text>
          <AppTextInput accessibilityLabel="Nombre del cliente" onChangeText={setClientName} value={clientName} />
          <Text style={styles.label}>Productos y precios</Text>
          {editedItems.map((item, index) => (
            <View key={item.key} style={styles.editItem}>
              <Text style={styles.itemName}>{item.name}</Text>
              <View style={styles.editItemFields}>
                <View style={styles.editField}>
                  <Text style={styles.muted}>Cantidad</Text>
                  <AppTextInput
                    accessibilityLabel={`Cantidad de ${item.name}`}
                    keyboardType="number-pad"
                    onChangeText={(value) => setEditedItems((current) => current.map((entry) => entry.key === item.key ? { ...entry, quantity: value.replace(/\D/g, "") } : entry))}
                    value={item.quantity}
                  />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.muted}>Precio unitario</Text>
                  <AppTextInput
                    accessibilityLabel={`Precio unitario de ${item.name}`}
                    keyboardType="decimal-pad"
                    onChangeText={(value) => setEditedItems((current) => current.map((entry) => entry.key === item.key ? { ...entry, price: value.replace(/[^\d.,]/g, "").replace(",", ".") } : entry))}
                    value={item.price}
                  />
                </View>
              </View>
              <View style={styles.editItemFooter}>
                <Text style={styles.muted}>Subtotal: {currency.format((Number(item.quantity) || 0) * (Number(item.price) || 0))}</Text>
                <AppButton disabled={isWorking || editedItems.length <= 1} onPress={() => setEditedItems((current) => current.filter((entry) => entry.key !== item.key))} size="compact" variant="secondary">
                  <Text style={styles.buttonSecondary}>Quitar</Text>
                </AppButton>
              </View>
            </View>
          ))}
          <View style={styles.editItemFields}>
            <View style={styles.editField}>
              <Text style={styles.label}>Impuesto</Text>
              <AppTextInput accessibilityLabel="Impuesto de la venta" keyboardType="decimal-pad" onChangeText={setEditedTax} value={editedTax} />
            </View>
            <View style={styles.editField}>
              <Text style={styles.label}>Descuento</Text>
              <AppTextInput accessibilityLabel="Descuento de la venta" keyboardType="decimal-pad" onChangeText={setEditedDiscount} value={editedDiscount} />
            </View>
          </View>
          <DetailRow label="Nuevo subtotal" value={currency.format(editTotals.subtotal)} />
          <DetailRow label="Nuevo total" value={currency.format(editTotals.total)} strong />
          <Text style={styles.label}>Notas</Text>
          <AppTextInput accessibilityLabel="Notas de venta" multiline onChangeText={setNotes} value={notes} />
          <Text style={styles.muted}>Al cambiar el total, los métodos de pago se ajustan proporcionalmente; el stock se valida en el servidor.</Text>
        </View>
      </AppFormSheet>
      <AppFormSheet
        closeDisabled={isWorking}
        footer={<AppFormActions cancelDisabled={isWorking} onCancel={() => setForm(null)} onSubmit={() => void submitRefund()} submitting={isWorking} submitLabel={`Devolver ${currency.format(refundAmount)}`} />}
        onClose={() => setForm(null)}
        subtitle="Selecciona las unidades que regresan al inventario."
        title="Devolución parcial"
        visible={form === "refund"}
      >
        <View style={styles.formFields}>
          {sale.items.map((item, index) => {
            const key = item.id ?? `item-${index}`
            const availableQuantity = refundableQuantities[index] ?? 0
            return <View key={`${key}-${index}`} style={styles.refundRow}>
              <View style={styles.refundCopy}>
                <Text style={styles.itemName}>{item.productName || item.product?.name || "Producto"}</Text>
                <Text style={styles.muted}>Disponibles: {availableQuantity} de {item.quantity} · {currency.format(Number(item.price))} c/u</Text>
              </View>
              <AppTextInput
                accessibilityLabel={`Cantidad a devolver de ${item.productName || item.product?.name || "producto"}`}
                editable={availableQuantity > 0}
                keyboardType="number-pad"
                onChangeText={(value) => setRefundQuantities((current) => ({
                  ...current,
                  [key]: String(Math.min(availableQuantity, Math.max(0, Number(value) || 0))),
                }))}
                value={refundQuantities[key] ?? ""}
              />
            </View>
          })}
          <Text style={styles.label}>Motivo</Text>
          <AppTextInput accessibilityLabel="Motivo de devolución" onChangeText={setRefundReason} value={refundReason} />
          <Text style={styles.muted}>Monto calculado: {currency.format(refundAmount)}</Text>
          <Text style={styles.muted}>Efectivo aún disponible para devolver: {currency.format(cashRefundAvailable)}</Text>
        </View>
      </AppFormSheet>
      <AppFormSheet
        closeDisabled={isWorking}
        footer={<AppFormActions cancelDisabled={isWorking} onCancel={() => setForm(null)} onSubmit={() => void submitCancellation()} submitting={isWorking} submitLabel="Confirmar anulación" />}
        onClose={() => setForm(null)}
        subtitle="La operación revertirá inventario y caja."
        title="Anular venta"
        visible={form === "cancel"}
      >
        <View style={styles.formFields}>
          <Text style={styles.label}>Método para devolver el dinero</Text>
          <AppSelect
            accessibilityLabel="Seleccionar método de reembolso"
            label="Método de reembolso"
            onSelect={setRefundMethod}
            options={[
              { value: "efectivo", label: "Efectivo" },
              { value: "qr", label: "QR" },
              { value: "tarjeta", label: "Tarjeta" },
              { value: "transferencia", label: "Transferencia" },
            ]}
            selectedValue={refundMethod}
          />
          <Text style={styles.label}>Motivo</Text>
          <AppTextInput accessibilityLabel="Motivo de anulación" onChangeText={setCancelReason} value={cancelReason} />
          <Text style={styles.muted}>Total a revertir: {currency.format(financialSummary.total)}</Text>
        </View>
      </AppFormSheet>
    </SafeAreaView>
  )
}

function DetailRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  const styles = useThemeStyles(createStyles)
  return <View style={styles.detailRow}><Text style={styles.muted}>{label}</Text><Text style={[styles.detailValue, strong && styles.strong]}>{value}</Text></View>
}

function createStyles(colors: import("../../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    content: { paddingBottom: 36 },
    backButton: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: 6, marginBottom: 8, minHeight: 40 },
    backLabel: { color: colors.text, fontSize: 13, fontWeight: "600" },
    card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 12, marginBottom: 16, padding: 16 },
    detailRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 12 },
    detailValue: { color: colors.text, flex: 1, fontSize: 13, textAlign: "right" },
    strong: { fontSize: 16, fontWeight: "700" },
    muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "700", marginBottom: 10, marginTop: 4 },
    item: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4, paddingBottom: 10 },
    itemName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    itemTotal: { color: colors.text, fontSize: 13, fontWeight: "700", textAlign: "right" },
    note: { color: colors.muted, fontSize: 12, marginBottom: 12 },
    error: { color: colors.danger, fontSize: 12, marginBottom: 12 },
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-between" },
    buttonPrimary: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    buttonSecondary: { color: colors.text, fontSize: 12, fontWeight: "600" },
    formFields: { gap: 10 },
    label: { color: colors.text, fontSize: 12, fontWeight: "600", marginTop: 4 },
    refundRow: { alignItems: "center", flexDirection: "row", gap: 10, paddingVertical: 8 },
    refundCopy: { flex: 1, gap: 4 },
    editItem: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, gap: 8, padding: 10 },
    editItemFields: { flexDirection: "row", gap: 8 },
    editField: { flex: 1, gap: 4, minWidth: 0 },
    editItemFooter: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  })
}