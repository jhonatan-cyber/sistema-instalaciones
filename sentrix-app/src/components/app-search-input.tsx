import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native"
import { useTheme, useThemeStyles } from "../theme-provider"

type AppSearchInputProps = Omit<TextInputProps, "onChangeText" | "style" | "value"> & {
  containerStyle?: StyleProp<ViewStyle>
  inputStyle?: StyleProp<TextStyle>
  onChangeText: (value: string) => void
  onClear?: () => void
  value: string
}

export function AppSearchInput({
  accessibilityLabel,
  autoCapitalize = "none",
  autoCorrect = false,
  containerStyle,
  inputStyle,
  onChangeText,
  onClear,
  placeholderTextColor,
  value,
  ...props
}: AppSearchInputProps) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)

  function clearSearch() {
    if (onClear) onClear()
    else onChangeText("")
  }

  return (
    <View style={[styles.container, containerStyle]}>
      <View accessible={false} style={styles.searchIcon}>
        <View style={styles.searchIconLens} />
        <View style={styles.searchIconHandle} />
      </View>
      <TextInput
        {...props}
        accessibilityLabel={accessibilityLabel ?? "Buscar"}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        onChangeText={onChangeText}
        placeholderTextColor={placeholderTextColor ?? colors.muted}
        style={[styles.input, inputStyle]}
        value={value}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityLabel="Limpiar búsqueda"
          accessibilityRole="button"
          hitSlop={8}
          onPress={clearSearch}
          style={styles.clearButton}
        >
          <Text style={styles.clearButtonLabel}>×</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    container: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 9999,
      borderWidth: 1,
      flexDirection: "row",
      gap: 10,
      minHeight: 52,
      paddingHorizontal: 15,
    },
    searchIcon: { height: 20, justifyContent: "center", width: 20 },
    searchIconLens: { borderColor: colors.accent, borderRadius: 7, borderWidth: 2, height: 13, width: 13 },
    searchIconHandle: {
      backgroundColor: colors.accent,
      borderRadius: 1,
      bottom: 1,
      height: 2,
      position: "absolute",
      right: 0,
      transform: [{ rotate: "45deg" }],
      width: 7,
    },
    input: { color: colors.text, flex: 1, fontSize: 14, minHeight: 48, paddingVertical: 0 },
    clearButton: { alignItems: "center", height: 40, justifyContent: "center", width: 40 },
    clearButtonLabel: { color: colors.accentInk, fontSize: 24, lineHeight: 28 },
  })
}