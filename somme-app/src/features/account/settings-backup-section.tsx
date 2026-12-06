import { useState } from "react"
import { Alert, Platform, StyleSheet, Switch, Text, TextInput, View } from "react-native"
import { File } from "expo-file-system"
import { AppButton } from "../../components/app-button"
import { useAppToast } from "../../components/app-toast"
import { useAuth } from "../../auth/auth-provider"
import { downloadMobileDatabaseBackup } from "../../lib/mobile-file-download"
import { restoreMobileDatabaseBackup } from "../../lib/mobile-api"
import { useTheme, useThemeStyles } from "../../theme-provider"

const RESTORE_CONFIRMATION = "RESTORE_DATABASE"
type SelectedBackupFile = Blob & { name: string; size: number }

function isSupportedBackup(fileName: string) {
  return /\.(dump|backup|tar)$/i.test(fileName)
}

export function MobileDatabaseBackupSettings() {
  const styles = useThemeStyles(createStyles)
  const { colors } = useTheme()
  const { token } = useAuth()
  const { showToast } = useAppToast()
  const [backupFile, setBackupFile] = useState<SelectedBackupFile | null>(null)
  const [confirmationText, setConfirmationText] = useState("")
  const [acknowledgeRestore, setAcknowledgeRestore] = useState(false)
  const [isCreatingBackup, setIsCreatingBackup] = useState(false)
  const [isRestoringBackup, setIsRestoringBackup] = useState(false)

  async function createBackup() {
    if (!token) return
    setIsCreatingBackup(true)
    try {
      await downloadMobileDatabaseBackup(token)
      showToast("Backup de base de datos listo para guardar o compartir.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo generar el backup.", "error")
    } finally {
      setIsCreatingBackup(false)
    }
  }

  async function pickBackup() {
    try {
      if (Platform.OS === "web") {
        const input = document.createElement("input")
        input.type = "file"
        input.accept = ".dump,.backup,.tar,application/octet-stream"
        input.onchange = () => {
          const file = input.files?.[0]
          if (file) acceptBackup(file)
        }
        input.click()
        return
      }

      const result = await File.pickFileAsync({ mimeTypes: "*/*" })
      if (!result.canceled) acceptBackup(result.result)
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo abrir el selector de archivos.", "error")
    }
  }

  function acceptBackup(file: SelectedBackupFile) {
    if (!isSupportedBackup(file.name)) {
      showToast("Selecciona un archivo .dump, .backup o .tar.", "error")
      return
    }
    setBackupFile(file)
    setConfirmationText("")
    setAcknowledgeRestore(false)
  }

  function requestRestore() {
    if (!token || !backupFile) {
      showToast("Selecciona un archivo de backup primero.", "error")
      return
    }
    if (!acknowledgeRestore) {
      showToast("Confirma que entiendes que la restauración reemplaza los datos actuales.", "error")
      return
    }
    if (confirmationText.trim().toUpperCase() !== RESTORE_CONFIRMATION) {
      showToast(`Escribe ${RESTORE_CONFIRMATION} para continuar.`, "error")
      return
    }

    Alert.alert(
      "Confirmar restauración",
      `Esta acción reemplazará la base de datos actual con “${backupFile.name}” y no se puede deshacer automáticamente.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Restaurar base de datos", style: "destructive", onPress: () => void restoreBackup() },
      ],
    )
  }

  async function restoreBackup() {
    if (!token || !backupFile) return
    setIsRestoringBackup(true)
    try {
      const result = await restoreMobileDatabaseBackup(token, backupFile, backupFile.name, confirmationText)
      showToast(result.message ?? "Base de datos restaurada.", "success")
      setBackupFile(null)
      setConfirmationText("")
      setAcknowledgeRestore(false)
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo restaurar el backup.", "error")
    } finally {
      setIsRestoringBackup(false)
    }
  }

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>Backup y restauración</Text>
      <Text style={styles.warningTitle}>Operación sensible</Text>
      <Text style={styles.description}>
        Crear un backup no modifica la base. Restaurar reemplaza los datos actuales; verifica el archivo y conserva otra copia antes de continuar.
      </Text>
      <AppButton disabled={isCreatingBackup} onPress={() => void createBackup()}>
        <Text style={styles.primaryButtonLabel}>{isCreatingBackup ? "Generando backup…" : "Generar y compartir backup"}</Text>
      </AppButton>
      <View style={styles.restoreSection}>
        <Text style={styles.subsectionTitle}>Restaurar backup</Text>
        <AppButton disabled={isRestoringBackup} onPress={() => void pickBackup()} variant="secondary">
          <Text style={styles.secondaryButtonLabel}>{backupFile ? "Cambiar archivo de backup" : "Seleccionar archivo de backup"}</Text>
        </AppButton>
        {backupFile ? (
          <Text style={styles.fileLabel}>{backupFile.name} · {(backupFile.size / (1024 * 1024)).toFixed(2)} MB</Text>
        ) : null}
        <Text style={styles.label}>Escribe {RESTORE_CONFIRMATION} para confirmar</Text>
        <TextInput
          autoCapitalize="characters"
          autoCorrect={false}
          editable={!isRestoringBackup}
          onChangeText={setConfirmationText}
          placeholder={RESTORE_CONFIRMATION}
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={confirmationText}
        />
        <View style={styles.acknowledgementRow}>
          <Switch accessibilityLabel="Confirmo que entiendo el riesgo de restaurar" onValueChange={setAcknowledgeRestore} value={acknowledgeRestore} />
          <Text style={styles.acknowledgementText}>Entiendo que la restauración sobrescribe los datos actuales y no se puede deshacer automáticamente.</Text>
        </View>
        <AppButton
          disabled={isRestoringBackup || !backupFile}
          onPress={requestRestore}
          variant="secondary"
        >
          <Text style={styles.dangerButtonLabel}>{isRestoringBackup ? "Restaurando…" : "Restaurar base de datos"}</Text>
        </AppButton>
      </View>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    sectionCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 12, marginTop: 16, padding: 16 },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    warningTitle: { color: colors.warning, fontSize: 12, fontWeight: "700" },
    description: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    primaryButtonLabel: { color: colors.accentText, fontSize: 12, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    dangerButtonLabel: { color: colors.danger, fontSize: 12, fontWeight: "700" },
    restoreSection: { borderTopColor: colors.border, borderTopWidth: 1, gap: 12, marginTop: 6, paddingTop: 14 },
    subsectionTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
    fileLabel: { color: colors.muted, fontSize: 10 },
    label: { color: colors.text, fontSize: 11, fontWeight: "600" },
    input: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, color: colors.text, fontSize: 13, minHeight: 46, paddingHorizontal: 13 },
    acknowledgementRow: { alignItems: "center", flexDirection: "row", gap: 9 },
    acknowledgementText: { color: colors.muted, flex: 1, fontSize: 10, lineHeight: 15 },
  })
}