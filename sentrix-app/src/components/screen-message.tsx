import { StyleSheet, Text, View } from "react-native"
import { AppButton } from "./app-button"
import { useThemeStyles } from "../theme-provider"

export function ScreenMessage({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string
  message: string
  actionLabel?: string
  onAction?: () => void
}) {
  const styles = useThemeStyles(createStyles)
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <AppButton
          onPress={onAction}
          style={styles.button}
        >
          <Text style={styles.buttonLabel}>{actionLabel}</Text>
        </AppButton>
      ) : null}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  message: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
    textAlign: "center",
  },
  button: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  buttonLabel: {
    color: colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },
  })
}