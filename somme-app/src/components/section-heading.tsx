import type { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { useThemeStyles } from "../theme-provider"

export function SectionHeading({
  title,
  note,
  action,
}: {
  title: string
  note?: string
  action?: ReactNode
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.container}>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
      {action}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    container: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 12, marginTop: 24 },
    copy: { gap: 4 },
    title: { color: colors.text, fontSize: 16, fontWeight: "600" },
    note: { color: colors.muted, fontSize: 10 },
  })
}