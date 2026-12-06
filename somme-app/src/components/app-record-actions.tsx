import { SymbolView } from "expo-symbols"
import type { ComponentProps } from "react"
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import { AppIconButton } from "./app-icon-button"

type RecordActionBase = {
  accessibilityLabel: string
  disabled?: boolean
  onPress: () => void
}

export type AppRecordAction =
  | (RecordActionBase & { type: "view" })
  | (RecordActionBase & { type: "kardex" })
  | (RecordActionBase & { type: "edit" })
  | (RecordActionBase & { type: "delete" })
  | (RecordActionBase & { type: "toggle"; active: boolean })

export function AppRecordActions({
  actions,
  style,
}: {
  actions: AppRecordAction[]
  style?: StyleProp<ViewStyle>
}) {
  if (actions.length === 0) return null

  return (
    <View style={[styles.actions, style]}>
      {actions.map((action, index) => {
        const appearance = getActionAppearance(action)

        return (
          <AppIconButton
            accessibilityLabel={action.accessibilityLabel}
            disabled={action.disabled}
            iconName={appearance.iconName}
            key={`${action.type}-${index}`}
            onPress={action.onPress}
            tone={appearance.tone}
          />
        )
      })}
    </View>
  )
}

function getActionAppearance(action: AppRecordAction): {
  iconName: ComponentProps<typeof SymbolView>["name"]
  tone: "accent" | "default" | "danger" | "info" | "purple" | "warning"
} {
  if (action.type === "view") {
    return { iconName: { ios: "eye", android: "visibility", web: "visibility" }, tone: "purple" as const }
  }

  if (action.type === "kardex") {
    return { iconName: { ios: "list.bullet.rectangle", android: "receipt_long", web: "receipt_long" }, tone: "accent" as const }
  }

  if (action.type === "edit") {
    return { iconName: { ios: "pencil", android: "edit", web: "edit" }, tone: "info" as const }
  }

  if (action.type === "delete") {
    return { iconName: { ios: "trash", android: "delete", web: "delete" }, tone: "danger" as const }
  }

  return action.active
    ? { iconName: { ios: "poweroff", android: "power_off", web: "power_off" }, tone: "warning" as const }
    : { iconName: { ios: "poweron", android: "power_settings_new", web: "power_settings_new" }, tone: "accent" as const }
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-start" },
})