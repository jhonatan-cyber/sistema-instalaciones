import { Modal, StyleSheet, Text, View } from "react-native"
import { AppButton } from "./app-button"
import { useThemeStyles } from "../theme-provider"

interface ConfirmActionDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  confirmVariant?: "primary" | "danger"
  isLoading?: boolean
  errorMessage?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  confirmVariant = "primary",
  isLoading = false,
  errorMessage,
  onConfirm,
  onCancel,
}: ConfirmActionDialogProps) {
  const styles = useThemeStyles(createStyles)

  function closeIfIdle() {
    if (!isLoading) onCancel()
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={closeIfIdle}
      transparent
      visible={open}
    >
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.errorMessage}>{errorMessage}</Text>
          ) : null}
          <AppButton disabled={isLoading} onPress={onConfirm} style={confirmVariant === "danger" ? styles.dangerButton : undefined}>
            <Text style={styles.primaryButtonLabel}>{confirmLabel}</Text>
          </AppButton>
          <AppButton disabled={isLoading} onPress={onCancel} variant="secondary">
            <Text style={styles.secondaryButtonLabel}>{cancelLabel}</Text>
          </AppButton>
        </View>
      </View>
    </Modal>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    backdrop: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.55)", flex: 1, justifyContent: "center", padding: 24 },
    card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, gap: 10, maxWidth: 440, padding: 20, width: "100%" },
    title: { color: colors.text, fontSize: 20, fontWeight: "700" },
    description: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 4 },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    primaryButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    dangerButton: { backgroundColor: colors.danger },
  })
}