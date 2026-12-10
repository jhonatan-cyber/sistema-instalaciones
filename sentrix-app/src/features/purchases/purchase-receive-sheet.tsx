import { useMemo, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet"
import { AppTextInput } from "../../components/app-text-input"
import { useThemeStyles } from "../../theme-provider"
import type { MobilePurchase, MobilePurchaseReceiptInput } from "../../types/mobile"
import { getRemainingPurchaseQuantity } from "./purchase-view-model"

export function PurchaseReceiveSheet({
  onClose,
  onReceive,
  purchase,
}: {
  onClose: () => void
  onReceive: (purchaseId: string, input: MobilePurchaseReceiptInput) => Promise<void>
  purchase: MobilePurchase | null
}) {
  const styles = useThemeStyles(createStyles)
  const [quantities, setQuantities] = useState<Record<string, string>>(() => purchase
    ? Object.fromEntries(purchase.items.map((item) => [
      item.id,
      String(getRemainingPurchaseQuantity(item.quantity, Number(item.receivedQuantity ?? 0))),
    ]))
    : {})
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const totalUnits = useMemo(() => Object.values(quantities).reduce((sum, quantity) => sum + (Number(quantity) || 0), 0), [quantities])

  async function submit() {
    if (!purchase) return
    const items = purchase.items.map((item) => ({
      purchaseItemId: item.id,
      quantity: Math.floor(Number(quantities[item.id]) || 0),
    })).filter((item) => item.quantity > 0)
    if (!items.length) {
      setError("Ingresa al menos una cantidad para recibir.")
      return
    }
    const exceedsRemaining = items.some((received) => {
      const item = purchase.items.find((candidate) => candidate.id === received.purchaseItemId)
      return !item || received.quantity > getRemainingPurchaseQuantity(item.quantity, Number(item.receivedQuantity ?? 0))
    })
    if (exceedsRemaining) {
      setError("Una cantidad supera las unidades pendientes de recepción.")
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await onReceive(purchase.id, { items })
      onClose()
    } catch (receiveError) {
      setError(receiveError instanceof Error ? receiveError.message : "No se pudo recibir la compra.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AppFormSheet
      closeDisabled={isSaving}
      footer={(
        <AppFormActions
          cancelDisabled={isSaving}
          onCancel={onClose}
          onSubmit={() => void submit()}
          submitLabel="Confirmar recepción"
          submitting={isSaving}
        />
      )}
      onClose={onClose}
      subtitle="Indica las unidades recibidas; el inventario se actualizará en la sucursal de la compra."
      title="Recibir compra"
      visible={Boolean(purchase)}
    >
      {purchase ? (
        <View style={styles.content}>
          <Text style={styles.summary}>Unidades a recibir: {totalUnits}</Text>
          {purchase.items.map((item) => {
            const received = Number(item.receivedQuantity ?? 0)
            const remaining = getRemainingPurchaseQuantity(item.quantity, received)
            return (
              <View key={item.id} style={styles.item}>
                <View style={styles.itemCopy}>
                  <Text style={styles.name}>{item.productName || item.product?.name || "Producto"}</Text>
                  <Text style={styles.meta}>{received} de {item.quantity} recibidas · {remaining} pendientes</Text>
                </View>
                <AppTextInput
                  accessibilityLabel={`Unidades recibidas de ${item.productName}`}
                  editable={!isSaving && remaining > 0}
                  keyboardType="number-pad"
                  onChangeText={(value) => setQuantities((current) => ({ ...current, [item.id]: value.replace(/\D/g, "") }))}
                  style={styles.quantity}
                  value={quantities[item.id] ?? "0"}
                />
              </View>
            )
          })}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        </View>
      ) : null}
    </AppFormSheet>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    content: { gap: 12 },
    summary: { backgroundColor: colors.accentSurface, borderRadius: 12, color: colors.accentInk, fontSize: 13, fontWeight: "700", overflow: "hidden", padding: 12 },
    item: { alignItems: "center", backgroundColor: colors.background, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexDirection: "row", gap: 12, padding: 12 },
    itemCopy: { flex: 1, gap: 5, minWidth: 0 },
    name: { color: colors.text, fontSize: 13, fontWeight: "600" },
    meta: { color: colors.muted, fontSize: 11 },
    quantity: { maxWidth: 88, textAlign: "center" },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
  })
}