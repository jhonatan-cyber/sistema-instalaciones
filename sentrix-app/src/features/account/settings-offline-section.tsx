import { Link } from "expo-router"
import { StyleSheet, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { useOfflineSync } from "../../lib/offline/sync-provider"
import { useThemeStyles } from "../../theme-provider"

export function MobileOfflineSettings() {
  const styles = useThemeStyles(createStyles)
  const { operations, isConnected, isLoading, isSyncing, error, syncNow } = useOfflineSync()
  const unsyncedCount = operations.filter((operation) => operation.status !== "synced").length
  const hasPendingOperations = operations.some((operation) => operation.status === "pending")

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>Modo sin conexión</Text>
      <Text style={styles.sectionDescription}>
        Las operaciones móviles se conservan en este dispositivo y se sincronizan al recuperar la conexión.
      </Text>
      <View style={styles.statusRow}>
        <Text style={styles.statusLabel}>Conexión</Text>
        <Text style={isConnected ? styles.connected : styles.disconnected}>{isConnected ? "En línea" : "Sin conexión"}</Text>
      </View>
      <View style={styles.statusRow}>
        <Text style={styles.statusLabel}>Operaciones por revisar</Text>
        <Text style={styles.statusValue}>{isLoading ? "Cargando…" : String(unsyncedCount)}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.actions}>
        <Link href="/sync" asChild>
          <AppButton style={styles.actionButton} variant="secondary">
            <Text style={styles.actionLabel}>Ver cola offline</Text>
          </AppButton>
        </Link>
        {hasPendingOperations && isConnected ? (
          <AppButton disabled={isSyncing} onPress={() => void syncNow()} style={styles.actionButton}>
            <Text style={styles.syncLabel}>{isSyncing ? "Sincronizando…" : "Sincronizar ahora"}</Text>
          </AppButton>
        ) : null}
      </View>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    sectionCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 12, marginTop: 16, padding: 16 },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    sectionDescription: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    statusRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    statusLabel: { color: colors.muted, fontSize: 11 },
    statusValue: { color: colors.text, fontSize: 11, fontWeight: "600" },
    connected: { color: colors.accentInk, fontSize: 11, fontWeight: "700" },
    disconnected: { color: colors.warning, fontSize: 11, fontWeight: "700" },
    error: { color: colors.danger, fontSize: 11, lineHeight: 16 },
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    actionButton: { flexGrow: 1 },
    actionLabel: { color: colors.text, fontSize: 11, fontWeight: "600" },
    syncLabel: { color: colors.accentText, fontSize: 11, fontWeight: "700" },
  })
}