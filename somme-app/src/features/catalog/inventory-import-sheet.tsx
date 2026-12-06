import { useState } from "react"
import { File as ExpoFile } from "expo-file-system"
import * as Crypto from "expo-crypto"
import { Platform, StyleSheet, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet"
import { useAppToast } from "../../components/app-toast"
import { useThemeStyles } from "../../theme-provider"
import { importInventory, type InventoryImportPreview } from "../../lib/mobile-api"
import { parseInventoryCsv, type InventoryImportInputRow } from "./inventory-import"

type SelectedInventoryImport = {
  importId: string
  rows: InventoryImportInputRow[]
  preview: InventoryImportPreview
  filename: string
}

async function pickCsvFile(): Promise<{ name: string; text: string } | null> {
  if (Platform.OS === "web") {
    return new Promise((resolve) => {
      const input = document.createElement("input")
      input.type = "file"
      input.accept = ".csv,text/csv"
      input.addEventListener("change", () => {
        const file = input.files?.[0]
        input.remove()
        if (!file) {
          resolve(null)
          return
        }
        void file.text().then((text) => resolve({ name: file.name, text }))
      }, { once: true })
      input.click()
    })
  }

  const result = await ExpoFile.pickFileAsync({ mimeTypes: ["text/csv", "text/plain", "application/vnd.ms-excel"] })
  if (result.canceled) return null
  return { name: result.result.name, text: await result.result.text() }
}

export function InventoryImportSheet({
  onClose,
  onImported,
  token,
  visible,
}: {
  onClose: () => void
  onImported: () => void
  token: string | null
  visible: boolean
}) {
  const styles = useThemeStyles(createStyles)
  const { showToast } = useAppToast()
  const [selectedImport, setSelectedImport] = useState<SelectedInventoryImport | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function selectFile() {
    setError(null)
    setSelectedImport(null)
    setIsWorking(true)
    try {
      const file = await pickCsvFile()
      if (!file) return
      if (!token) throw new Error("Inicia sesión nuevamente para importar el inventario.")
      const rows = parseInventoryCsv(file.text)
      const importId = Crypto.randomUUID()
      const preview = await importInventory(token, { importId, rows, dryRun: true })
      setSelectedImport({ importId, rows, preview, filename: file.name })
    } catch (selectionError) {
      const message = selectionError instanceof Error ? selectionError.message : "No se pudo validar el archivo CSV."
      setError(message)
      showToast(message, "error")
    } finally {
      setIsWorking(false)
    }
  }

  async function applyImport() {
    if (!selectedImport || !token) return
    setIsWorking(true)
    setError(null)
    try {
      const result = await importInventory(token, {
        importId: selectedImport.importId,
        rows: selectedImport.rows,
        dryRun: false,
      })
      if (result.errors?.length) {
        setSelectedImport({ ...selectedImport, preview: result })
        setError("Corrige los errores indicados antes de aplicar la importación.")
        return
      }
      showToast(result.duplicate ? "Esta importación ya se había aplicado." : `Inventario actualizado: ${result.applied ?? selectedImport.preview.rows?.length ?? selectedImport.rows.length} productos.`, "success")
      onImported()
      onClose()
    } catch (importError) {
      const message = importError instanceof Error ? importError.message : "No se pudo aplicar la importación."
      setError(message)
      showToast(message, "error")
    } finally {
      setIsWorking(false)
    }
  }

  const previewRows = selectedImport?.preview.rows ?? []
  const previewErrors = selectedImport?.preview.errors ?? []

  return (
    <AppFormSheet
      closeDisabled={isWorking}
      footer={(
        <AppFormActions
          cancelDisabled={isWorking}
          onCancel={onClose}
          onSubmit={selectedImport ? applyImport : selectFile}
          submitDisabled={isWorking || Boolean(selectedImport && !selectedImport.preview.canApply)}
          submitLabel={selectedImport ? "Aplicar inventario" : "Seleccionar CSV"}
          submitting={isWorking}
          submittingLabel={selectedImport ? "Aplicando…" : "Validando…"}
        />
      )}
      onClose={onClose}
      subtitle="Carga un CSV, revisa la vista previa y confirma antes de actualizar existencias."
      title="Importar inventario"
      visible={visible}
    >
      <View style={styles.content}>
        <Text style={styles.help}>Columnas requeridas: código de producto, sucursal y stock. Los precios de compra y venta son opcionales. Se aceptan encabezados en español o inglés.</Text>
        {selectedImport ? (
          <>
            <Text style={styles.filename}>{selectedImport.filename} · {selectedImport.rows.length} filas</Text>
            <Text style={styles.summary}>{previewErrors.length ? `${previewErrors.length} errores` : `${previewRows.length} filas listas`}</Text>
            {previewRows.slice(0, 8).map((row) => (
              <Text key={row.rowNumber} style={styles.previewRow}>
                {row.productName} · {row.branchName} · {row.currentStock} → {row.targetStock}
              </Text>
            ))}
            {previewErrors.slice(0, 8).map((row) => (
              <Text key={`${row.rowNumber}-${row.message}`} style={styles.error}>Fila {row.rowNumber}: {row.message}</Text>
            ))}
            {selectedImport.rows.length > 8 ? <Text style={styles.help}>La vista previa muestra las primeras 8 filas; se procesarán todas.</Text> : null}
          </>
        ) : null}
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
        {selectedImport ? (
          <AppButton onPress={() => void selectFile()} style={styles.selectAnother} variant="secondary">
            <Text style={styles.secondaryLabel}>Elegir otro archivo</Text>
          </AppButton>
        ) : null}
      </View>
    </AppFormSheet>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    content: { gap: 12 },
    help: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    filename: { color: colors.text, fontSize: 13, fontWeight: "600" },
    summary: { color: colors.accent, fontSize: 12, fontWeight: "700" },
    previewRow: { color: colors.text, fontSize: 12, lineHeight: 18 },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    selectAnother: { marginTop: 4 },
    secondaryLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
  })
}