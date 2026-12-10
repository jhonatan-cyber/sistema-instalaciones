import { useEffect, useId, useRef, type ComponentRef, type ReactNode } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { AppButton } from "./app-button"
import { AppIconButton } from "./app-icon-button"
import { AppToastOverlay, useAppToast } from "./app-toast"
import { useThemeStyles } from "../theme-provider"

export function AppFormSheet({
  children,
  closeDisabled = false,
  footer,
  onClose,
  scrollable = true,
  scrollToTopKey,
  subtitle,
  title,
  visible,
}: {
  children: ReactNode
  closeDisabled?: boolean
  footer: ReactNode
  onClose: () => void
  scrollable?: boolean
  scrollToTopKey?: number | string
  subtitle?: string
  title: string
  visible: boolean
}) {
  const styles = useThemeStyles(createStyles)
  const { registerModalOverlay } = useAppToast()
  const modalOverlayId = useId()
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)

  useEffect(() => {
    registerModalOverlay(modalOverlayId, visible)
    return () => registerModalOverlay(modalOverlayId, false)
  }, [modalOverlayId, registerModalOverlay, visible])

  useEffect(() => {
    if (visible && scrollToTopKey !== undefined) scrollRef.current?.scrollTo({ y: 0, animated: false })
  }, [scrollToTopKey, visible])

  const requestClose = () => {
    if (!closeDisabled) onClose()
  }

  return (
    <Modal animationType="slide" onRequestClose={requestClose} transparent visible={visible}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.backdrop}>
        <View style={[styles.sheet, !scrollable && styles.sheetExpanded]}>
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <AppIconButton
              accessibilityLabel="Cerrar formulario"
              disabled={closeDisabled}
              iconName={{ ios: "xmark", android: "close", web: "close" }}
              onPress={requestClose}
            />
          </View>
          {scrollable ? (
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              ref={scrollRef}
              showsVerticalScrollIndicator={false}
              style={styles.scroll}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.content, styles.fillContent]}>{children}</View>
          )}
          <View style={styles.footer}>{footer}</View>
        </View>
        <AppToastOverlay modalOverlayId={modalOverlayId} />
      </KeyboardAvoidingView>
    </Modal>
  )
}

export function AppFormActions({
  cancelDisabled = false,
  cancelLabel = "Cancelar",
  onCancel,
  onSubmit,
  submitDisabled = false,
  submitLabel,
  submitting = false,
  submittingLabel = "Guardando…",
}: {
  cancelDisabled?: boolean
  cancelLabel?: string
  onCancel: () => void
  onSubmit: () => void
  submitDisabled?: boolean
  submitLabel: string
  submitting?: boolean
  submittingLabel?: string
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.actions}>
      <AppButton disabled={cancelDisabled} onPress={onCancel} style={styles.action} variant="secondary">
        <Text style={styles.secondaryLabel}>{cancelLabel}</Text>
      </AppButton>
      <AppButton disabled={submitDisabled || submitting} onPress={onSubmit} style={styles.action}>
        <Text style={styles.primaryLabel}>{submitting ? submittingLabel : submitLabel}</Text>
      </AppButton>
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    backdrop: { backgroundColor: "rgba(0,0,0,0.58)", flex: 1, justifyContent: "flex-end", padding: 12 },
    sheet: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 24, borderWidth: 1, maxHeight: "92%", maxWidth: 520, width: "100%" },
    sheetExpanded: { flex: 1 },
    header: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 12, justifyContent: "space-between", padding: 16 },
    heading: { flex: 1, gap: 5, minWidth: 0 },
    title: { color: colors.text, fontSize: 20, fontWeight: "700" },
    subtitle: { color: colors.muted, fontSize: 12, lineHeight: 17 },
    scroll: { flexShrink: 1 },
    content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
    fillContent: { flex: 1, minHeight: 0 },
    footer: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, padding: 16 },
    actions: { flexDirection: "row", gap: 10 },
    action: { flex: 1, minWidth: 0 },
    primaryLabel: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    secondaryLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}