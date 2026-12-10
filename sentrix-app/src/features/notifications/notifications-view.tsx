import { useCallback, useEffect, useRef, useState } from "react"
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { useRouter } from "expo-router"
import type { Href } from "expo-router"
import { SymbolView } from "expo-symbols"
import { ScreenHeader } from "../../components/screen-header"
import { ScreenMessage } from "../../components/screen-message"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { useAppToast } from "../../components/app-toast"
import { useAuth } from "../../auth/auth-provider"
import { useTheme, useThemeStyles } from "../../theme-provider"
import {
  deleteMobileNotification,
  getMobileNotifications,
  markAllMobileNotificationsAsRead,
  markMobileNotificationAsRead,
  type MobileNotification,
} from "./notifications-api"
import { getMobileNotificationDestination } from "./notifications-view-model"

const PAGE_SIZE = 30

export function NotificationsView() {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { token } = useAuth()
  const { showToast } = useAppToast()
  const [notifications, setNotifications] = useState<MobileNotification[]>([])
  const [total, setTotal] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState<"all" | "unread">("all")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const fetchNotifications = useCallback(async (offset = 0, append = false) => {
    const requestId = ++requestIdRef.current
    if (!token) return { requestId, response: null, append, error: null }
    try {
      const response = await getMobileNotifications(token, {
        limit: PAGE_SIZE,
        offset,
        unreadOnly: filter === "unread",
      })
      return { requestId, response, append, error: null }
    } catch (loadError) {
      return {
        requestId,
        response: null,
        append,
        error: loadError instanceof Error ? loadError.message : "No se pudieron cargar las notificaciones.",
      }
    }
  }, [filter, token])

  const applyNotificationLoad = useCallback((result: Awaited<ReturnType<typeof fetchNotifications>>) => {
    if (result.requestId !== requestIdRef.current) return
    if (result.response) {
      setNotifications((current) => result.append ? [...current, ...result.response.notifications] : result.response.notifications)
      setTotal(result.response.total)
      setUnreadCount(result.response.unreadCount)
      setError(null)
    } else if (result.error) {
      setError(result.error)
    }
    setIsLoading(false)
    setIsRefreshing(false)
    setIsLoadingMore(false)
  }, [])

  const loadError = error ?? (!token ? "Inicia sesión nuevamente para consultar tus notificaciones." : null)

  useEffect(() => {
    void fetchNotifications().then(applyNotificationLoad)
    return () => { requestIdRef.current += 1 }
  }, [applyNotificationLoad, fetchNotifications])

  async function openNotification(notification: MobileNotification) {
    if (!token) return
    if (!notification.read) {
      try {
        await markMobileNotificationAsRead(token, notification.id)
        setNotifications((current) => filter === "unread"
          ? current.filter((item) => item.id !== notification.id)
          : current.map((item) => item.id === notification.id ? { ...item, read: true } : item))
        if (filter === "unread") setTotal((current) => Math.max(0, current - 1))
        setUnreadCount((current) => Math.max(0, current - 1))
      } catch (actionError) {
        showToast(actionError instanceof Error ? actionError.message : "No se pudo marcar como leída.", "error")
        return
      }
    }
    const destination = getMobileNotificationDestination(notification.link)
    if (destination) router.push(destination as Href)
  }

  async function markAllAsRead() {
    if (!token || unreadCount === 0) return
    try {
      await markAllMobileNotificationsAsRead(token)
      setUnreadCount(0)
      if (filter === "unread") {
        setNotifications([])
        setTotal(0)
      } else {
        setNotifications((current) => current.map((item) => ({ ...item, read: true })))
      }
      showToast("Todas las notificaciones quedaron leídas.", "success")
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudieron marcar todas como leídas.", "error")
    }
  }

  function confirmDelete(notification: MobileNotification) {
    Alert.alert("Eliminar notificación", "Esta notificación se quitará de tu bandeja.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => void removeNotification(notification) },
    ])
  }

  async function removeNotification(notification: MobileNotification) {
    if (!token) return
    try {
      await deleteMobileNotification(token, notification.id)
      setNotifications((current) => current.filter((item) => item.id !== notification.id))
      setTotal((current) => Math.max(0, current - 1))
      if (!notification.read) setUnreadCount((current) => Math.max(0, current - 1))
      showToast("Notificación eliminada.", "success")
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudo eliminar la notificación.", "error")
    }
  }

  const contentPadding = { paddingBottom: getAppTabBarContentPadding(insets.bottom) }
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <View style={styles.headerRow}>
        <ScreenHeader title="Notificaciones" subtitle={unreadCount ? `${unreadCount} sin leer` : "Estás al día"} style={styles.header} />
        <Pressable
          accessibilityLabel="Marcar todas como leídas"
          accessibilityRole="button"
          disabled={unreadCount === 0}
          onPress={() => void markAllAsRead()}
          style={({ pressed }) => [styles.markAllButton, (pressed || unreadCount === 0) && styles.buttonMuted]}
        >
          <Text style={styles.markAllText}>Leer todas</Text>
        </Pressable>
      </View>
      <View style={styles.filters}>
        {(["all", "unread"] as const).map((value) => (
          <Pressable
            accessibilityRole="button"
            key={value}
            onPress={() => { if (value !== filter) setIsLoading(true); setFilter(value) }}
            style={[styles.filterButton, filter === value && styles.filterButtonActive]}
          >
            <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>
              {value === "all" ? "Todas" : `Sin leer${unreadCount ? ` (${unreadCount})` : ""}`}
            </Text>
          </Pressable>
        ))}
      </View>
      {loadError && notifications.length === 0 && (!isLoading || !token) ? (
        <ScreenMessage title="No se pudo cargar" message={loadError} actionLabel="Reintentar" onAction={() => { setIsLoading(true); void fetchNotifications().then(applyNotificationLoad) }} />
      ) : (
        <FlatList
          contentContainerStyle={[styles.list, contentPadding, notifications.length === 0 && styles.emptyList]}
          data={notifications}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={isLoading
            ? <Text style={styles.emptyText}>Cargando notificaciones…</Text>
            : <ScreenMessage title={filter === "unread" ? "Sin avisos pendientes" : "Sin notificaciones"} message="Aquí aparecerán los avisos relacionados con tu actividad." />}
          ListFooterComponent={isLoadingMore ? <Text style={styles.loadingMore}>Cargando más…</Text> : undefined}
          onEndReached={() => {
            if (!isLoading && !isLoadingMore && notifications.length < total) {
              setIsLoadingMore(true)
              void fetchNotifications(notifications.length, true).then(applyNotificationLoad)
            }
          }}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl colors={[colors.accent]} onRefresh={() => { setIsRefreshing(true); void fetchNotifications(0).then(applyNotificationLoad) }} refreshing={isRefreshing} tintColor={colors.accent} />}
          renderItem={({ item }) => (
            <View style={[styles.card, !item.read && styles.unreadCard]}>
              <Pressable
                accessibilityLabel={`${item.read ? "Notificación leída" : "Notificación sin leer"}: ${item.title}`}
                accessibilityRole="button"
                onPress={() => void openNotification(item)}
                style={({ pressed }) => [styles.notificationContent, pressed && styles.cardPressed]}
              >
                <View style={styles.notificationTitleRow}>
                  <Text style={styles.notificationTitle} numberOfLines={2}>{item.title}</Text>
                  {!item.read ? <View style={styles.unreadDot} /> : null}
                </View>
                <Text style={styles.notificationBody}>{item.body}</Text>
                <Text style={styles.notificationMeta}>{notificationTypeLabel(item.type)} · {formatDate(item.createdAt)}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel={`Eliminar ${item.title}`}
                accessibilityRole="button"
                onPress={() => confirmDelete(item)}
                style={({ pressed }) => [styles.deleteButton, pressed && styles.cardPressed]}
              >
                <SymbolView name={{ ios: "trash", android: "delete", web: "delete" }} size={17} tintColor={colors.muted} />
              </Pressable>
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
      {loadError && notifications.length > 0 ? <Text style={styles.inlineError}>{loadError}</Text> : null}
    </SafeAreaView>
  )
}

function notificationTypeLabel(type: string) {
  const labels: Record<string, string> = {
    installation_assigned: "Instalación",
    installation_reminder: "Recordatorio de instalación",
    sale: "Venta",
    commission: "Comisión",
    payroll: "Planilla",
    system: "Sistema",
    quotation: "Cotización",
  }
  return labels[type] ?? type.replace(/[_-]+/g, " ")
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Fecha desconocida" : date.toLocaleString("es-BO", { dateStyle: "medium", timeStyle: "short" })
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    headerRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    header: { flex: 1 },
    markAllButton: { backgroundColor: colors.surfaceRaised, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9 },
    markAllText: { color: colors.accentInk, fontSize: 11, fontWeight: "700" },
    buttonMuted: { opacity: 0.45 },
    filters: { flexDirection: "row", gap: 8, marginBottom: 12 },
    filterButton: { borderColor: colors.border, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
    filterButtonActive: { backgroundColor: colors.accent, borderColor: colors.accent },
    filterText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    filterTextActive: { color: colors.accentText },
    list: { gap: 10, paddingTop: 4 },
    emptyList: { flexGrow: 1 },
    emptyText: { color: colors.muted, fontSize: 12, paddingVertical: 20, textAlign: "center" },
    card: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexDirection: "row", overflow: "hidden" },
    unreadCard: { borderColor: colors.accent, borderLeftWidth: 3 },
    notificationContent: { flex: 1, gap: 7, padding: 14 },
    cardPressed: { opacity: 0.72 },
    notificationTitleRow: { alignItems: "center", flexDirection: "row", gap: 8 },
    notificationTitle: { color: colors.text, flex: 1, fontSize: 13, fontWeight: "700" },
    unreadDot: { backgroundColor: colors.accent, borderRadius: 4, height: 8, width: 8 },
    notificationBody: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    notificationMeta: { color: colors.muted, fontSize: 9, textTransform: "capitalize" },
    deleteButton: { alignItems: "center", justifyContent: "center", minHeight: 52, paddingHorizontal: 14 },
    loadingMore: { color: colors.muted, fontSize: 11, paddingVertical: 14, textAlign: "center" },
    inlineError: { color: colors.danger, fontSize: 11, paddingVertical: 8 },
  })
}