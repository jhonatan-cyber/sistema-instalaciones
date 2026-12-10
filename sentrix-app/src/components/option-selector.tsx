import { Pressable, StyleSheet, Text, View } from "react-native"
import { useThemeStyles } from "../theme-provider"

export type SelectOption = { value: string; label: string }

export function OptionSelector({
  options,
  selectedValue,
  onSelect,
  accessibilityLabel,
  centered = false,
}: {
  options: SelectOption[]
  selectedValue: string | null
  onSelect: (value: string) => void
  accessibilityLabel?: string
  centered?: boolean
}) {
  const styles = useThemeStyles(createStyles)

  return (
    <View accessibilityLabel={accessibilityLabel} style={[styles.options, centered && styles.optionsCentered]}>
      {options.map((option) => {
        const selected = option.value === selectedValue

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onSelect(option.value)}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{option.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    optionsCentered: { justifyContent: "center" },
    option: { borderColor: colors.border, borderRadius: 9999, borderWidth: 1, flexShrink: 0, paddingHorizontal: 12, paddingVertical: 9 },
    optionSelected: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
    label: { color: colors.muted, flexShrink: 0, fontSize: 11 },
    labelSelected: { color: colors.accentInk, fontWeight: "600" },
  })
}