import { StyleSheet, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { AppFormSheet } from "../../components/app-form-sheet"
import { AppListCard } from "../../components/app-list-card"
import { useThemeStyles } from "../../theme-provider"
import type { MobilePurchase } from "../../types/mobile"
import { getPurchaseStatusLabel, getRemainingPurchaseQuantity } from "./purchase-view-model"

export function PurchaseDetailSheet({
  onClose,
  purchase,
}: {
  onClose: () => void
  purchase: MobilePurchase | null
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <AppFormSheet
      footer={(
        <AppButton onPress={onClose}>
          <Text style={styles.buttonLabel}>Cerrar</Text>
        </AppButton>
      )}
      onClose={onClose}
      subtitle="Resumen de la compra y sus productos."
      title="Detalle de compra"
      visible={Boolean(purchase)}
    >
      {purchase ? (
        <View style={styles.content}>
          <View style={styles.summary}>
            <Text style={styles.status}>{getPurchaseStatusLabel(purchase.status)}</Text>
            <Text style={styles.total}>{formatCurrency(purchase.total)}</Text>
          </View>
          <InfoRow label="Proveedor" value={purchase.supplier?.name ?? purchase.supplierName ?? "Sin proveedor"} />
          <InfoRow label="Sucursal" value={purchase.branch?.name ?? "Sucursal"} />
          <InfoRow label="Fecha" value={formatDate(purchase.date)} />
          <InfoRow label="Forma de pago" value={purchase.paymentMethod} />
          <InfoRow label="Comprador" value={getBuyerName(purchase)} />
          {purchase.notes ? <InfoRow label="Notas" value={purchase.notes} /> : null}
          <Text style={styles.sectionTitle}>Productos · {purchase.items.length}</Text>
          {purchase.items.map((item) => {
            const received = Number(item.receivedQuantity ?? 0)
            const remaining = getRemainingPurchaseQuantity(item.quantity, received)
            return (
              <AppListCard key={item.id} style={styles.itemCard}>
                <Text style={styles.itemName}>{item.productName || item.product?.name || "Producto"}</Text>
                <Text style={styles.itemMeta}>{item.quantity} solicitadas · {received} recibidas · {remaining} pendientes</Text>
                <View style={styles.itemFooter}>
                  <Text style={styles.itemMeta}>{formatCurrency(item.price)} c/u</Text>
                  <Text style={styles.itemTotal}>{formatCurrency(Number(item.subtotal) || Number(item.price) * item.quantity)}</Text>
                </View>
              </AppListCard>
            )
          })}
          <View style={styles.totals}>
            <InfoRow label="Subtotal" value={formatCurrency(purchase.subtotal)} />
            <InfoRow label="Impuesto" value={formatCurrency(purchase.tax)} />
            <InfoRow label="Total" value={formatCurrency(purchase.total)} emphasized />
          </View>
        </View>
      ) : null}
    </AppFormSheet>
  )
}

function InfoRow({ label, value, emphasized = false }: { label: string; value: string; emphasized?: boolean }) {
  const styles = useThemeStyles(createStyles)
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, emphasized && styles.emphasized]}>{value}</Text>
    </View>
  )
}

function getBuyerName(purchase: MobilePurchase) {
  if (!purchase.buyer) return "No disponible"
  return purchase.buyer.name || [purchase.buyer.firstName, purchase.buyer.lastName].filter(Boolean).join(" ") || "No disponible"
}

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(Number(value) || 0)
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : new Intl.DateTimeFormat("es-BO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/La_Paz",
  }).format(date)
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    content: { gap: 12 },
    summary: { alignItems: "center", backgroundColor: colors.accentSurface, borderRadius: 16, gap: 6, padding: 16 },
    status: { color: colors.accentInk, fontSize: 13, fontWeight: "700" },
    total: { color: colors.text, fontSize: 24, fontWeight: "700" },
    infoRow: { alignItems: "flex-start", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    infoLabel: { color: colors.muted, flex: 1, fontSize: 12 },
    infoValue: { color: colors.text, flex: 1.4, fontSize: 12, fontWeight: "600", textAlign: "right" },
    emphasized: { color: colors.accentInk, fontSize: 14, fontWeight: "700" },
    buttonLabel: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700", marginTop: 6 },
    itemCard: { gap: 8, padding: 12 },
    itemName: { color: colors.text, fontSize: 13, fontWeight: "700" },
    itemMeta: { color: colors.muted, fontSize: 11 },
    itemFooter: { flexDirection: "row", justifyContent: "space-between" },
    itemTotal: { color: colors.text, fontSize: 12, fontWeight: "700" },
    totals: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 10, paddingTop: 12 },
  })
}