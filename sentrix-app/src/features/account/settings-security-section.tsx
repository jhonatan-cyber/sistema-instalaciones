import { useCallback, useEffect, useState } from "react"
import { Alert, StyleSheet, Switch, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { AppSelect } from "../../components/app-select"
import { useAppToast } from "../../components/app-toast"
import { downloadMobileFile } from "../../lib/mobile-file-download"
import {
  getMobileActiveSessions,
  getMobilePrivacySettings,
  revokeMobileSession,
  revokeOtherMobileSessions,
  updateMobilePrivacySettings,
} from "../../lib/mobile-api"
import { useAuth } from "../../auth/auth-provider"
import { useTheme, useThemeStyles } from "../../theme-provider"
import {
  defaultMobilePrivacySettings,
  normalizeMobilePrivacySettings,
  type MobileActiveSession,
  type MobilePrivacySettings,
} from "./settings-model"

const visibilityOptions = [
  { value: "public", label: "Público" },
  { value: "team", label: "Equipo" },
  { value: "private", label: "Privado" },
]

const sessionTimeoutOptions = [15, 30, 60, 120, 240, 480].map((value) => ({
  value: String(value),
  label: value < 60 ? `${value} minutos` : `${value / 60} horas`,
}))

const passwordIntervalOptions = [30, 60, 90, 180, 365].map((value) => ({
  value: String(value),
  label: `${value} días`,
}))

const retentionOptions = [30, 90, 180, 365, 730, 2555].map((value) => ({
  value: String(value),
  label: value === 2555 ? "7 años" : `${value} días`,
}))

export function MobileSecuritySettings() {
  const styles = useThemeStyles(createStyles)
  const { token } = useAuth()
  const { showToast } = useAppToast()
  const [settings, setSettings] = useState<MobilePrivacySettings>(defaultMobilePrivacySettings)
  const [sessions, setSessions] = useState<MobileActiveSession[]>([])
  const [isLoadingSettings, setIsLoadingSettings] = useState(true)
  const [settingsLoadFailed, setSettingsLoadFailed] = useState(false)
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)
  const [sessionsLoadFailed, setSessionsLoadFailed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isRevokingOthers, setIsRevokingOthers] = useState(false)
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null)

  const loadPrivacySettings = useCallback(async () => {
    if (!token) return
    try {
      const response = await getMobilePrivacySettings(token)
      setSettings(normalizeMobilePrivacySettings(response.data))
      setSettingsLoadFailed(false)
    } catch (error) {
      setSettingsLoadFailed(true)
      showToast(error instanceof Error ? error.message : "No se pudieron cargar las preferencias de privacidad.", "error")
    } finally {
      setIsLoadingSettings(false)
    }
  }, [showToast, token])

  useEffect(() => {
    if (!token) return
    let active = true
    void getMobilePrivacySettings(token)
      .then((response) => {
        if (!active) return
        setSettings(normalizeMobilePrivacySettings(response.data))
        setSettingsLoadFailed(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        setSettingsLoadFailed(true)
        showToast(error instanceof Error ? error.message : "No se pudieron cargar las preferencias de privacidad.", "error")
      })
      .finally(() => {
        if (active) setIsLoadingSettings(false)
      })
    return () => { active = false }
  }, [showToast, token])

  const loadSessions = useCallback(async () => {
    if (!token) return
    try {
      const response = await getMobileActiveSessions(token)
      setSessions(response.data)
      setSessionsLoadFailed(false)
    } catch (error) {
      setSessionsLoadFailed(true)
      showToast(error instanceof Error ? error.message : "No se pudieron cargar las sesiones activas.", "error")
    } finally {
      setIsLoadingSessions(false)
    }
  }, [showToast, token])

  useEffect(() => {
    if (!token || !settings.sessionManagement) return
    let active = true
    void getMobileActiveSessions(token)
      .then((response) => {
        if (!active) return
        setSessions(response.data)
        setSessionsLoadFailed(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        setSessionsLoadFailed(true)
        showToast(error instanceof Error ? error.message : "No se pudieron cargar las sesiones activas.", "error")
      })
      .finally(() => {
        if (active) setIsLoadingSessions(false)
      })
    return () => { active = false }
  }, [settings.sessionManagement, showToast, token])

  function updateSetting<Key extends keyof MobilePrivacySettings>(key: Key, value: MobilePrivacySettings[Key]) {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  async function saveSettings() {
    if (!token) return
    setIsSaving(true)
    try {
      const response = await updateMobilePrivacySettings(token, settings)
      setSettings(normalizeMobilePrivacySettings(response.data))
      showToast("Preferencias de privacidad guardadas.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron guardar las preferencias.", "error")
    } finally {
      setIsSaving(false)
    }
  }

  async function exportUserData() {
    if (!token) return
    setIsExporting(true)
    try {
      const date = new Date().toISOString().slice(0, 10)
      await downloadMobileFile(token, "/api/users/export-data", `somme-datos-${date}.json`)
      showToast("Exportación de datos lista para guardar o compartir.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron exportar tus datos.", "error")
    } finally {
      setIsExporting(false)
    }
  }

  function confirmRevokeSession(session: MobileActiveSession) {
    Alert.alert(
      "Cerrar sesión",
      `¿Quieres cerrar la sesión de ${session.device}?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Cerrar sesión", style: "destructive", onPress: () => void revokeSession(session) },
      ],
    )
  }

  async function revokeSession(session: MobileActiveSession) {
    if (!token || session.current) return
    setRevokingSessionId(session.sessionId)
    try {
      await revokeMobileSession(token, session.sessionId)
      setSessions((current) => current.filter((item) => item.sessionId !== session.sessionId))
      showToast("Sesión cerrada.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo cerrar la sesión.", "error")
    } finally {
      setRevokingSessionId(null)
    }
  }

  function confirmRevokeOtherSessions() {
    Alert.alert(
      "Cerrar otras sesiones",
      "Se cerrarán todas las sesiones menos la de este dispositivo.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Cerrar todas", style: "destructive", onPress: () => void revokeOtherSessions() },
      ],
    )
  }

  async function revokeOtherSessions() {
    if (!token) return
    setIsRevokingOthers(true)
    try {
      const response = await revokeOtherMobileSessions(token)
      showToast(response.message ?? "Se cerraron las otras sesiones.", "success")
      await loadSessions()
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron cerrar las otras sesiones.", "error")
    } finally {
      setIsRevokingOthers(false)
    }
  }

  const currentSessionCount = sessions.filter((session) => session.current).length

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>Privacidad y seguridad</Text>
      <Text style={styles.sectionDescription}>
        Estas preferencias se comparten con SENTRIX web. No activan por sí solas 2FA ni notificaciones push del navegador.
      </Text>
      <AppSelect
        label="Visibilidad del perfil"
        onSelect={(value) => updateSetting("profileVisibility", value as MobilePrivacySettings["profileVisibility"])}
        options={visibilityOptions}
        selectedValue={settings.profileVisibility}
      />
      <AppSelect
        label="Tiempo de sesión"
        onSelect={(value) => updateSetting("sessionTimeout", Number(value))}
        options={sessionTimeoutOptions}
        selectedValue={String(settings.sessionTimeout)}
      />
      <AppSelect
        label="Retención de datos"
        onSelect={(value) => updateSetting("dataRetention", Number(value))}
        options={retentionOptions}
        selectedValue={String(settings.dataRetention)}
      />
      <PreferenceSwitch label="Solicitar cambio periódico de contraseña" onValueChange={(value) => updateSetting("requirePasswordChange", value)} styles={styles} value={settings.requirePasswordChange} />
      {settings.requirePasswordChange ? (
        <AppSelect
          label="Intervalo de cambio de contraseña"
          onSelect={(value) => updateSetting("passwordChangeDays", Number(value))}
          options={passwordIntervalOptions}
          selectedValue={String(settings.passwordChangeDays)}
        />
      ) : null}
      <PreferenceSwitch label="Mostrar correo en el perfil" onValueChange={(value) => updateSetting("showEmail", value)} styles={styles} value={settings.showEmail} />
      <PreferenceSwitch label="Mostrar teléfono en el perfil" onValueChange={(value) => updateSetting("showPhone", value)} styles={styles} value={settings.showPhone} />
      <PreferenceSwitch label="Permitir uso compartido de datos" onValueChange={(value) => updateSetting("dataSharing", value)} styles={styles} value={settings.dataSharing} />
      <PreferenceSwitch label="Avisar de nuevos inicios de sesión" onValueChange={(value) => updateSetting("loginNotifications", value)} styles={styles} value={settings.loginNotifications} />
      <PreferenceSwitch label="Alertar sobre actividad sospechosa" onValueChange={(value) => updateSetting("suspiciousActivityAlert", value)} styles={styles} value={settings.suspiciousActivityAlert} />
      <PreferenceSwitch label="Permitir exportación de datos" onValueChange={(value) => updateSetting("dataExport", value)} styles={styles} value={settings.dataExport} />
      {settingsLoadFailed ? (
        <AppButton disabled={isLoadingSettings} onPress={() => { setIsLoadingSettings(true); void loadPrivacySettings() }} variant="secondary">
          <Text style={styles.secondaryButtonLabel}>{isLoadingSettings ? "Cargando…" : "Reintentar preferencias"}</Text>
        </AppButton>
      ) : null}
      <AppButton disabled={isLoadingSettings || isSaving || settingsLoadFailed} onPress={() => void saveSettings()}>
        <Text style={styles.primaryButtonLabel}>{isSaving ? "Guardando…" : "Guardar privacidad"}</Text>
      </AppButton>
      {settings.dataExport ? (
        <AppButton disabled={isExporting} onPress={() => void exportUserData()} variant="secondary">
          <Text style={styles.secondaryButtonLabel}>{isExporting ? "Preparando exportación…" : "Exportar mis datos"}</Text>
        </AppButton>
      ) : null}
      {settings.sessionManagement ? (
        <View style={styles.sessionsSection}>
          <Text style={styles.subsectionTitle}>Sesiones activas</Text>
          {isLoadingSessions ? <Text style={styles.hint}>Cargando sesiones…</Text> : null}
          {sessionsLoadFailed && !isLoadingSessions ? (
            <AppButton onPress={() => { setIsLoadingSessions(true); void loadSessions() }} variant="secondary">
              <Text style={styles.secondaryButtonLabel}>Reintentar sesiones</Text>
            </AppButton>
          ) : null}
          {!isLoadingSessions && sessions.length === 0 ? <Text style={styles.hint}>No se encontraron sesiones activas.</Text> : null}
          {sessions.map((session) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionHeading}>
                <Text style={styles.sessionTitle}>{session.device}</Text>
                <Text style={session.current ? styles.currentBadge : styles.sessionMeta}>{session.current ? "Este dispositivo" : "Activa"}</Text>
              </View>
              <Text style={styles.sessionMeta}>{session.browser} · {session.location}</Text>
              <Text style={styles.sessionMeta}>Última actividad: {session.lastActive}</Text>
              {!session.current ? (
                <AppButton
                  disabled={revokingSessionId === session.sessionId || isRevokingOthers}
                  onPress={() => confirmRevokeSession(session)}
                  size="compact"
                  style={styles.sessionButton}
                  variant="secondary"
                >
                  <Text style={styles.secondaryButtonLabel}>{revokingSessionId === session.sessionId ? "Cerrando…" : "Cerrar sesión"}</Text>
                </AppButton>
              ) : null}
            </View>
          ))}
          {currentSessionCount > 0 && sessions.length > currentSessionCount ? (
            <AppButton disabled={isRevokingOthers || isLoadingSessions} onPress={confirmRevokeOtherSessions} variant="secondary">
              <Text style={styles.dangerButtonLabel}>{isRevokingOthers ? "Cerrando sesiones…" : "Cerrar otras sesiones"}</Text>
            </AppButton>
          ) : null}
        </View>
      ) : null}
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
  const { colors } = useTheme()

  return (
    <View style={styles.switchRow}>
      <Text style={styles.switchLabel}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        onValueChange={onValueChange}
        thumbColor={value ? colors.accentText : undefined}
        trackColor={{ false: colors.border, true: colors.accent }}
        value={value}
      />
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    sectionCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 12, marginTop: 16, padding: 16 },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    sectionDescription: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    switchRow: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row", gap: 10, justifyContent: "space-between", minHeight: 48, paddingVertical: 5 },
    switchLabel: { color: colors.text, flex: 1, fontSize: 12, lineHeight: 18 },
    primaryButtonLabel: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    dangerButtonLabel: { color: colors.danger, fontSize: 12, fontWeight: "700" },
    sessionsSection: { borderTopColor: colors.border, borderTopWidth: 1, gap: 10, marginTop: 4, paddingTop: 14 },
    subsectionTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
    hint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    sessionCard: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 11, borderWidth: 1, gap: 6, padding: 12 },
    sessionHeading: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    sessionTitle: { color: colors.text, flex: 1, fontSize: 12, fontWeight: "700" },
    currentBadge: { color: colors.accentInk, fontSize: 10, fontWeight: "700" },
    sessionMeta: { color: colors.muted, fontSize: 10, lineHeight: 15 },
    sessionButton: { alignSelf: "flex-start", marginTop: 2, minHeight: 40 },
  })
}