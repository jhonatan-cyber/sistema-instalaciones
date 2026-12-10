import { useEffect, useState } from "react"
import { StyleSheet, Switch, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { AppSelect } from "../../components/app-select"
import { useAppToast } from "../../components/app-toast"
import { useAuth } from "../../auth/auth-provider"
import { getMobileNotificationSettings, updateMobileNotificationSettings } from "../../lib/mobile-api"
import { useThemeStyles } from "../../theme-provider"
import {
  defaultMobileNotificationPreferences,
  normalizeMobileNotificationPreferences,
  type MobileNotificationPreferences,
  type MobileNotificationType,
} from "./settings-model"

const digestOptions = [
  { value: "realtime", label: "Inmediato" },
  { value: "daily", label: "Diario" },
  { value: "weekly", label: "Semanal" },
  { value: "never", label: "Nunca" },
]

const notificationTypes: { key: MobileNotificationType; label: string }[] = [
  { key: "sales", label: "Ventas" },
  { key: "purchases", label: "Compras" },
  { key: "inventory", label: "Inventario" },
  { key: "clients", label: "Clientes" },
  { key: "reports", label: "Reportes" },
  { key: "system", label: "Sistema" },
  { key: "security", label: "Seguridad" },
]

export function MobileNotificationSettingsSection() {
  const styles = useThemeStyles(createStyles)
  const { token } = useAuth()
  const { showToast } = useAppToast()
  const [settings, setSettings] = useState<MobileNotificationPreferences>(defaultMobileNotificationPreferences)
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!token) return
    let active = true
    void getMobileNotificationSettings(token)
      .then((response) => {
        if (!active) return
        setSettings(normalizeMobileNotificationPreferences(response.data.notifications))
        setLoadFailed(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoadFailed(true)
        showToast(error instanceof Error ? error.message : "No se pudieron cargar las preferencias de notificación.", "error")
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [showToast, token])

  function updateType(type: MobileNotificationType, enabled: boolean) {
    setSettings((current) => ({ ...current, types: { ...current.types, [type]: enabled } }))
  }

  async function saveSettings() {
    if (!token) return
    setIsSaving(true)
    try {
      await updateMobileNotificationSettings(token, settings)
      showToast("Preferencias de notificación guardadas.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron guardar las preferencias.", "error")
    } finally {
      setIsSaving(false)
    }
  }

  function retryLoad() {
    if (!token) return
    setIsLoading(true)
    setLoadFailed(false)
    void getMobileNotificationSettings(token)
      .then((response) => setSettings(normalizeMobileNotificationPreferences(response.data.notifications)))
      .catch((error: unknown) => {
        setLoadFailed(true)
        showToast(error instanceof Error ? error.message : "No se pudieron cargar las preferencias de notificación.", "error")
      })
      .finally(() => setIsLoading(false))
  }

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>Notificaciones</Text>
      <Text style={styles.description}>
        Configura el correo y las categorías de avisos compartidas con SENTRIX. Las notificaciones push y de escritorio requieren una suscripción de navegador y se activan desde la web.
      </Text>
      <PreferenceSwitch
        label="Recibir notificaciones por correo"
        onValueChange={(emailEnabled) => setSettings((current) => ({ ...current, emailEnabled }))}
        styles={styles}
        value={settings.emailEnabled}
      />
      <AppSelect
        label="Frecuencia del correo"
        onSelect={(value) => setSettings((current) => ({ ...current, emailDigest: value as MobileNotificationPreferences["emailDigest"] }))}
        options={digestOptions}
        selectedValue={settings.emailDigest}
      />
      <Text style={styles.subsectionTitle}>Categorías</Text>
      {notificationTypes.map(({ key, label }) => (
        <PreferenceSwitch
          key={key}
          label={label}
          onValueChange={(enabled) => updateType(key, enabled)}
          styles={styles}
          value={settings.types[key]}
        />
      ))}
      {loadFailed ? (
        <AppButton disabled={isLoading} onPress={retryLoad} variant="secondary">
          <Text style={styles.secondaryButtonLabel}>{isLoading ? "Cargando…" : "Reintentar preferencias"}</Text>
        </AppButton>
      ) : null}
      <AppButton disabled={isLoading || isSaving || loadFailed} onPress={() => void saveSettings()}>
        <Text style={styles.primaryButtonLabel}>{isSaving ? "Guardando…" : "Guardar notificaciones"}</Text>
      </AppButton>
      <Text style={styles.hint}>
        Suscripción push web: {settings.pushEnabled ? "activada" : "desactivada"}. Los horarios silenciosos y el permiso del navegador se administran en SENTRIX web.
      </Text>
    </View>
  )
}

function PreferenceSwitch({
  label,
  onValueChange,
  styles,
  value,
}: {
  label: string
  onValueChange: (value: boolean) => void
  styles: ReturnType<typeof createStyles>
  value: boolean
}) {
  return (
    <View style={styles.switchRow}>
      <Text style={styles.switchLabel}>{label}</Text>
      <Switch accessibilityLabel={label} onValueChange={onValueChange} value={value} />
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    sectionCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 12, marginTop: 16, padding: 16 },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    subsectionTitle: { color: colors.text, fontSize: 12, fontWeight: "700", marginTop: 4 },
    description: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    hint: { color: colors.muted, fontSize: 10, lineHeight: 15 },
    switchRow: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row", gap: 10, justifyContent: "space-between", minHeight: 46, paddingVertical: 5 },
    switchLabel: { color: colors.text, flex: 1, fontSize: 12 },
    primaryButtonLabel: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}