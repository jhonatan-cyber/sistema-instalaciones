import { useCallback, useEffect, useRef, useState } from "react"
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { router, useLocalSearchParams } from "expo-router"
import { AppButton } from "../../../../components/app-button"
import { AppChevron } from "../../../../components/app-chevron"
import { AppSelect } from "../../../../components/app-select"
import { ScreenHeader } from "../../../../components/screen-header"
import { ScreenMessage } from "../../../../components/screen-message"
import { getAppTabBarContentPadding } from "../../../../components/app-tab-bar-layout"
import { useAuth } from "../../../../auth/auth-provider"
import { getBranches, getProductKardex } from "../../../../lib/mobile-api"
import { getMovementSourceLabel } from "../../../../features/inventory/kardex-view-model"
import { useTheme, useThemeStyles } from "../../../../theme-provider"
import type { MobileBranch, MobileProductKardexMovement, MobileProductKardexStats } from "../../../../types/mobile"

const PAGE_SIZE = 50

export default function ProductKardexScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const productId = Array.isArray(id) ? id[0] : id
  const { token } = useAuth()
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const loadingMoreRef = useRef(false)
  const requestVersionRef = useRef(0)
  const [productName, setProductName] = useState("Kardex del producto")
  const [movements, setMovements] = useState<MobileProductKardexMovement[]>([])
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [branchId, setBranchId] = useState("all")
  const [branchesError, setBranchesError] = useState<string | null>(null)
  const [stats, setStats] = useState<MobileProductKardexStats | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadPage = useCallback(async (nextPage: number, refreshing = false) => {
    if (!token || !productId) {
      setError("No se pudo identificar el producto o la sesión.")
      setIsLoading(false)
      return
    }
    if (nextPage > 1 && loadingMoreRef.current) return
    const requestVersion = nextPage === 1 ? ++requestVersionRef.current : requestVersionRef.current
    if (nextPage > 1) {
      loadingMoreRef.current = true
      setIsLoadingMore(true)
    } else if (refreshing) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    if (nextPage === 1) setStats(null)

    try {
      const result = await getProductKardex(token, productId, { page: nextPage, limit: PAGE_SIZE, branchId })
      if (requestVersion !== requestVersionRef.current) return
      setProductName(result.product.name)
      setTotal(result.total)
      setStats(result.stats ?? null)
      setMovements((current) => nextPage === 1 ? result.movements : [...current, ...result.movements])
      setPage(nextPage)
      setError(null)
    } catch (loadError) {
      if (requestVersion === requestVersionRef.current) {
        setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el kardex.")
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        setIsLoading(false)
        setIsRefreshing(false)
        setIsLoadingMore(false)
        loadingMoreRef.current = false
      }
    }
  }, [branchId, productId, token])

  useEffect(() => {
    if (!token) return
    let active = true

    getBranches(token)
      .then((result) => {
        if (active) {
          setBranches(result)
          setBranchesError(null)
        }
      })
      .catch(() => {
        if (active) setBranchesError("No se pudieron cargar las sucursales y almacenes.")
      })

    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    void Promise.resolve().then(() => loadPage(1))
  }, [loadPage])

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppButton onPress={() => router.back()} style={styles.backButton}>
        <View style={styles.backButtonContent}>
          <AppChevron direction="left" size={16} tintColor={colors.accentText} />
          <Text style={styles.backButtonLabel}>Atrás</Text>
        </View>
      </AppButton>
      {error && movements.length === 0 && !isLoading ? (
        <ScreenMessage title="No se pudo cargar el kardex" message={error} actionLabel="Reintentar" onAction={() => void loadPage(1)} />
      ) : (
        <FlatList
          contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
          data={movements}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.loadingText}>Cargando movimientos…</Text>
            </View>
          ) : (
            <ScreenMessage title="Sin movimientos" message="Este producto todavía no tiene movimientos de inventario registrados." />
          )}
          ListFooterComponent={isLoadingMore ? <ActivityIndicator color={colors.accent} style={styles.footerLoader} /> : undefined}
          ListHeaderComponent={(
            <>
              <ScreenHeader title="Kardex" subtitle={productName} />
              <AppSelect
                accessibilityLabel="Filtrar kardex por sucursal o almacén"
                centered
                labelAtStart
                label="Ubicación"
                onSelect={(value) => {
                  requestVersionRef.current += 1
                  loadingMoreRef.current = false
                  setIsLoadingMore(false)
                  setMovements([])
                  setPage(1)
                  setStats(null)
                  setTotal(0)
                  setError(null)
                  setBranchId(value)
                }}
                options={[
                  { value: "all", label: "Todas las sucursales y almacenes" },
                  ...branches.map((branch) => ({
                    value: branch.id,
                    label: `${branch.type?.toLowerCase() === "warehouse" ? "Almacén" : "Sucursal"} · ${branch.name}`,
                  })),
                ]}
                selectedValue={branchId}
              />
              {branchesError ? <Text style={styles.error}>{branchesError}</Text> : null}
              <View style={styles.stats}>
                <StatCard label="Entradas" value={stats ? `${stats.entries} un.` : "—"} styles={styles} />
                <StatCard label="Salidas" value={stats ? `${stats.exits} un.` : "—"} styles={styles} />
                <StatCard label="Transferencias" value={stats ? `${stats.transfers} un.` : "—"} styles={styles} />
              </View>
              <Text style={styles.totalLabel}>{total} movimientos registrados</Text>
              {error ? <Text style={styles.error}>{error}</Text> : null}
            </>
          )}
          onEndReached={() => {
            if (!isLoading && !isLoadingMore && movements.length < total) void loadPage(page + 1)
          }}
          onEndReachedThreshold={0.4}
          refreshControl={(
            <RefreshControl
              colors={[colors.accent]}
              onRefresh={() => void loadPage(1, true)}
              refreshing={isRefreshing}
              tintColor={colors.accent}
            />
          )}
          renderItem={({ item }) => <MovementCard movement={item} styles={styles} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

function StatCard({
  label,
  value,
  styles,
}: {
  label: string
  value: number | string
  styles: ReturnType<typeof createStyles>
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  )
}

function MovementCard({
  movement,
  styles,
}: {
  movement: MobileProductKardexMovement
  styles: ReturnType<typeof createStyles>
}) {
  const quantity = Number(movement.quantity)
  const quantityLabel = `${quantity > 0 ? "+" : ""}${quantity}`
  return (
    <View style={styles.movementCard}>
      <View style={styles.movementHeading}>
        <View style={styles.movementCopy}>
          <Text style={styles.movementTitle}>{movement.title ?? getMovementTypeLabel(movement.type)}</Text>
          <Text style={styles.movementSource}>Fuente: {getMovementSourceLabel(movement.source)}</Text>
          <Text style={styles.movementDate}>{formatDate(movement.date)}</Text>
        </View>
        <Text style={[styles.quantity, quantity < 0 ? styles.quantityOut : styles.quantityIn]}>{quantityLabel}</Text>
      </View>
      {movement.branchName ? <Text style={styles.movementMeta}>Ubicación: {movement.branchName}</Text> : null}
      {movement.source === "venta" && movement.clientName ? (
        <Text style={styles.movementMeta}>Cliente: {movement.clientName}</Text>
      ) : null}
      {movement.stockBefore !== null || movement.stockAfter !== null ? (
        <Text style={styles.movementMeta}>Stock: {movement.stockBefore ?? "—"} → {movement.stockAfter ?? "—"}</Text>
      ) : null}
      {movement.userName ? <Text style={styles.movementMeta}>Usuario: {movement.userName}</Text> : null}
      {movement.notes ? <Text style={styles.movementNotes}>{movement.notes}</Text> : null}
    </View>
  )
}

function getMovementTypeLabel(type: MobileProductKardexMovement["type"]) {
  switch (type) {
    case "entrada": return "Entrada"
    case "salida": return "Salida"
    case "transferencia": return "Transferencia"
    case "ajuste": return "Ajuste"
  }
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function createStyles(colors: import("../../../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    backButton: { marginBottom: 8, width: "100%" },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    backButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    content: { flexGrow: 1, gap: 10 },
    stats: { flexDirection: "row", gap: 8, marginTop: 12 },
    statCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flex: 1, gap: 4, padding: 10 },
    statLabel: { color: colors.muted, fontSize: 10 },
    statValue: { color: colors.text, fontSize: 14, fontWeight: "700" },
    totalLabel: { color: colors.muted, fontSize: 11, marginBottom: 4 },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    loading: { alignItems: "center", gap: 10, justifyContent: "center", minHeight: 180 },
    loadingText: { color: colors.muted, fontSize: 12 },
    movementCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 7, padding: 13 },
    movementHeading: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    movementCopy: { flex: 1, gap: 3 },
    movementTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
    movementSource: { color: colors.accentInk, fontSize: 11, fontWeight: "600" },
    movementDate: { color: colors.muted, fontSize: 10 },
    quantity: { fontSize: 14, fontWeight: "700" },
    quantityIn: { color: colors.accentInk },
    quantityOut: { color: colors.danger },
    movementMeta: { color: colors.muted, fontSize: 10, lineHeight: 15 },
    movementNotes: { color: colors.text, fontSize: 11, lineHeight: 16 },
    footerLoader: { marginVertical: 18 },
  })
}