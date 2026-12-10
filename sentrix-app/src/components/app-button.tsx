import type { ReactNode } from "react"
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { useThemeStyles } from "../theme-provider"

type ButtonVariant = "primary" | "secondary"
type ButtonSize = "regular" | "compact" | "large"

export function AppButton({
  children,
  variant = "primary",
  size = "regular",
  style,
  disabled,
  ...props
}: Omit<PressableProps, "children" | "style"> & {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  style?: StyleProp<ViewStyle>
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <Pressable
      {...props}
      accessibilityRole={props.accessibilityRole ?? "button"}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        styles[size],
        style,
        pressed && !disabled && styles.pressed,
        pressed && variant === "secondary" && !disabled && styles.secondaryPressed,
        disabled && styles.disabled,
      ]}
    >
      {children}
    </Pressable>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    button: { alignItems: "center", borderRadius: 9999, justifyContent: "center", minHeight: 48, paddingHorizontal: 16 },
    primary: { backgroundColor: colors.accent },
    secondary: { backgroundColor: "transparent", borderColor: colors.border, borderWidth: 1 },
    regular: {},
    compact: { minHeight: 48, paddingHorizontal: 16 },
    large: { minHeight: 54 },
    pressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.99 }] },
    secondaryPressed: { backgroundColor: colors.surfaceRaised, transform: [{ scale: 0.99 }] },
    disabled: { opacity: 0.55 },
  })
}