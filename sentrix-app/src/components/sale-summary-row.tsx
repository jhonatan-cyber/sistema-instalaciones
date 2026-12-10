import { StyleSheet, Text, View } from "react-native"
import { useThemeStyles } from "../theme-provider"

export function SaleSummaryRow({
  clientName,
  detail,
  total,
  maximumFractionDigits = 2,
  variant = "card",
}: {
  clientName: string | null | undefined
  detail: string
  total: number | string
  maximumFractionDigits?: number
  variant?: "card" | "compact"
}) {
  const styles = useThemeStyles(createStyles)
  const currency = new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    maximumFractionDigits,
  })

  return (
    <View style={[styles.row, styles[variant]]}>
      <View style={styles.mark}>
        <Text style={styles.markText}>{clientName?.[0] || "V"}</Text>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, variant === "compact" && styles.compactName]} numberOfLines={1}>
          {clientName || "Venta sin cliente"}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>{detail}</Text>
      </View>
      <Text style={styles.amount}>{currency.format(Number(total))}</Text>
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    row: { alignItems: "center", flexDirection: "row", gap: 12 },
    card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginBottom: 8, minHeight: 72, paddingHorizontal: 14 },
    compact: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 64 },
    mark: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: 18, height: 36, justifyContent: "center", width: 36 },
    markText: { color: colors.accentInk, fontSize: 13, fontWeight: "700" },
    info: { flex: 1 },
    name: { color: colors.text, fontSize: 13, fontWeight: "600" },
    compactName: { fontSize: 12 },
    detail: { color: colors.muted, fontSize: 10, marginTop: 5, textTransform: "capitalize" },
    amount: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}