import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { AppFormSheet } from "./app-form-sheet.tsx"
import { AppTextInput } from "./app-text-input"
import { useThemeStyles } from "../theme-provider"

export type AppSelectOption = { value: string; label: string }

export function AppSelect({
  accessibilityLabel,
  centered = false,
  inlineLabel = false,
  labelAtStart = false,
  label,
  searchable = false,
  showLabel = true,
  onSelect,
  options,
  selectedValue,
}: {
  accessibilityLabel?: string
  centered?: boolean
  inlineLabel?: boolean
  labelAtStart?: boolean
  label: string
  searchable?: boolean
  showLabel?: boolean
  onSelect: (value: string) => void
  options: AppSelectOption[]
  selectedValue: string | null
}) {
  const styles = useThemeStyles(createStyles)
  const [isVisible, setIsVisible] = useState(false)
  const [search, setSearch] = useState("")
  const selectedOption = options.find((option) => option.value === selectedValue)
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
        accessibilityLabel={`${accessibilityLabel ?? label}: ${selectedOption?.label ?? "Seleccionar"}`}
        accessibilityRole="button"
        onPress={() => setIsVisible(true)}
        style={styles.field}
      >
        <View style={[styles.fieldCopy, centered && styles.fieldCopyCentered, inlineLabel && styles.fieldCopyInline, centered && inlineLabel && styles.fieldCopyInlineCentered]}>
          {showLabel ? <Text style={[styles.fieldLabel, inlineLabel && styles.fieldLabelInline, labelAtStart && styles.fieldLabelAtStart, centered && !inlineLabel && !labelAtStart && styles.fieldTextCentered]}>{label}</Text> : null}
          <Text numberOfLines={1} style={[styles.fieldValue, inlineLabel && styles.fieldValueInline, centered && !inlineLabel && styles.fieldValueCentered]}>{selectedOption?.label ?? "Seleccionar"}</Text>
        </View>
      </Pressable>
      <AppFormSheet
        footer={<Text style={styles.hint}>{searchable ? "La selección se aplica al instante. Busca por nombre." : "La selección se aplica al instante."}</Text>}
        onClose={close}
        subtitle="Elige una opción de la lista."
        title={label}
        visible={isVisible}
      >
        {searchable ? (
          <AppTextInput
            accessibilityLabel={`Buscar ${label.toLocaleLowerCase()}`}
            onChangeText={setSearch}
            placeholder={`Buscar ${label.toLocaleLowerCase()}`}
            style={styles.search}
            value={search}
          />
        ) : null}
        <View style={styles.options}>
          {visibleOptions.map((option) => {
            const selected = option.value === selectedValue

            return (
              <Pressable
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={option.value}
                onPress={() => {
                  onSelect(option.value)
                  close()
                }}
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
    field: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 54, paddingHorizontal: 12, paddingVertical: 9 },
    fieldCopy: { flex: 1, gap: 3, minWidth: 0 },
    fieldCopyCentered: { alignItems: "center" },
    fieldCopyInline: { alignItems: "center", flexDirection: "row", gap: 6 },
    fieldCopyInlineCentered: { justifyContent: "center" },
    fieldLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    fieldLabelAtStart: { alignSelf: "flex-start" },
    fieldLabelInline: { flexShrink: 0 },
    fieldValue: { color: colors.text, fontSize: 13, fontWeight: "600" },
    fieldValueCentered: { textAlign: "center", width: "100%" },
    fieldValueInline: { flexShrink: 1, minWidth: 0 },
    fieldTextCentered: { textAlign: "center" },
    options: { gap: 8 },
    search: { marginBottom: 12 },
    option: { alignItems: "center", borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 48, paddingHorizontal: 14 },
    optionSelected: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
    optionLabel: { color: colors.text, flex: 1, fontSize: 13 },
    optionLabelSelected: { color: colors.accentInk, fontWeight: "600" },
    selectedMark: { color: colors.accentInk, fontSize: 16, fontWeight: "700", paddingLeft: 12 },
    hint: { color: colors.muted, fontSize: 12, textAlign: "center" },
  })
}