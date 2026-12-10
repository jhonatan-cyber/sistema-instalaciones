import { Link } from "expo-router"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
import { AppScrollRevealGroup, AppScrollRevealItem, AppScrollRevealScrollView } from "../../components/app-scroll-reveal"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { SkeletonList } from "../../components/skeleton-loader"
import { ScreenHeader } from "../../components/screen-header"
import { ScreenMessage } from "../../components/screen-message"
import type { OfflineOperation } from "../../lib/offline/operation-sync"
import { useThemeStyles } from "../../theme-provider"

const operationLabels: Record<OfflineOperation["type"], string> = {
  "sale.create": "Nueva venta",
  "inventory.adjust": "Ajuste de inventario",
  "attendance.check-in": "Entrada de asistencia",
  "attendance.check-out": "Salida de asistencia",
  "cash.open": "Apertura de caja",
  "cash.close": "Cierre de caja",
  "cash.withdrawal": "Retiro de efectivo",
  "expense.create": "Nuevo gasto",
  "branch.create": "Crear sucursal",
  "branch.update": "Editar sucursal",
  "branch.set-active": "Cambiar estado de sucursal",
  "branch.delete": "Eliminar sucursal",
  "brand.create": "Crear marca",
  "brand.update": "Editar marca",
  "brand.set-active": "Cambiar estado de marca",
  "brand.delete": "Eliminar marca",
}

const statusLabels: Record<OfflineOperation["status"], string> = {
  pending: "Pendiente",
  syncing: "Sincronizando",
  synced: "Sincronizada",
  conflict: "Conflicto",
  rejected: "Rechazada",
}

export function SyncView({
  operations,
  isLoading,
  isConnected,
  isSyncing,
  error,
  onSync,
  onRetry,
}: {
  operations: OfflineOperation[]
  isLoading: boolean
  isConnected: boolean
  isSyncing: boolean
  error: string | null
  onSync: () => void
  onRetry: (operationId: string) => void
}) {
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()

  if (isLoading) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}>
          <ScreenHeader title="Sincronización" subtitle="Leyendo la cola local…" />
          <SkeletonList count={3} />
        </ScrollView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}>
        <Link href="/dashboard" asChild>
          <AppButton variant="secondary" style={styles.backButton}>
            <View style={styles.backButtonContent}>
              <AppChevron direction="left" size={16} />
              <Text style={styles.backLabel}>Resumen</Text>
            </View>
          </AppButton>
        </Link>
        <ScreenHeader
          title="Sincronización"
          subtitle="Cada operación permanece guardada en este dispositivo y separada por usuario."
          style={styles.header}
        />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
        {operations.length === 0 ? (
          <ScreenMessage title="Todo sincronizado" message="No hay operaciones pendientes para esta cuenta." />
        ) : (
          <AppScrollRevealGroup>
            {operations.map((operation, index) => (
              <AppScrollRevealItem index={index} key={operation.operationId}>
                <OfflineOperationCard
                  isConnected={isConnected}
                  isSyncing={isSyncing}
                  onRetry={() => onRetry(operation.operationId)}
                  operation={operation}
                />
              </AppScrollRevealItem>
            ))}
          </AppScrollRevealGroup>
        )}
        {operations.some((operation) => operation.status === "pending") && isConnected ? (
          <AppButton disabled={isSyncing} onPress={onSync} style={styles.syncButton}>
            <Text style={styles.syncLabel}>{isSyncing ? "Sincronizando…" : "Sincronizar ahora"}</Text>
          </AppButton>
        ) : null}
      </AppScrollRevealScrollView>
    </SafeAreaView>
  )
}

function OfflineOperationCard({
  operation,
  isConnected,
  isSyncing,
  onRetry,
}: {
  operation: OfflineOperation
  isConnected: boolean
  isSyncing: boolean
  onRetry: () => void
}) {
  const styles = useThemeStyles(createStyles)
  const showRetry = (operation.status === "conflict" || operation.status === "rejected") && isConnected

  return (
    <View style={styles.operationCard}>
      <View style={styles.operationHeader}>
        <Text style={styles.operationTitle}>{operationLabels[operation.type]}</Text>
        <Text style={[styles.status, styles[`status_${operation.status}`]]}>{statusLabels[operation.status]}</Text>
      </View>
      <Text style={styles.operationDate}>
        {new Date(operation.occurredAt).toLocaleString("es-BO")}
        {operation.branchId ? ` · ${operation.branchId}` : ""}
      </Text>
      {operation.lastError ? <Text style={styles.operationError}>{operation.lastError}</Text> : null}
      <Text style={styles.operationMeta}>Intentos: {operation.attempts} · ID {operation.operationId.slice(0, 8)}</Text>
      {showRetry ? (
        <AppButton disabled={isSyncing} onPress={onRetry} variant="secondary" style={styles.retryButton}>
          <Text style={styles.retryLabel}>{isSyncing ? "Reintentando…" : "Reintentar operación"}</Text>
        </AppButton>
      ) : null}
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingBottom: 32, paddingHorizontal: 20, paddingTop: 12 },
    backButton: { alignSelf: "flex-start", minHeight: 40, paddingHorizontal: 12 },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    backLabel: { color: colors.accentInk, fontSize: 13, fontWeight: "600" },
    header: { paddingTop: 12 },
    error: { color: colors.danger, fontSize: 11, lineHeight: 17, marginBottom: 12 },
    operationCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 8, marginBottom: 10, padding: 14 },
    operationHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    operationTitle: { color: colors.text, flex: 1, fontSize: 13, fontWeight: "600" },
    status: { fontSize: 10, fontWeight: "700" },
    status_pending: { color: colors.accentInk },
    status_syncing: { color: colors.accentInk },
    status_synced: { color: colors.muted },
    status_conflict: { color: colors.danger },
    status_rejected: { color: colors.danger },
    operationDate: { color: colors.muted, fontSize: 10 },
    operationError: { color: colors.danger, fontSize: 11, lineHeight: 17 },
    operationMeta: { color: colors.muted, fontSize: 9 },
    retryButton: { marginTop: 4, minHeight: 40 },
    retryLabel: { color: colors.text, fontSize: 11, fontWeight: "600" },
    syncButton: { marginTop: 10, minHeight: 52 },
    syncLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
  })
}