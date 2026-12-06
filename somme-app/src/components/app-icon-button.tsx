import { SymbolView } from "expo-symbols"
import type { ComponentProps } from "react"
import {
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { AppButton } from "./app-button"
import { useTheme, useThemeStyles } from "../theme-provider"

export function AppIconButton({
  accessibilityLabel,
  danger = false,
  iconName,
  iconSize = 20,
  style,
  tone,
  ...props
}: Omit<PressableProps, "children" | "style"> & {
  accessibilityLabel: string
  danger?: boolean
  iconName: ComponentProps<typeof SymbolView>["name"]
  iconSize?: number
  style?: StyleProp<ViewStyle>
  tone?: "accent" | "default" | "danger" | "info" | "purple" | "warning"
}) {
  const { colors, mode } = useTheme()
  const styles = useThemeStyles(createStyles)
  const resolvedTone = danger ? "danger" : tone ?? "default"
  const toneStyle = resolvedTone === "default" ? undefined : styles[resolvedTone]
  const hasFilledTone = mode === "light" && resolvedTone !== "default"
  const filledToneStyle = hasFilledTone ? styles[`${resolvedTone}Filled`] : undefined

  return (
    <AppButton
      {...props}
      accessibilityLabel={accessibilityLabel}
      style={[styles.button, toneStyle, filledToneStyle, style]}
      variant="secondary"
    >
      <SymbolView
        name={iconName}
        size={iconSize}
        tintColor={hasFilledTone ? "#FFFFFF" : resolvedTone === "default" ? colors.text : colors[resolvedTone]}
      />
    </AppButton>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    button: { height: 48, minHeight: 48, paddingHorizontal: 0, width: 48 },
    danger: { borderColor: colors.danger },
    accent: { borderColor: colors.accent },
    info: { borderColor: colors.info },
    purple: { borderColor: colors.purple },
    warning: { borderColor: colors.warning },
    dangerFilled: { backgroundColor: "#D64E4E", borderColor: "#D64E4E" },
    accentFilled: { backgroundColor: "#72A82D", borderColor: "#72A82D" },
    infoFilled: { backgroundColor: "#397DE0", borderColor: "#397DE0" },
    purpleFilled: { backgroundColor: colors.purple, borderColor: colors.purple },
    warningFilled: { backgroundColor: "#D97720", borderColor: "#D97720" },
  })
}