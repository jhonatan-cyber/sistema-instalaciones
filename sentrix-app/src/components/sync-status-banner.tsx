import { Link } from "expo-router"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useOfflineSync } from "../lib/offline/sync-provider"
import { useThemeStyles } from "../theme-provider"

export function SyncStatusBanner() {
  const styles = useThemeStyles(createStyles)
  const { operations, isConnected, isSyncing, error, syncNow } = useOfflineSync()
  const pendingCount = operations.filter((operation) => operation.status === "pending").length
  const issueCount = operations.filter(
    (operation) => operation.status === "conflict" || operation.status === "rejected",
  ).length

  if (!pendingCount && !issueCount && !isSyncing && !error) return null

  return (
    <View style={styles.container}>
      <Link href="/sync" asChild>
        <Pressable accessibilityRole="button" style={styles.summary}>
          <View style={[styles.indicator, issueCount > 0 && styles.issueIndicator]} />
          <Text style={styles.text} numberOfLines={1}>
            {isSyncing
              ? "Sincronizando operaciones…"
              : issueCount
                ? `${issueCount} operaciones requieren revisión`
                : pendingCount
                  ? `${pendingCount} operaciones pendientes ${isConnected ? "de sincronizar" : "sin conexión"}`
                  : error || "Sincronización pendiente"}
          </Text>
        </Pressable>
      </Link>
      {pendingCount > 0 && isConnected && !isSyncing ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void syncNow()}
          style={({ pressed }) => [styles.syncButton, pressed && styles.syncButtonPressed]}
        >
          <Text style={styles.syncButtonLabel}>Enviar</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: colors.surfaceRaised,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 16,
  },
  summary: { alignItems: "center", flex: 1, flexDirection: "row", gap: 9, minHeight: 44 },
  indicator: { backgroundColor: colors.accent, borderRadius: 4, height: 8, width: 8 },
  issueIndicator: { backgroundColor: colors.danger },
  text: { color: colors.text, flex: 1, fontSize: 10, fontWeight: "600" },
  syncButton: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 8, justifyContent: "center", minHeight: 30, paddingHorizontal: 12 },
  syncButtonPressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.98 }] },
  syncButtonLabel: { color: colors.accentText, fontSize: 10, fontWeight: "700" },
  })
}