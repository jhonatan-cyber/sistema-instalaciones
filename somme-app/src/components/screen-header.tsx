import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native"
import { useThemeStyles } from "../theme-provider"

export function ScreenHeader({
  title,
  subtitle,
  style,
}: {
  title: string
  subtitle?: string
  style?: StyleProp<ViewStyle>
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    container: { gap: 8, paddingBottom: 20, paddingTop: 20 },
    title: { color: colors.text, fontSize: 28, fontWeight: "600", letterSpacing: -0.8 },
    subtitle: { color: colors.muted, fontSize: 13 },
  })
}