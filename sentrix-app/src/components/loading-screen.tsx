import { Image, StyleSheet, Text, View } from "react-native"
import { SkeletonBlock } from "./skeleton-loader"
import { useThemeStyles } from "../theme-provider"

export function LoadingScreen() {
  const styles = useThemeStyles(createStyles)
  return (
    <View accessibilityLabel="Cargando SENTRIX" accessibilityRole="progressbar" style={styles.container}>
      <Image
        accessible={false}
        resizeMode="contain"
        source={require("../../assets/images/icon.png")}
        style={styles.brandLogo}
      />
      <SkeletonBlock height={10} width={116} />
      <SkeletonBlock height={24} style={styles.title} width={184} />
      <Text style={styles.label}>Cargando SENTRIX…</Text>
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    container: {
      alignItems: "center",
      backgroundColor: colors.background,
      flex: 1,
      gap: 12,
      justifyContent: "center",
      paddingHorizontal: 24,
    },
    brandLogo: { backgroundColor: "#000000", borderRadius: 20, height: 64, width: 64 },
    title: { marginTop: 4 },
    label: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 4,
    },
  })
}