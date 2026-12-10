import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { AppFormSheet } from "./app-form-sheet"
import { AppTextInput } from "./app-text-input"
import type { AppSelectOption } from "./app-select"
import { useThemeStyles } from "../theme-provider"

export function AppMultiSelect({
  accessibilityLabel,
  label,
  onSelect,
  options,
  selectedValues,
}: {
  accessibilityLabel?: string
  label: string
  onSelect: (values: string[]) => void
  options: AppSelectOption[]
  selectedValues: string[]
}) {
  const styles = useThemeStyles(createStyles)
  const [isVisible, setIsVisible] = useState(false)
  const [search, setSearch] = useState("")
  const selectedLabels = options.filter((option) => selectedValues.includes(option.value)).map((option) => option.label)
  const normalizedSearch = search.trim().toLocaleLowerCase()
  const visibleOptions = normalizedSearch
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(normalizedSearch))
    : options

  function close() {
    setIsVisible(false)
    setSearch("")
  }

  return (
    <View>
      <Pressable
        accessibilityLabel={`${accessibilityLabel ?? label}: ${selectedLabels.length ? selectedLabels.join(", ") : "Seleccionar"}`}
        accessibilityRole="button"
        onPress={() => setIsVisible(true)}
        style={styles.field}
      >
        <View style={styles.fieldCopy}>
          <Text style={styles.fieldLabel}>{label}</Text>
          <Text numberOfLines={1} style={styles.fieldValue}>
            {selectedLabels.length ? selectedLabels.join(", ") : "Seleccionar"}
          </Text>
        </View>
      </Pressable>
      <AppFormSheet
        footer={<Text style={styles.hint}>{`Seleccionados: ${selectedValues.length}. Toca una opción para agregarla o quitarla.`}</Text>}
        onClose={close}
        subtitle="Puedes elegir más de una opción."
        title={label}
        visible={isVisible}
      >
        <AppTextInput
          accessibilityLabel={`Buscar ${label.toLocaleLowerCase()}`}
          onChangeText={setSearch}
          placeholder={`Buscar ${label.toLocaleLowerCase()}`}
          style={styles.search}
          value={search}
        />
        <View style={styles.options}>
          {visibleOptions.map((option) => {
            const selected = selectedValues.includes(option.value)
            return (
              <Pressable
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={option.value}
                onPress={() => onSelect(selected
                  ? selectedValues.filter((value) => value !== option.value)
                  : [...selectedValues, option.value])}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{option.label}</Text>
                {selected ? <Text style={styles.selectedMark}>✓</Text> : null}
              </Pressable>
            )
          })}
          {visibleOptions.length === 0 ? <Text style={styles.hint}>No se encontraron opciones.</Text> : null}
        </View>
      </AppFormSheet>
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    field: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, flexDirection: "row", minHeight: 54, paddingHorizontal: 12, paddingVertical: 9 },
    fieldCopy: { flex: 1, gap: 3, minWidth: 0 },
    fieldLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    fieldValue: { color: colors.text, fontSize: 13, fontWeight: "600" },
    search: { marginBottom: 12 },
    options: { gap: 8 },
    option: { alignItems: "center", borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 48, paddingHorizontal: 14 },
    optionSelected: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
    optionLabel: { color: colors.text, flex: 1, fontSize: 13 },
    optionLabelSelected: { color: colors.accentInk, fontWeight: "600" },
    selectedMark: { color: colors.accentInk, fontSize: 16, fontWeight: "700", paddingLeft: 12 },
    hint: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
  })
}