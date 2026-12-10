import { StyleSheet, TextInput, type StyleProp, type TextInputProps, type TextStyle } from "react-native"
import { useTheme, useThemeStyles } from "../theme-provider"

type InputVariant = "default" | "subtle"

export function AppTextInput({
  variant = "default",
  placeholderTextColor,
  style,
  ...props
}: TextInputProps & { variant?: InputVariant; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)

  return (
    <TextInput
      {...props}
      placeholderTextColor={placeholderTextColor ?? colors.muted}
      style={[styles.input, styles[variant], props.multiline && styles.multiline, style]}
    />
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, color: colors.text, fontSize: 14, minHeight: 50, paddingHorizontal: 14 },
    default: {},
    subtle: { backgroundColor: colors.background, borderRadius: 9999, fontSize: 13, minHeight: 46, paddingHorizontal: 12 },
    multiline: { borderRadius: 12 },
  })
}