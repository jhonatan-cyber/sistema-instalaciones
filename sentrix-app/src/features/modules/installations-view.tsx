import { useEffect, useMemo, useState } from "react"
import * as ImagePicker from "expo-image-picker"
import type { ImagePickerAsset } from "expo-image-picker"
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { AppButton } from "../../components/app-button"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet"
import { useAppToast } from "../../components/app-toast"
import { AppTextInput } from "../../components/app-text-input"
import { ScreenHeader } from "../../components/screen-header"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { uploadMobileInstallationPhoto } from "../../lib/mobile-api"
import {
  getMobileInstallationVehicleProducts,
  type MobileInstallationStatusUpdate,
  type MobileInstallationVehicleProduct,
} from "../../lib/mobile-modules-api"
import type { MobileModuleDefinition, MobileModuleRecord } from "./module-view-model"
import {
  canRescheduleInstallation,
  getInstallationCalendarDays,
  getInstallationDateKey,
  getInstallationStatusLabel,
  isInstallationPending,
  normalizeInstallationStatus,
  type InstallationDisplayStatus,
} from "./installations-view-model"

const weekdayLabels = ["L", "M", "X", "J", "V", "S", "D"]
const terminalStatuses = new Set<InstallationDisplayStatus>(["completada", "cancelada"])

type InstallationActionStatus = MobileInstallationStatusUpdate["status"]

export function MobileInstallationsView({
  definition,
  records,
  isLoading,
  isRefreshing,
  error,
  onReload,
  onCreate,
  onReschedule,
  onDelete,
  onStatusUpdate,
  token,
}: {
  definition: MobileModuleDefinition
  records: MobileModuleRecord[]
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  onReload: () => void
  onCreate?: () => void
  onReschedule?: (record: MobileModuleRecord) => void
  onDelete?: (record: MobileModuleRecord) => void
  onStatusUpdate: (record: MobileModuleRecord, update: MobileInstallationStatusUpdate) => Promise<void>
  token: string | null
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [todayDateKey] = useState(() => getInstallationDateKey(new Date()))
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)
  const [selectedRecord, setSelectedRecord] = useState<MobileModuleRecord | null>(null)
  const [completionRecord, setCompletionRecord] = useState<MobileModuleRecord | null>(null)
  const [vehicleProducts, setVehicleProducts] = useState<MobileInstallationVehicleProduct[]>([])
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({})
  const [completionNotes, setCompletionNotes] = useState("")
  const [warrantyPhoto, setWarrantyPhoto] = useState<ImagePickerAsset | null>(null)
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const [isCompleting, setIsCompleting] = useState(false)
  const [isUpdatingRecordId, setIsUpdatingRecordId] = useState<string | null>(null)
  const [completionError, setCompletionError] = useState<string | null>(null)

  const dateCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const record of records) {
      const source = getSource(record)
      const key = getInstallationDateKey(source.scheduledAt ?? source.installationScheduledAt ?? source.date)
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [records])

  const dayRecords = useMemo(() => {
    if (!selectedDateKey) return records
    return records.filter((record) => {
      const source = getSource(record)
      return getInstallationDateKey(source.scheduledAt ?? source.installationScheduledAt ?? source.date) === selectedDateKey
    })
  }, [records, selectedDateKey])

  const stats = useMemo(() => dayRecords.reduce<Record<InstallationDisplayStatus, number>>((summary, record) => {
    const source = getSource(record)
    summary[normalizeInstallationStatus(getString(source.installationStatus ?? source.status))] += 1
    return summary
  }, { pendiente: 0, programada: 0, "en-progreso": 0, completada: 0, cancelada: 0, sin_instalacion: 0 }), [dayRecords])

  function openCompletion(record: MobileModuleRecord) {
    setSelectedRecord(null)
    setVehicleProducts([])
    setProductQuantities({})
    setCompletionNotes("")
    setWarrantyPhoto(null)
    setCompletionError(null)
    setIsLoadingProducts(Boolean(token && record.recordId))
    if (!token || !record.recordId) setCompletionError("Inicia sesión nuevamente para consultar los productos del vehículo.")
    setCompletionRecord(record)
  }

  function closeCompletion() {
    setCompletionRecord(null)
    setIsLoadingProducts(false)
  }

  useEffect(() => {
    let active = true
    const installationId = completionRecord?.recordId
    if (!completionRecord || !token || !installationId) return

    void getMobileInstallationVehicleProducts(token, installationId)
      .then((products) => {
        if (active) setVehicleProducts(products.filter((product) => product.stock > 0))
      })
      .catch((loadError: unknown) => {
        if (active) setCompletionError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los productos del vehículo.")
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false)
      })

    return () => { active = false }
  }, [completionRecord, token])

  function navigateMonth(direction: -1 | 1) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1))
  }

  function selectCalendarDate(date: Date) {
    const key = getInstallationDateKey(date)
    if (!key) return
    if (!dateCounts.has(key)) {
      if (isLoading) return
      if (error) {
        showToast("No se pudo consultar la agenda. Intenta actualizarla.", "error")
        return
      }
      showToast(`No hay instalaciones ni visitas técnicas programadas para el ${formatDate(date)}.`)
      return
    }
    setSelectedDateKey(key)
  }

  async function updateStatus(record: MobileModuleRecord, status: InstallationActionStatus) {
    if (!record.recordId) return
    setIsUpdatingRecordId(record.id)
    try {
      await onStatusUpdate(record, { status })
      setSelectedRecord(null)
    } catch {
      return
    } finally {
      setIsUpdatingRecordId(null)
    }
  }

  function requestCancellation(record: MobileModuleRecord) {
    Alert.alert(
      "Cancelar instalación",
      `¿Quieres cancelar la instalación de ${getClientName(getSource(record))}?`,
      [
        { text: "Volver", style: "cancel" },
        { text: "Cancelar instalación", style: "destructive", onPress: () => void updateStatus(record, "cancelada") },
      ],
    )
  }

  async function selectWarrantyPhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      })
      if (result.canceled) return
      setEvidencePhoto(result.assets[0])
    } catch (pickerError) {
      setCompletionError(pickerError instanceof Error ? pickerError.message : "No se pudo seleccionar la foto.")
    }
  }

  async function captureWarrantyPhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync()
      if (!permission.granted) {
        setCompletionError("Concede permiso para usar la cámara y tomar evidencia.")
        return
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85 })
      if (result.canceled) return
      setEvidencePhoto(result.assets[0])
    } catch (pickerError) {
      setCompletionError(pickerError instanceof Error ? pickerError.message : "No se pudo tomar la foto.")
    }
  }

  function setEvidencePhoto(asset?: ImagePickerAsset) {
    if (!asset) return
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setCompletionError("La foto debe pesar menos de 5 MB.")
      return
    }
    setWarrantyPhoto(asset)
    setCompletionError(null)
  }

  async function completeInstallation() {
    if (!completionRecord || !completionRecord.recordId) return
    const source = getSource(completionRecord)
    const isTechnicalVisit = source.serviceType === "technical_visit"
    const usedProducts = vehicleProducts.flatMap((vehicleProduct) => {
      const quantity = productQuantities[vehicleProduct.productId] ?? 0
      return quantity > 0 ? [{
        productId: vehicleProduct.productId,
        name: vehicleProduct.product.name,
        code: vehicleProduct.product.code,
        quantity,
        price: 0,
      }] : []
    })

    if (!isTechnicalVisit && usedProducts.length === 0) {
      setCompletionError("Selecciona al menos un producto utilizado.")
      return
    }
    if (isTechnicalVisit && !completionNotes.trim()) {
      setCompletionError("Las notas son obligatorias para finalizar una visita técnica.")
      return
    }
    if (!token) {
      setCompletionError("Inicia sesión nuevamente para finalizar la instalación.")
      return
    }

    setIsCompleting(true)
    setCompletionError(null)
    try {
      let warrantyPhotoUrl: string | undefined
      if (warrantyPhoto) {
        const formData = new FormData()
        const fileName = warrantyPhoto.fileName || `installation-${completionRecord.recordId}.jpg`
        if (warrantyPhoto.file) {
          formData.append("file", warrantyPhoto.file, fileName)
        } else if (Platform.OS === "web") {
          const image = await (await fetch(warrantyPhoto.uri)).blob()
          formData.append("file", image, fileName)
        } else {
          formData.append("file", {
            uri: warrantyPhoto.uri,
            name: fileName,
            type: warrantyPhoto.mimeType || "image/jpeg",
          } as unknown as Blob)
        }
        formData.append("installationId", completionRecord.recordId)
        formData.append("clientName", getClientName(source))
        formData.append("type", isTechnicalVisit ? "visita-tecnica" : "garantia-instalacion")
        warrantyPhotoUrl = (await uploadMobileInstallationPhoto(token, formData)).url
      }

      await onStatusUpdate(completionRecord, {
        status: "completada",
        completedAt: new Date().toISOString(),
        notes: completionNotes.trim(),
        usedProducts,
        ...(warrantyPhotoUrl ? { warrantyPhotoUrl } : {}),
      })
      setCompletionRecord(null)
      setSelectedRecord(null)
    } catch (saveError) {
      setCompletionError(saveError instanceof Error ? saveError.message : "No se pudo finalizar la instalación.")
    } finally {
      setIsCompleting(false)
    }
  }

  const monthLabel = month.toLocaleDateString("es-ES", { month: "long", year: "numeric" })
  const calendarDays = getInstallationCalendarDays(month)
  const calendarWeeks = Array.from({ length: calendarDays.length / 7 }, (_, index) => calendarDays.slice(index * 7, (index + 1) * 7))
  const selectedDate = selectedDateKey ? parseDateKey(selectedDateKey) : null

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onReload}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={selectedDate || onCreate ? [1] : undefined}
      >
        <ScreenHeader
          title={selectedDate ? "Instalaciones del día" : definition.title}
          subtitle={selectedDate
            ? `${formatDate(selectedDate)} · ${dayRecords.length} ${dayRecords.length === 1 ? "instalación programada" : "instalaciones programadas"}`
            : definition.description}
        />
        {selectedDate ? (
          <View style={styles.stickyActionBar}>
            <AppButton onPress={() => setSelectedDateKey(null)} style={styles.createButton}>
              <Text style={styles.primaryButtonLabel}>Volver al calendario</Text>
            </AppButton>
          </View>
        ) : onCreate ? (
          <View style={styles.stickyActionBar}>
            <AppButton onPress={onCreate} style={styles.createButton}>
              <Text style={styles.primaryButtonLabel}>Programar instalación</Text>
            </AppButton>
          </View>
        ) : null}
        <View style={selectedDate ? styles.dayContent : styles.listHeader}>
          {selectedDate ? (
            <>
              <View style={styles.statsRow}>
                <StatusStat label="Pendientes" value={stats.pendiente + stats.programada + stats.sin_instalacion} color={colors.warning} />
                <StatusStat label="En curso" value={stats["en-progreso"]} color={colors.info} />
                <StatusStat label="Completadas" value={stats.completada} color={colors.accentInk} />
                <StatusStat label="Canceladas" value={stats.cancelada} color={colors.danger} />
              </View>
              {error ? <Text accessibilityRole="alert" style={styles.inlineError}>{error}</Text> : null}
              {isLoading && records.length === 0 ? <ActivityIndicator color={colors.accent} style={styles.initialLoading} /> : null}
              {dayRecords.length === 0 && !isLoading ? (
                <View style={styles.emptyDay}>
                  <Text style={styles.emptyDayTitle}>No hay instalaciones</Text>
                  <Text style={styles.emptyDayCopy}>No se encontraron instalaciones programadas para esta fecha.</Text>
                </View>
              ) : null}
              <View style={styles.dayRecords}>
                {dayRecords.map((record) => {
                  const source = getSource(record)
                  const status = normalizeInstallationStatus(getRecordStatus(record))
                  const statusColor = status === "cancelada"
                    ? colors.danger
                    : status === "completada"
                      ? colors.accentInk
                      : status === "en-progreso"
                        ? colors.info
                        : colors.warning
                  const recordReference = record.recordId ?? record.id
                  const address = getString(source.clientAddress)
                  const workToDo = getString(source.workToDo)
                  return (
                    <Pressable
                      accessibilityHint="Abre el detalle de la instalación"
                      accessibilityLabel={`${getClientName(source)}, ${getInstallationStatusLabel(status)}, ${getScheduleLabel(source)}`}
                      accessibilityRole="button"
                      key={record.id}
                      onPress={() => setSelectedRecord(record)}
                      style={styles.recordCard}
                    >
                      <View style={styles.recordMain}>
                        <View style={styles.recordHeading}>
                          <View style={styles.recordTitleGroup}>
                            <Text numberOfLines={1} style={styles.recordTitle}>{getClientName(source)}</Text>
                            <Text style={styles.recordReference}>#{recordReference.slice(-6).toUpperCase()} · {getServiceTypeLabel(source.serviceType)}</Text>
                          </View>
                          <View style={[styles.statusBadge, { borderColor: statusColor, backgroundColor: colors.accentSurface }]}>
                            <Text numberOfLines={1} style={[styles.statusBadgeLabel, { color: statusColor }]}>{getInstallationStatusLabel(status)}</Text>
                          </View>
                        </View>
                        <View style={styles.recordInfoGrid}>
                          <View style={styles.infoCell}>
                            <Text style={styles.infoLabel}>Teléfono</Text>
                            <Text numberOfLines={1} style={styles.infoValue}>{getString(source.clientPhone) || "Sin teléfono"}</Text>
                          </View>
                          <View style={styles.infoCell}>
                            <Text style={styles.infoLabel}>Técnico</Text>
                            <Text numberOfLines={1} style={styles.infoValue}>{getInstallerNames(source)}</Text>
                          </View>
                          <View style={[styles.infoCell, styles.infoCellFull]}>
                            <Text style={styles.infoLabel}>Horario</Text>
                            <Text style={styles.infoValue}>{getScheduleLabel(source)}</Text>
                          </View>
                          {address ? (
                            <View style={[styles.infoCell, styles.infoCellFull]}>
                              <Text style={styles.infoLabel}>Dirección</Text>
                              <Text numberOfLines={2} style={styles.infoValue}>{address}</Text>
                            </View>
                          ) : null}
                        </View>
                        {workToDo ? (
                          <View style={styles.workSummary}>
                            <Text style={styles.infoLabel}>Trabajo por realizar</Text>
                            <Text numberOfLines={3} style={styles.workSummaryText}>{workToDo}</Text>
                          </View>
                        ) : null}
                      </View>
                    </Pressable>
                  )
                })}
              </View>
            </>
          ) : (
            <>
              <View style={styles.statsRow}>
                <StatusStat label="Pendientes" value={stats.pendiente + stats.programada + stats.sin_instalacion} color={colors.warning} />
                <StatusStat label="En curso" value={stats["en-progreso"]} color={colors.info} />
                <StatusStat label="Completadas" value={stats.completada} color={colors.accentInk} />
                <StatusStat label="Canceladas" value={stats.cancelada} color={colors.danger} />
              </View>
              {error ? <Text accessibilityRole="alert" style={styles.inlineError}>{error}</Text> : null}
              {isLoading && records.length === 0 ? <ActivityIndicator color={colors.accent} style={styles.initialLoading} /> : null}

              <View style={styles.calendarSection}>
                <View style={styles.calendarHeading}>
                  <View style={styles.calendarHeadingCopy}>
                    <Text style={styles.sectionTitle}>Calendario de instalaciones</Text>
                  </View>
                  <AppButton onPress={() => {
                    const now = new Date()
                    setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
                    selectCalendarDate(now)
                  }} hitSlop={4} size="compact" style={styles.calendarControl} variant="secondary">
                    <Text style={styles.calendarControlLabel}>Hoy</Text>
                  </AppButton>
                </View>
                <View style={styles.monthNavigation}>
                  <AppButton hitSlop={4} onPress={() => navigateMonth(-1)} size="compact" style={styles.calendarControl} variant="secondary">
                    <Text style={styles.calendarControlLabel}>Anterior</Text>
                  </AppButton>
                  <Text accessibilityRole="header" style={styles.monthTitle}>{capitalize(monthLabel)}</Text>
                  <AppButton hitSlop={4} onPress={() => navigateMonth(1)} size="compact" style={styles.calendarControl} variant="secondary">
                    <Text style={styles.calendarControlLabel}>Siguiente</Text>
                  </AppButton>
                </View>
                <View style={styles.calendarGrid}>
                  <View style={styles.weekdayRow}>
                    {weekdayLabels.map((label, index) => <Text key={`weekday-${index}`} style={styles.weekday}>{label}</Text>)}
                  </View>
                  <View style={styles.calendarWeeks}>
                    {calendarWeeks.map((week, weekIndex) => (
                      <View key={`week-${weekIndex}`} style={styles.calendarWeek}>
                        {week.map((date, dayIndex) => {
                          if (!date) return <View key={`blank-${weekIndex}-${dayIndex}`} style={styles.calendarDayEmpty} />
                          const key = getInstallationDateKey(date)
                          const count = key ? dateCounts.get(key) ?? 0 : 0
                          const selected = key === selectedDateKey
                          const isToday = key === todayDateKey
                          return (
                            <Pressable
                              accessibilityLabel={`${formatDate(date)}${count ? `, ${count} instalaciones` : ""}`}
                              accessibilityRole="button"
                              accessibilityState={{ selected }}
                              hitSlop={3}
                              key={key}
                              onPress={() => selectCalendarDate(date)}
                              style={[styles.calendarDay, selected && styles.calendarDaySelected, isToday && !selected && styles.calendarDayToday]}
                            >
                              <Text style={[styles.calendarDayNumber, selected && styles.calendarDayNumberSelected]}>{date.getDate()}</Text>
                              {count ? <View style={[styles.calendarCount, selected && styles.calendarCountSelected]}><Text style={[styles.calendarCountLabel, selected && styles.calendarCountLabelSelected]}>{count > 9 ? "9+" : count}</Text></View> : null}
                            </Pressable>
                          )
                        })}
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <AppFormSheet
        footer={selectedRecord ? (
          <View style={styles.detailActions}>
            <View style={styles.detailActionRow}>
              {isInstallationPending(getRecordStatus(selectedRecord)) ? (
                <AppButton disabled={isUpdatingRecordId === selectedRecord.id} onPress={() => void updateStatus(selectedRecord, "en-progreso")} style={styles.detailAction}>
                  <Text style={styles.primaryButtonLabel}>Iniciar</Text>
                </AppButton>
              ) : normalizeInstallationStatus(getRecordStatus(selectedRecord)) === "en-progreso" ? (
                <AppButton disabled={isUpdatingRecordId === selectedRecord.id} onPress={() => openCompletion(selectedRecord)} style={styles.detailAction}>
                  <Text style={styles.primaryButtonLabel}>Finalizar</Text>
                </AppButton>
              ) : null}
              {onReschedule && canRescheduleRecord(selectedRecord) ? (
                <AppButton onPress={() => {
                  const record = selectedRecord
                  setSelectedRecord(null)
                  onReschedule(record)
                }} style={styles.detailAction} variant="secondary">
                  <Text style={styles.secondaryButtonLabel}>Reprogramar</Text>
                </AppButton>
              ) : null}
              {!terminalStatuses.has(normalizeInstallationStatus(getRecordStatus(selectedRecord))) ? (
                <AppButton disabled={isUpdatingRecordId === selectedRecord.id} onPress={() => requestCancellation(selectedRecord)} style={styles.detailAction} variant="secondary">
                  <Text style={styles.deleteButtonLabel}>Cancelar</Text>
                </AppButton>
              ) : null}
              {onDelete && canRescheduleInstallation(getRecordStatus(selectedRecord)) ? (
                <AppButton onPress={() => {
                  const record = selectedRecord
                  setSelectedRecord(null)
                  onDelete(record)
                }} style={styles.detailAction} variant="secondary">
                  <Text style={styles.deleteButtonLabel}>Eliminar</Text>
                </AppButton>
              ) : null}
            </View>
            <AppButton onPress={() => setSelectedRecord(null)} style={styles.detailCloseAction}>
              <Text style={styles.primaryButtonLabel}>Cerrar</Text>
            </AppButton>
          </View>
        ) : null}
        onClose={() => setSelectedRecord(null)}
        subtitle={selectedRecord ? getInstallationStatusLabel(getRecordStatus(selectedRecord)) : undefined}
        title={selectedRecord ? getClientName(getSource(selectedRecord)) : "Detalle de instalación"}
        visible={Boolean(selectedRecord)}
      >
        {selectedRecord ? <InstallationDetails record={selectedRecord} /> : null}
      </AppFormSheet>

      <AppFormSheet
        closeDisabled={isCompleting}
        footer={(
          <AppFormActions
            cancelDisabled={isCompleting}
            onCancel={closeCompletion}
            onSubmit={() => void completeInstallation()}
            submitDisabled={isLoadingProducts}
            submitLabel={isCompleting ? "Finalizando…" : "Finalizar instalación"}
            submitting={isCompleting}
          />
        )}
        onClose={closeCompletion}
        subtitle={completionRecord ? `${getClientName(getSource(completionRecord))} · ${getVehicleLabel(getSource(completionRecord))}` : undefined}
        title={completionRecord && getSource(completionRecord).serviceType === "technical_visit" ? "Finalizar visita técnica" : "Finalizar instalación"}
        visible={Boolean(completionRecord)}
      >
        {completionRecord ? (
          <InstallationCompletionForm
            completionError={completionError}
            completionNotes={completionNotes}
            isLoadingProducts={isLoadingProducts}
            onChangeNotes={setCompletionNotes}
            onChoosePhoto={() => void selectWarrantyPhoto()}
            onTakePhoto={Platform.OS === "web" ? undefined : () => void captureWarrantyPhoto()}
            onChangeQuantity={(productId, quantity) => setProductQuantities((current) => ({ ...current, [productId]: quantity }))}
            onRemovePhoto={() => setWarrantyPhoto(null)}
            productQuantities={productQuantities}
            products={vehicleProducts}
            record={completionRecord}
            warrantyPhoto={warrantyPhoto}
          />
        ) : null}
      </AppFormSheet>
    </SafeAreaView>
  )
}

type InstallationDetailItem = { id: string; name: string; code: string; quantity: string }

function InstallationDetails({ record }: { record: MobileModuleRecord }) {
  const styles = useThemeStyles(createStyles)
  const source = getSource(record)
  const kits = getDetailListItems(source.kits)
  const usedProducts = getDetailListItems(source.usedProducts)
  const workRows: [string, string][] = [
    ["Trabajo por realizar", getString(source.workToDo)],
    ["Detalle del trabajo", getString(source.installationDetails ?? source.detalles)],
    ["Descripción técnica", getString(source.technicalDescription)],
    ["Diagnóstico", getString(source.technicalDiagnosis)],
    ["Notas", getString(source.completionNotes ?? source.notes)],
    ["Cargo extra", source.extraChargesApplicable === true ? getString(source.extraChargesNote) || "Sí" : "No"],
  ]
  const activityRows: [string, string][] = [
    ["Iniciada", formatDateTime(source.startedAt)],
    ["Finalizada", formatDateTime(source.completedAt)],
  ]

  return (
    <View style={styles.details}>
      <View style={styles.detailScheduleCard}>
        <Text style={styles.detailServiceType}>{getServiceTypeLabel(source.serviceType)}</Text>
        <Text style={styles.detailScheduleLabel}>Fecha y hora</Text>
        <Text selectable style={styles.detailSchedule}>{getScheduleDateTimeLabel(source)}</Text>
      </View>
      <DetailSection
        rows={[
          ["Teléfono", getString(source.clientPhone)],
          ["Documento", getString(source.clientCi)],
          ["Dirección", getString(source.clientAddress)],
        ]}
        title="Cliente"
      />
      <DetailSection
        rows={[
          ["Técnico", getInstallerNames(source)],
          ["Vehículo", getVehicleLabel(source)],
        ]}
        title="Asignación"
      />
      <DetailSection rows={workRows} title="Trabajo" />
      <View style={styles.detailSection}>
        <Text style={styles.detailSectionTitle}>Materiales</Text>
        {kits.length > 0 ? <DetailItemList items={kits} title="Kits" /> : null}
        <DetailItemList emptyMessage="Aún no se registran productos." items={usedProducts} title="Productos utilizados" />
      </View>
      <DetailSection rows={activityRows} title="Registro" />
    </View>
  )
}

function DetailSection({ rows, title }: { rows: [string, string][]; title: string }) {
  const styles = useThemeStyles(createStyles)
  const visibleRows = rows.filter(([, value]) => value)
  if (visibleRows.length === 0) return null

  return (
    <View style={styles.detailSection}>
      <Text style={styles.detailSectionTitle}>{title}</Text>
      <View>
        {visibleRows.map(([label, value]) => (
          <View key={label} style={styles.detailRow}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text selectable style={styles.detailValue}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

function DetailItemList({ items, title, emptyMessage }: { items: InstallationDetailItem[]; title: string; emptyMessage?: string }) {
  const styles = useThemeStyles(createStyles)

  return (
    <View style={styles.detailItemGroup}>
      <Text style={styles.detailItemHeading}>{title}</Text>
      {items.length > 0 ? (
        <View>
          {items.map((item, index) => (
            <View key={item.id} style={[styles.detailItemRow, index === items.length - 1 && styles.detailItemRowLast]}>
              <View style={styles.detailItemCopy}>
                <Text selectable style={styles.detailItemName}>{item.name}</Text>
                {item.code ? <Text style={styles.detailItemCode}>{item.code}</Text> : null}
              </View>
              {item.quantity ? <Text style={styles.detailItemQuantity}>× {item.quantity}</Text> : null}
            </View>
          ))}
        </View>
      ) : emptyMessage ? <Text style={styles.detailEmptyList}>{emptyMessage}</Text> : null}
    </View>
  )
}

function InstallationCompletionForm({
  completionError,
  completionNotes,
  isLoadingProducts,
  onChangeNotes,
  onChoosePhoto,
  onTakePhoto,
  onChangeQuantity,
  onRemovePhoto,
  productQuantities,
  products,
  record,
  warrantyPhoto,
}: {
  completionError: string | null
  completionNotes: string
  isLoadingProducts: boolean
  onChangeNotes: (value: string) => void
  onChoosePhoto: () => void
  onTakePhoto?: () => void
  onChangeQuantity: (productId: string, quantity: number) => void
  onRemovePhoto: () => void
  productQuantities: Record<string, number>
  products: MobileInstallationVehicleProduct[]
  record: MobileModuleRecord
  warrantyPhoto: ImagePickerAsset | null
}) {
  const styles = useThemeStyles(createStyles)
  const { colors } = useTheme()
  const isTechnicalVisit = getSource(record).serviceType === "technical_visit"
  const totalQuantity = Object.values(productQuantities).reduce((total, quantity) => total + quantity, 0)

  return (
    <View style={styles.completionForm}>
      <Text style={styles.completionIntro}>
        {isTechnicalVisit
          ? "Registra lo realizado y, si corresponde, los repuestos usados."
          : "Selecciona los productos del vehículo que se utilizaron en la instalación."}
      </Text>
      {isLoadingProducts ? <ActivityIndicator color={colors.accent} style={styles.productsLoading} /> : null}
      {!isLoadingProducts && products.length === 0 && !isTechnicalVisit && !completionError ? (
        <Text style={styles.completionHint}>El vehículo no tiene productos disponibles para registrar.</Text>
      ) : null}
      {products.map((item) => {
        const quantity = productQuantities[item.productId] ?? 0
        return (
          <View key={item.productId} style={styles.productRow}>
            <View style={styles.productCopy}>
              <Text style={styles.productName}>{item.product.name}</Text>
              <Text style={styles.productMeta}>{item.product.code} · Disponible: {item.stock}</Text>
            </View>
            <View style={styles.quantityControls}>
              <Pressable
                accessibilityLabel={`Quitar una unidad de ${item.product.name}`}
                accessibilityRole="button"
                disabled={quantity <= 0}
                onPress={() => onChangeQuantity(item.productId, Math.max(0, quantity - 1))}
                style={[styles.quantityButton, quantity <= 0 && styles.quantityButtonDisabled]}
              >
                <Text style={styles.quantityButtonLabel}>−</Text>
              </Pressable>
              <Text style={styles.quantityValue}>{quantity}</Text>
              <Pressable
                accessibilityLabel={`Agregar una unidad de ${item.product.name}`}
                accessibilityRole="button"
                disabled={quantity >= item.stock}
                onPress={() => onChangeQuantity(item.productId, Math.min(item.stock, quantity + 1))}
                style={[styles.quantityButton, quantity >= item.stock && styles.quantityButtonDisabled]}
              >
                <Text style={styles.quantityButtonLabel}>+</Text>
              </Pressable>
            </View>
          </View>
        )
      })}
      {totalQuantity > 0 ? <Text style={styles.completionHint}>Productos seleccionados: {totalQuantity} unidades</Text> : null}
      <View style={styles.completionField}>
        <Text style={styles.infoLabel}>{isTechnicalVisit ? "Notas del servicio (obligatorias)" : "Notas de instalación"}</Text>
        <AppTextInput
          accessibilityLabel={isTechnicalVisit ? "Notas obligatorias del servicio técnico" : "Notas de instalación"}
          multiline
          onChangeText={onChangeNotes}
          placeholder={isTechnicalVisit ? "Describe el diagnóstico y el trabajo realizado" : "Observaciones del trabajo realizado"}
          style={styles.completionNotes}
          value={completionNotes}
        />
      </View>
      <View style={styles.completionField}>
        <Text style={styles.infoLabel}>{isTechnicalVisit ? "Foto del servicio (opcional)" : "Foto de garantía (opcional)"}</Text>
        {warrantyPhoto ? (
          <View style={styles.photoPreviewGroup}>
            <Image accessibilityLabel="Vista previa de la foto de instalación" source={{ uri: warrantyPhoto.uri }} style={styles.photoPreview} />
            <View style={styles.photoActions}>
              <Text numberOfLines={1} style={styles.completionHint}>{warrantyPhoto.fileName || "Foto seleccionada"}</Text>
              <AppButton onPress={onRemovePhoto} size="compact" variant="secondary">
                <Text style={styles.deleteButtonLabel}>Quitar foto</Text>
              </AppButton>
            </View>
          </View>
        ) : (
          <View style={styles.photoPickActions}>
            <AppButton onPress={onChoosePhoto} style={styles.photoPickAction} variant="secondary">
              <Text style={styles.secondaryButtonLabel}>Elegir foto</Text>
            </AppButton>
            {onTakePhoto ? (
              <AppButton onPress={onTakePhoto} style={styles.photoPickAction} variant="secondary">
                <Text style={styles.secondaryButtonLabel}>Tomar foto</Text>
              </AppButton>
            ) : null}
          </View>
        )}
      </View>
      {completionError ? <Text accessibilityRole="alert" style={styles.completionError}>{completionError}</Text> : null}
    </View>
  )
}

function StatusStat({ label, value, color }: { label: string; value: number; color: string }) {
  const styles = useThemeStyles(createStyles)
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text numberOfLines={1} style={styles.statLabel}>{label}</Text>
    </View>
  )
}

function getSource(record: MobileModuleRecord): Record<string, unknown> {
  return record.source ?? {}
}

function getRecordStatus(record: MobileModuleRecord): string {
  const source = getSource(record)
  return getString(source.installationStatus ?? source.status)
}

function canRescheduleRecord(record: MobileModuleRecord): boolean {
  if (!canRescheduleInstallation(getRecordStatus(record))) return false
  const source = getSource(record)
  return source.serviceType === "technical_visit" || Boolean(getString(source.saleId))
}

function getClientName(source: Record<string, unknown>): string {
  return getString(source.clientName) || "Cliente sin nombre"
}

function getServiceTypeLabel(value: unknown): string {
  if (value === "technical_visit") return "Visita técnica"
  if (value === "maintenance") return "Mantenimiento"
  return "Instalación"
}

function getString(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : ""
}

function getScheduledAt(source: Record<string, unknown>): Date | null {
  const value = source.scheduledAt ?? source.installationScheduledAt ?? source.date
  if (typeof value !== "string" && !(value instanceof Date)) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function getScheduleLabel(source: Record<string, unknown>): string {
  const scheduledAt = getScheduledAt(source)
  const shift = getString(source.shift)
  if (source.serviceType === "technical_visit" && shift) {
    return shift === "morning" ? "08:00 – 12:00" : "14:00 – 18:00"
  }
  const start = getString(source.timeStart)
  const end = getString(source.timeEnd)
  if (start && end) return `${formatTime(start)} – ${formatTime(end)}`
  if (start) return formatTime(start)
  return scheduledAt ? "Horario por definir" : "Fecha por definir"
}

function getScheduleDateTimeLabel(source: Record<string, unknown>): string {
  const scheduledAt = getScheduledAt(source)
  const schedule = getScheduleLabel(source)
  const date = scheduledAt ? formatDate(scheduledAt) : "Fecha por definir"
  if (!scheduledAt && schedule === "Fecha por definir") return "Fecha y hora por definir"
  return schedule === "Fecha por definir" ? date : `${date} · ${schedule}`
}

function formatTime(value: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : value
}

function getInstallerNames(source: Record<string, unknown>): string {
  const installers = Array.isArray(source.installers) ? source.installers : []
  const names = installers.flatMap((item) => {
    const row = asRecord(item)
    const installer = asRecord(row?.installer) ?? row
    const name = [getString(installer?.firstName), getString(installer?.lastName)].filter(Boolean).join(" ")
    return name ? [name] : []
  })
  return names.join(", ") || getString(source.installerName) || "Sin asignar"
}

function getVehicleLabel(source: Record<string, unknown>): string {
  const vehicle = asRecord(source.vehicle)
  if (!vehicle) return "Sin vehículo asignado"
  return [vehicle.marca, vehicle.modelo, vehicle.placa].map(getString).filter(Boolean).join(" · ") || "Sin vehículo asignado"
}

function getDetailListItems(value: unknown): InstallationDetailItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item, index) => {
    const row = asRecord(item)
    const nested = asRecord(row?.kit) ?? asRecord(row?.product)
    const name = getString(row?.name ?? row?.productName ?? row?.kitName ?? nested?.name)
    if (!name) return []
    return [{
      id: getString(row?.id ?? row?.productId ?? row?.kitId) || `${name}-${index}`,
      name,
      code: getString(row?.code ?? nested?.code),
      quantity: getString(row?.quantity),
    }]
  })
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function formatDate(value: Date | null): string {
  if (!value) return "Fecha por definir"
  return capitalize(value.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }))
}

function formatDateTime(value: unknown): string {
  if (typeof value !== "string") return ""
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" })
}

function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function capitalize(value: string): string {
  return value ? value[0].toLocaleUpperCase("es-ES") + value.slice(1) : value
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    list: { flexGrow: 1, gap: 8, paddingTop: 2 },
    listHeader: { flexGrow: 1, gap: 8, justifyContent: "space-between", paddingBottom: 4 },
    dayContent: { flexGrow: 1, gap: 10, paddingBottom: 8 },
    dayRecords: { gap: 8 },
    emptyDay: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 6, padding: 24 },
    emptyDayTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    emptyDayCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    createButton: { marginBottom: 2 },
    stickyActionBar: { backgroundColor: colors.background, paddingVertical: 2, zIndex: 1 },
    calendarControl: { minHeight: 36, paddingHorizontal: 10 },
    calendarControlLabel: { color: colors.text, fontSize: 10, fontWeight: "600" },
    primaryButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    deleteButtonLabel: { color: colors.danger, fontSize: 12, fontWeight: "600" },
    inlineError: { color: colors.danger, fontSize: 13, lineHeight: 18 },
    calendarSection: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, flexGrow: 1, gap: 8, padding: 10 },
    calendarHeading: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    calendarHeadingCopy: { flex: 1, gap: 3, minWidth: 0 },
    sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    monthNavigation: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    monthTitle: { color: colors.text, fontSize: 14, fontWeight: "700", textAlign: "center" },
    calendarGrid: { flexGrow: 1, gap: 4 },
    weekdayRow: { flexDirection: "row" },
    weekday: { color: colors.muted, flex: 1, fontSize: 10, fontWeight: "700", paddingBottom: 4, textAlign: "center" },
    calendarWeeks: { flexGrow: 1, gap: 2 },
    calendarWeek: { flexDirection: "row", flexGrow: 1, gap: 2 },
    calendarDay: { alignItems: "center", borderColor: "transparent", borderRadius: 10, borderWidth: 1, flex: 1, justifyContent: "center" },
    calendarDayEmpty: { flex: 1 },
    calendarDaySelected: { backgroundColor: colors.accent, borderColor: colors.accent },
    calendarDayToday: { borderColor: colors.accentBorder },
    calendarDayNumber: { color: colors.text, fontSize: 13, fontWeight: "600" },
    calendarDayNumberSelected: { color: colors.accentText, fontWeight: "800" },
    calendarCount: { alignItems: "center", backgroundColor: colors.accentSurface, borderRadius: 5, justifyContent: "center", marginTop: 1, minWidth: 18, paddingHorizontal: 3 },
    calendarCountSelected: { backgroundColor: colors.accentText },
    calendarCountLabel: { color: colors.accentInk, fontSize: 8, fontWeight: "700" },
    calendarCountLabelSelected: { color: colors.accent },
    statsRow: { flexDirection: "row", gap: 8, marginTop: -4 },
    stat: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flex: 1, gap: 1, minWidth: 0, paddingHorizontal: 8, paddingVertical: 4 },
    statValue: { fontSize: 16, fontWeight: "700" },
    statLabel: { color: colors.muted, fontSize: 9, fontWeight: "600" },
    agendaHeading: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between", paddingTop: 3 },
    agendaCopy: { flex: 1, gap: 3, minWidth: 0 },
    daySearch: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, color: colors.text, fontSize: 14, minHeight: 48, paddingHorizontal: 14 },
    statusFilters: { gap: 8, paddingRight: 20 },
    statusFilter: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 999, borderWidth: 1, minHeight: 40, justifyContent: "center", paddingHorizontal: 13 },
    statusFilterSelected: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
    statusFilterLabel: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    statusFilterLabelSelected: { color: colors.accentInk },
    initialLoading: { marginVertical: 16 },
    recordCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 12, padding: 13 },
    recordMain: { gap: 10 },
    recordHeading: { alignItems: "flex-start", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    recordTitleGroup: { flex: 1, gap: 4, minWidth: 0 },
    recordTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    recordReference: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    statusBadge: { alignSelf: "flex-start", borderRadius: 999, borderWidth: 1, flexShrink: 0, maxWidth: 115, paddingHorizontal: 9, paddingVertical: 5 },
    statusBadgeLabel: { fontSize: 10, fontWeight: "700" },
    recordInfoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    infoCell: { flex: 1, gap: 3, minWidth: "42%" },
    infoCellFull: { flexBasis: "100%" },
    infoLabel: { color: colors.muted, fontSize: 10, fontWeight: "700" },
    infoValue: { color: colors.text, fontSize: 12, lineHeight: 17 },
    workSummary: { gap: 4 },
    workSummaryText: { color: colors.text, fontSize: 12, lineHeight: 17 },
    extraChargeNotice: { backgroundColor: colors.surfaceRaised, borderColor: colors.warning, borderRadius: 12, borderWidth: 1, gap: 4, padding: 10 },
    extraChargeTitle: { color: colors.warning, fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
    extraChargeCopy: { color: colors.text, fontSize: 11, lineHeight: 16 },
    cardActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    cardAction: { flexGrow: 1 },
    details: { gap: 18 },
    detailScheduleCard: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder, borderRadius: 14, borderWidth: 1, gap: 5, padding: 14 },
    detailServiceType: { color: colors.accentInk, fontSize: 12, fontWeight: "700" },
    detailScheduleLabel: { color: colors.muted, fontSize: 10, fontWeight: "700" },
    detailSchedule: { color: colors.text, fontSize: 15, fontWeight: "700", lineHeight: 22 },
    detailSection: { gap: 7 },
    detailSectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    detailRow: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4, paddingVertical: 9 },
    detailLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    detailValue: { color: colors.text, fontSize: 13, lineHeight: 19 },
    detailItemGroup: { gap: 5 },
    detailItemHeading: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    detailItemRow: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 12, justifyContent: "space-between", minHeight: 48, paddingVertical: 8 },
    detailItemRowLast: { borderBottomWidth: 0 },
    detailItemCopy: { flex: 1, gap: 3, minWidth: 0 },
    detailItemName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    detailItemCode: { color: colors.muted, fontSize: 10 },
    detailItemQuantity: { color: colors.accentInk, flexShrink: 0, fontSize: 12, fontWeight: "700" },
    detailEmptyList: { color: colors.muted, fontSize: 12, lineHeight: 18, paddingVertical: 5 },
    detailActions: { gap: 8 },
    detailActionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    detailAction: { flexGrow: 1, minWidth: "45%" },
    detailCloseAction: { width: "100%" },
    completionForm: { gap: 14 },
    completionIntro: { color: colors.muted, fontSize: 13, lineHeight: 19 },
    completionHint: { color: colors.muted, fontSize: 12, lineHeight: 17 },
    productsLoading: { marginVertical: 16 },
    productRow: { alignItems: "center", backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 10, justifyContent: "space-between", padding: 10 },
    productCopy: { flex: 1, gap: 3, minWidth: 0 },
    productName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    productMeta: { color: colors.muted, fontSize: 10 },
    quantityControls: { alignItems: "center", flexDirection: "row", gap: 8 },
    quantityButton: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderRadius: 12, borderWidth: 1, height: 44, justifyContent: "center", width: 44 },
    quantityButtonDisabled: { opacity: 0.45 },
    quantityButtonLabel: { color: colors.text, fontSize: 21, fontWeight: "600" },
    quantityValue: { color: colors.text, fontSize: 14, fontWeight: "700", minWidth: 18, textAlign: "center" },
    completionField: { gap: 8 },
    completionNotes: { minHeight: 96, textAlignVertical: "top" },
    photoPreviewGroup: { gap: 8 },
    photoPickActions: { flexDirection: "row", gap: 8 },
    photoPickAction: { flex: 1 },
    photoPreview: { borderRadius: 12, height: 180, width: "100%" },
    photoActions: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    completionError: { color: colors.danger, fontSize: 12, lineHeight: 17 },
  })
}