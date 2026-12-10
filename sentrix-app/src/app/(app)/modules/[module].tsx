import { useCallback, useEffect, useRef, useState } from "react"
import { Alert } from "react-native"
import { useLocalSearchParams } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import { ScreenHeader } from "../../../components/screen-header"
import { ScreenMessage } from "../../../components/screen-message"
import { useAuth } from "../../../auth/auth-provider"
import { MobileModuleEditorSheet } from "../../../features/modules/module-editor-sheet"
import { MobileInstallationsView } from "../../../features/modules/installations-view"
import { MobileModuleDataView } from "../../../features/modules/modules-view"
import { getMobileModule, normalizeModuleRecords, type MobileModuleRecord } from "../../../features/modules/module-view-model"
import { getModuleActionAvailability, type MobileModuleAction } from "../../../features/modules/module-mutations"
import {
  deleteMobileModuleRecord,
  deleteMobileReportSchedule,
  getMobileModuleData,
  getMobileVehicleReports,
  toggleMobileModuleRecord,
  updateMobileInstallationStatus,
  updateMobileReportSchedule,
} from "../../../lib/mobile-modules-api"
import { downloadMobileFile } from "../../../lib/mobile-file-download"
import { useAppToast } from "../../../components/app-toast"

export default function ModuleDetailScreen() {
  const { module: moduleParam } = useLocalSearchParams<{ module: string }>()
  const moduleId = Array.isArray(moduleParam) ? moduleParam[0] : moduleParam
  const definition = getMobileModule(moduleId)
  const { token } = useAuth()
  const { showToast } = useAppToast()
  const [records, setRecords] = useState<MobileModuleRecord[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const [loadedModuleId, setLoadedModuleId] = useState<string | undefined>()
  const [editorAction, setEditorAction] = useState<MobileModuleAction | null>(null)
  const [selectedRecord, setSelectedRecord] = useState<MobileModuleRecord | null>(null)

  const fetchRecords = useCallback(async () => {
    if (!token || !definition) {
      throw new Error("Inicia sesión nuevamente para consultar este módulo.")
    }

    const payload = await getMobileModuleData(token, definition.id)
    return normalizeModuleRecords(payload, definition.id)
  }, [definition, token])

  useEffect(() => {
    const requestId = ++requestIdRef.current
    void fetchRecords()
      .then((nextRecords) => {
        if (requestId !== requestIdRef.current) return
        setRecords(nextRecords)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (requestId !== requestIdRef.current) return
        setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la información.")
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return
        setLoadedModuleId(moduleId)
        setIsRefreshing(false)
      })

    return () => {
      if (requestId === requestIdRef.current) requestIdRef.current += 1
    }
  }, [fetchRecords, moduleId])

  const reload = useCallback(() => {
    const requestId = ++requestIdRef.current
    setIsRefreshing(true)
    void fetchRecords()
      .then((nextRecords) => {
        if (requestId !== requestIdRef.current) return
        setRecords(nextRecords)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (requestId !== requestIdRef.current) return
        setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la información.")
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return
        setLoadedModuleId(moduleId)
        setIsRefreshing(false)
      })
  }, [fetchRecords, moduleId])

  const actionAvailability = definition ? getModuleActionAvailability(definition.id) : null

  function openCreate() {
    if (!actionAvailability?.createAction) return
    setSelectedRecord(null)
    setEditorAction(actionAvailability.createAction)
  }

  function openRecordAction(record: MobileModuleRecord) {
    if (!actionAvailability?.recordAction) return
    setSelectedRecord(record)
    setEditorAction(actionAvailability.recordAction)
  }

  function openReschedule(record: MobileModuleRecord) {
    if (!actionAvailability?.createAction) return
    setSelectedRecord(record)
    setEditorAction("create")
  }

  async function changeInstallationStatus(record: MobileModuleRecord, update: Parameters<typeof updateMobileInstallationStatus>[3]) {
    if (!token || !record.recordId) throw new Error("Inicia sesión nuevamente para actualizar esta instalación.")
    try {
      await updateMobileInstallationStatus(
        token,
        record.recordId,
        typeof record.source?.saleId === "string" ? record.source.saleId : undefined,
        update,
      )
      showToast(update.status === "en-progreso"
        ? "Instalación iniciada."
        : update.status === "completada"
          ? "Instalación finalizada."
          : "Instalación cancelada.", "success")
      reload()
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudo actualizar la instalación.", "error")
      throw actionError
    }
  }

  function openOperationAction(action: MobileModuleAction) {
    if (action === "export") {
      void exportPayrollReport()
      return
    }
    setSelectedRecord(null)
    setEditorAction(action)
  }

  async function exportPayrollReport() {
    if (!token) return
    const now = new Date()
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
    const endDate = now.toISOString().slice(0, 10)
    try {
      await downloadMobileFile(token, `/api/payrolls/export?format=excel&startDate=${startDate}&endDate=${endDate}`, `planillas_${startDate}_${endDate}.csv`)
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudo exportar las planillas.", "error")
    }
  }

  async function downloadRecord(record: MobileModuleRecord) {
    if (!token || typeof record.source?.downloadUrl !== "string") return
    try {
      await downloadMobileFile(token, record.source.downloadUrl, String(record.source.filename ?? `${record.title}.xlsx`))
      showToast("Archivo descargado.", "success")
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudo descargar el archivo.", "error")
    }
  }

  async function showVehicleReports(record: MobileModuleRecord) {
    if (!token || !record.recordId) return
    try {
      const reports = await getMobileVehicleReports(token, record.recordId)
      const summary = normalizeModuleRecords(reports, "vehicles")
        .slice(0, 5)
        .map((item) => `${item.title}${item.subtitle ? ` · ${item.subtitle}` : ""}${item.details.length ? `\n${item.details.slice(0, 2).join(" · ")}` : ""}`)
        .join("\n\n")
      Alert.alert("Reportes del vehículo", summary || "No hay reportes disponibles para este vehículo.")
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudieron cargar los reportes del vehículo.", "error")
    }
  }

  async function toggleReportSchedule(record: MobileModuleRecord) {
    if (!token || !record.recordId) return
    try {
      if (definition?.id === "reports") {
        await updateMobileReportSchedule(token, record.recordId, record.source?.enabled === false)
        showToast("Estado de la programación actualizado.", "success")
      } else if (definition?.id === "vehicles") {
        await toggleMobileModuleRecord(token, "vehicles", record)
        showToast("Estado del vehículo actualizado.", "success")
      } else {
        return
      }
      reload()
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudo actualizar la programación.", "error")
    }
  }

  async function removeReportSchedule(record: MobileModuleRecord) {
    if (!token || !definition) return
    try {
      if (definition.id === "reports" && record.recordId) {
        await deleteMobileReportSchedule(token, record.recordId)
        showToast("Programación eliminada.", "success")
      } else {
        await deleteMobileModuleRecord(token, definition.id, record)
        showToast(definition.id === "ads" ? "Publicidad eliminada." : definition.id === "installations" ? "Instalación eliminada." : "Registro eliminado.", "success")
      }
      reload()
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "No se pudo eliminar la programación.", "error")
    }
  }

  function confirmRemoveReportSchedule(record: MobileModuleRecord) {
    const isSchedule = definition?.id === "reports"
    const isInstallation = definition?.id === "installations"
    Alert.alert(
      isSchedule ? "Eliminar programación" : isInstallation ? "Eliminar instalación" : "Eliminar registro",
      `¿Quieres eliminar ${isInstallation ? "la instalación de " : "“"}${record.title}${isInstallation ? "" : "”"}?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: () => void removeReportSchedule(record) },
      ],
    )
  }

  function runRecordSecondaryAction(record: MobileModuleRecord) {
    if (definition?.id === "payrolls") {
      setSelectedRecord(record)
      setEditorAction(actionAvailability?.recordSecondaryAction ?? null)
    } else if (definition?.id === "vehicles") {
      void showVehicleReports(record)
    }
  }

  function closeEditor() {
    setEditorAction(null)
    setSelectedRecord(null)
  }

  if (!definition) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
        <ScreenHeader title="Módulo no disponible" />
        <ScreenMessage title="No se encontró el módulo" message="Vuelve al menú lateral y selecciona una opción disponible." />
      </SafeAreaView>
    )
  }

  return (
    <>
      {definition.id === "installations" ? (
        <MobileInstallationsView
          definition={definition}
          error={loadedModuleId === definition.id ? error : null}
          isLoading={loadedModuleId !== definition.id}
          isRefreshing={isRefreshing}
          onCreate={actionAvailability?.createAction ? openCreate : undefined}
          onDelete={actionAvailability?.recordDeleteActionLabel ? confirmRemoveReportSchedule : undefined}
          onReload={reload}
          onReschedule={actionAvailability?.createAction ? openReschedule : undefined}
          onStatusUpdate={(record, update) => changeInstallationStatus(record, update)}
          records={loadedModuleId === definition.id ? records : []}
          token={token}
        />
      ) : (
        <MobileModuleDataView
          definition={definition}
          error={loadedModuleId === definition.id ? error : null}
          isLoading={loadedModuleId !== definition.id}
          isRefreshing={isRefreshing}
          onReload={reload}
          records={loadedModuleId === definition.id ? records : []}
          createLabel={actionAvailability?.createLabel}
          recordActionLabel={actionAvailability?.recordActionLabel}
          operationActions={actionAvailability?.operationActions}
          recordSecondaryActionLabel={actionAvailability?.recordSecondaryActionLabel}
          recordDeleteActionLabel={actionAvailability?.recordDeleteActionLabel}
          recordToggleActionLabel={actionAvailability?.recordToggleAction ? (record) => definition.id === "reports"
            ? record.source?.enabled === false ? "Activar" : "Pausar"
            : record.source?.activo === false || record.source?.active === false ? "Activar" : "Desactivar" : undefined}
          recordDownloadActionLabel={definition.id === "reports" ? "Descargar Excel" : undefined}
          readOnlyMessage={actionAvailability?.readOnlyMessage}
          onCreate={actionAvailability?.createAction ? openCreate : undefined}
          onRecordAction={actionAvailability?.recordAction ? openRecordAction : undefined}
          onOperationAction={actionAvailability?.operationActions ? openOperationAction : undefined}
          onRecordSecondaryAction={actionAvailability?.recordSecondaryActionLabel ? runRecordSecondaryAction : undefined}
          onRecordToggle={actionAvailability?.recordToggleAction ? (record) => void toggleReportSchedule(record) : undefined}
          onRecordDelete={actionAvailability?.recordDeleteActionLabel ? confirmRemoveReportSchedule : undefined}
          onRecordDownload={definition.id === "reports" ? (record) => void downloadRecord(record) : undefined}
        />
      )}
      {editorAction ? (
        <MobileModuleEditorSheet
          key={`${definition.id}-${editorAction}-${selectedRecord?.id ?? "new"}`}
          action={editorAction}
          moduleId={definition.id}
          onClose={closeEditor}
          onSaved={() => reload()}
          recordId={selectedRecord?.recordId}
          source={definition.id === "installations" && editorAction === "create" && selectedRecord
            ? getInstallationEditorSource(selectedRecord.source)
            : selectedRecord?.source}
          token={token}
          visible
        />
      ) : null}
    </>
  )
}

function getInstallationEditorSource(source: MobileModuleRecord["source"]): MobileModuleRecord["source"] {
  if (!source) return source
  const installers = Array.isArray(source.installers)
    ? source.installers.flatMap((item) => {
        const row = asRecord(item)
        const installer = asRecord(row?.installer) ?? row
        return typeof installer?.id === "string" ? [installer.id] : []
      })
    : []
  const kits = Array.isArray(source.kits)
    ? source.kits.map((item) => {
        const row = asRecord(item)
        const kit = asRecord(row?.kit)
        return {
          kitId: String(row?.kitId ?? kit?.id ?? ""),
          quantity: row?.quantity ?? 1,
        }
      }).filter((kit) => kit.kitId)
    : []
  return { ...source, installerIds: installers, kits }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
}