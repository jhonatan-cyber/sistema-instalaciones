import type { ReactNode } from "react"
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import { useThemeStyles } from "../theme-provider"

export function AppListCard({
  children,
  style,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const styles = useThemeStyles(createStyles)

  return <View style={[styles.card, style]}>{children}</View>
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
    },
  })
}