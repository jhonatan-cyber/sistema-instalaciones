import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useThemeStyles } from "../theme-provider"

export type AppToastType = "success" | "error" | "info"

type ToastItem = {
  id: number
  message: string
  type: AppToastType
  durationMs: number
}

type ToastContextValue = {
  toast: ToastItem | null
  activeModalOverlayId: string | null
  registerModalOverlay: (id: string, active: boolean) => void
  showToast: (message: string, type?: AppToastType, durationMs?: number) => void
  hideToast: () => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function AppToastProvider({ children }: { children: ReactNode }) {
  const styles = useThemeStyles(createStyles)
  const [toast, setToast] = useState<ToastItem | null>(null)
  const [modalOverlayIds, setModalOverlayIds] = useState<string[]>([])
  const nextId = useRef(0)

  const hideToast = useCallback(() => setToast(null), [])
  const registerModalOverlay = useCallback((id: string, active: boolean) => {
    setModalOverlayIds((current) => {
      if (active) return current.includes(id) ? current : [...current, id]
      return current.filter((overlayId) => overlayId !== id)
    })
  }, [])
  const showToast = useCallback((message: string, type: AppToastType = "info", durationMs?: number) => {
    setToast({
      id: ++nextId.current,
      message,
      type,
      durationMs: durationMs ?? (type === "error" ? 6000 : 4000),
    })
  }, [])

  useEffect(() => {
    if (!toast) return

    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(toast.message)
    if (toast.durationMs <= 0) return

    const timeout = setTimeout(() => {
      setToast((current) => current?.id === toast.id ? null : current)
    }, toast.durationMs)
    return () => clearTimeout(timeout)
  }, [toast])

  const activeModalOverlayId = modalOverlayIds.at(-1) ?? null
  const value = useMemo(() => ({
    toast,
    activeModalOverlayId,
    registerModalOverlay,
    showToast,
    hideToast,
  }), [activeModalOverlayId, hideToast, registerModalOverlay, showToast, toast])

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        <AppToastOverlay />
      </View>
    </ToastContext.Provider>
  )
}

export function AppToastOverlay({ modalOverlayId }: { modalOverlayId?: string }) {
  const context = useContext(ToastContext)
  if (!context) throw new Error("AppToastOverlay debe usarse dentro de AppToastProvider")

  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { activeModalOverlayId, hideToast, toast } = context
  const isActiveOverlay = modalOverlayId
    ? activeModalOverlayId === modalOverlayId
    : activeModalOverlayId === null
  const icon = toast?.type === "success" ? "✓" : toast?.type === "error" ? "!" : "i"

  if (!isActiveOverlay) return null

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { top: insets.top + 8 }]}>
      {toast ? (
        <View
          accessibilityLabel={toast.message}
          accessibilityLiveRegion={toast.type === "error" ? "assertive" : "polite"}
          accessibilityRole={toast.type === "error" ? "alert" : "summary"}
          accessible
          aria-live={toast.type === "error" ? "assertive" : "polite"}
          style={[styles.toast, styles[toast.type]]}
        >
          <Text accessible={false} style={[styles.icon, styles[`${toast.type}Icon`]]}>{icon}</Text>
          <Text numberOfLines={4} style={styles.message}>{toast.message}</Text>
          <Pressable
            accessibilityLabel="Cerrar notificación"
            accessibilityRole="button"
            onPress={hideToast}
            style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}
          >
            <Text accessible={false} style={styles.closeLabel}>×</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}

export function useAppToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error("useAppToast debe usarse dentro de AppToastProvider")
  return context
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1 },
    overlay: { elevation: 20, left: 0, paddingHorizontal: 16, position: "absolute", right: 0, zIndex: 1000 },
    toast: {
      alignItems: "center",
      alignSelf: "center",
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      elevation: 12,
      flexDirection: "row",
      gap: 12,
      maxWidth: 560,
      paddingLeft: 14,
      paddingRight: 6,
      paddingVertical: 7,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.18,
      shadowRadius: 12,
      width: "100%",
    },
    success: { borderColor: colors.accentBorder },
    error: { borderColor: colors.danger },
    info: { borderColor: colors.border },
    icon: { fontSize: 17, fontWeight: "800", textAlign: "center", width: 22 },
    successIcon: { color: colors.accentInk },
    errorIcon: { color: colors.danger },
    infoIcon: { color: colors.muted },
    message: { color: colors.text, flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
    closeButton: { alignItems: "center", borderRadius: 999, height: 40, justifyContent: "center", width: 40 },
    closeButtonPressed: { backgroundColor: colors.surfaceRaised },
    closeLabel: { color: colors.muted, fontSize: 23, lineHeight: 26 },
  })
}