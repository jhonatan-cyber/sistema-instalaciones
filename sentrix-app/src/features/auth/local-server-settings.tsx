import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { SymbolView } from "expo-symbols"
import { AppButton } from "../../components/app-button"
import { AppTextInput } from "../../components/app-text-input"
import { getApiBaseUrl } from "../../lib/api-client"
import { saveLocalApiServer } from "../../lib/api-server"
import { useTheme, useThemeStyles } from "../../theme-provider"

export function LocalServerSettings() {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const [isExpanded, setIsExpanded] = useState(false)
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl() ?? "")
  const [isSaving, setIsSaving] = useState(false)
  const [status, setStatus] = useState<{ message: string; isError: boolean } | null>(null)

  async function saveServer() {
    setIsSaving(true)
    setStatus(null)
    try {
      const savedUrl = await saveLocalApiServer(serverUrl)
      setServerUrl(savedUrl)
      setStatus({ message: "Servidor local configurado.", isError: false })
    } catch (error) {
      setStatus({
        message: error instanceof Error ? error.message : "No se pudo guardar el servidor local.",
        isError: true,
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        onPress={() => {
          if (!isExpanded) setServerUrl(getApiBaseUrl() ?? "")
          setIsExpanded((expanded) => !expanded)
          setStatus(null)
        }}
        style={styles.header}
      >
        <View style={styles.copy}>
          <Text style={styles.title}>Servidor local</Text>
          <Text numberOfLines={1} style={styles.description}>{serverUrl || "Configura la IP del ERP en esta red"}</Text>
        </View>
        <SymbolView
          name={isExpanded
            ? { ios: "chevron.up", android: "keyboard_arrow_up", web: "keyboard_arrow_up" }
            : { ios: "chevron.down", android: "keyboard_arrow_down", web: "keyboard_arrow_down" }}
          size={18}
          tintColor={colors.accent}
        />
      </Pressable>
      {isExpanded ? (
        <View style={styles.form}>
          <Text style={styles.description}>Escribe la IP privada del equipo donde corre Somme, por ejemplo:</Text>
          <AppTextInput
            accessibilityLabel="Dirección local del servidor Somme"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isSaving}
            keyboardType="url"
            onChangeText={setServerUrl}
            placeholder="http://192.168.1.20:5000"
            value={serverUrl}
          />
          <Text style={styles.warning}>No agregues /api. La conexión HTTP no está cifrada; usa solo redes Wi-Fi confiables.</Text>
          {status ? (
            <Text accessibilityRole={status.isError ? "alert" : undefined} style={status.isError ? styles.error : styles.success}>
              {status.message}
            </Text>
          ) : null}
          <AppButton disabled={isSaving || !serverUrl.trim()} onPress={() => void saveServer()}>
            <Text style={styles.buttonLabel}>{isSaving ? "Guardando…" : "Guardar servidor"}</Text>
          </AppButton>
        </View>
      ) : null}
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    container: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, marginTop: 24, padding: 14 },
    header: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 44 },
    copy: { flex: 1, gap: 4 },
    title: { color: colors.text, fontSize: 13, fontWeight: "700" },
    description: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    form: { gap: 12, paddingTop: 12 },
    warning: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    success: { color: colors.accentInk, fontSize: 12, lineHeight: 18 },
    buttonLabel: { color: colors.background, fontSize: 12, fontWeight: "700" },
  })
}