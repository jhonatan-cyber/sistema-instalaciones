import { useEffect, useState } from "react"
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native"
import * as ImagePicker from "expo-image-picker"
import { AppButton } from "../../components/app-button"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet"
import { AppMultiSelect } from "../../components/app-multi-select"
import { AppSelect, type AppSelectOption } from "../../components/app-select"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { getMobileModule } from "./module-view-model"
import {
  getInitialModuleFormValues,
  getModuleFormFields,
  getModuleFormOptionSources,
  type ModuleFormField,
  type MobileModuleAction,
  type MobileModuleOptionSource,
} from "./module-mutations"
import {
  getMobileModuleFormOptions,
  saveMobileModuleData,
  uploadMobileAdvertisement,
  type MobileModuleProductIdentifier,
} from "../../lib/mobile-modules-api"

export function MobileModuleEditorSheet({
  action,
  moduleId,
  onClose,
  onSaved,
  recordId,
  source,
  token,
  visible,
}: {
  action: MobileModuleAction | null
  moduleId: Parameters<typeof getMobileModule>[0]
  onClose: () => void
  onSaved: () => void
  recordId?: string
  source?: Record<string, unknown>
  token: string | null
  visible: boolean
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const { showToast } = useAppToast()
  const module = getMobileModule(moduleId)
  const fields = action && module ? getModuleFormFields(module.id, action) : []
  const [values, setValues] = useState<Record<string, string>>(() =>
    action && module ? getInitialModuleFormValues(module.id, action, source) : {},
  )
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [catalogState, setCatalogState] = useState<{
    requestKey: string
    options: Partial<Record<MobileModuleOptionSource, AppSelectOption[]>>
    errors: Partial<Record<MobileModuleOptionSource, string>>
  }>({ requestKey: "", options: {}, errors: {} })
  const optionSourcesKey = getModuleFormOptionSources(fields).join("|")
  const productBranchField = fields.find((field) => field.productBranchField)?.productBranchField
  const productBranchId = productBranchField
    ? values[productBranchField]?.trim() || getSourceId(source?.[productBranchField]) || undefined
    : undefined
  const productBranchRequired = fields.some((field) => field.productBranchRequired)
  const productIdentifier: MobileModuleProductIdentifier = fields.find((field) => field.type === "product" || field.type === "product-list")?.productOptionValue ?? "product"
  const catalogRequestKey = [token ?? "", optionSourcesKey, productBranchId ?? "", String(productBranchRequired), productIdentifier].join("|")
  const catalogSources = optionSourcesKey.split("|").filter(Boolean) as MobileModuleOptionSource[]
  const shouldLoadProducts = catalogSources.includes("products") && (!productBranchRequired || Boolean(productBranchId))
  const sourcesToLoadKey = token
    ? catalogSources.filter((source) => source !== "products" || shouldLoadProducts).join("|")
    : ""
  const sourcesToLoad = sourcesToLoadKey.split("|").filter(Boolean) as MobileModuleOptionSource[]
  const isCatalogStateCurrent = catalogState.requestKey === catalogRequestKey
  const catalogOptions = isCatalogStateCurrent ? catalogState.options : {}
  const catalogErrors = isCatalogStateCurrent ? catalogState.errors : {}
  const loadingCatalogs = isCatalogStateCurrent ? [] : sourcesToLoad

  useEffect(() => {
    let active = true
    const sources = sourcesToLoadKey.split("|").filter(Boolean) as MobileModuleOptionSource[]
    if (!token || sources.length === 0) {
      return () => { active = false }
    }

    void Promise.all(sources.map(async (source) => {
      try {
        return {
          source,
          options: await getMobileModuleFormOptions(
            token,
            source,
            source === "products" ? productBranchId : undefined,
            productIdentifier,
          ),
        }
      } catch (loadError) {
        return {
          source,
          error: loadError instanceof Error ? loadError.message : `No se pudieron cargar las opciones de ${source}.`,
        }
      }
    })).then((results) => {
      if (!active) return
      const options: Partial<Record<MobileModuleOptionSource, AppSelectOption[]>> = {}
      const errors: Partial<Record<MobileModuleOptionSource, string>> = {}
      for (const result of results) {
        if ("options" in result) options[result.source] = result.options
        else errors[result.source] = result.error
      }
      setCatalogState({ requestKey: catalogRequestKey, options, errors })
    })

    return () => { active = false }
  }, [catalogRequestKey, optionSourcesKey, productBranchId, productBranchRequired, productIdentifier, sourcesToLoadKey, token])

  function updateField(field: ModuleFormField, value: string) {
    setValues((current) => {
      const next = { ...current, [field.name]: value }
      if (field.type === "branch" && current[field.name] !== value) {
        for (const relatedField of fields) {
          if (relatedField.productBranchField !== field.name) continue
          next[relatedField.name] = relatedField.type === "product-list" ? relatedField.defaultValue ?? "[]" : ""
        }
      }
      return next
    })
  }

  async function pickAdvertisementImage() {
    setError(null)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        mediaTypes: ["images"],
        quality: 0.9,
      })
      if (!result.canceled) setSelectedImage(result.assets[0] ?? null)
    } catch (pickerError) {
      setError(pickerError instanceof Error ? pickerError.message : "No se pudo abrir la galería.")
    }
  }

  async function submit() {
    if (!module || !action) return
    if (!token) {
      setError("Inicia sesión nuevamente para guardar cambios.")
      return
    }
    if (action === "upload" && !selectedImage) {
      setError("Selecciona una imagen antes de subirla.")
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      let saveResult: unknown
      if (action === "upload" && selectedImage) {
        saveResult = await uploadMobileAdvertisement(token, selectedImage)
      } else {
        saveResult = await saveMobileModuleData(token, module.id, action, recordId, values)
      }
      const reportResult = saveResult && typeof saveResult === "object"
        ? saveResult as { deliveryStatus?: string; deliveryError?: string | null }
        : {}
      const payrollResult = saveResult && typeof saveResult === "object"
        ? saveResult as { calculation?: { grossPay?: number; netPay?: number }; payrolls?: unknown[]; message?: string }
        : {}
      const successMessage = module.id === "reports"
        ? action === "process"
          ? reportResult.deliveryStatus === "delivered"
            ? "Reporte generado y enviado por correo."
            : reportResult.deliveryStatus === "email_failed"
              ? `Reporte generado, pero no se pudo enviar el correo. Descárgalo desde el historial web. ${reportResult.deliveryError ?? ""}`
              : "Reporte generado. Descárgalo desde el historial web."
          : "Programación creada."
        : module.id === "payrolls" && action === "calculate"
          ? `Cálculo listo · bruto ${payrollResult.calculation?.grossPay ?? 0} · neto ${payrollResult.calculation?.netPay ?? 0}.`
          : module.id === "payrolls" && action === "generate"
            ? payrollResult.message || `Se generaron ${payrollResult.payrolls?.length ?? 0} planillas.`
            : module.id === "payrolls" && action === "payment"
              ? "Pago de planilla registrado."
        : module.id === "installations" && action === "create" && recordId
          ? "Instalación reprogramada correctamente."
        : action === "edit" || action === "process" ? "Cambios guardados correctamente." : "Registro creado correctamente."
      showToast(successMessage, module.id === "reports" && action === "process" && reportResult.deliveryStatus === "email_failed" ? "error" : "success")
      onSaved()
      onClose()
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "No se pudo guardar la información."
      setError(message)
      showToast(message, "error")
    } finally {
      setIsSaving(false)
    }
  }

  if (!module || !action) return null

  const title = action === "edit"
    ? `Editar ${module.title.toLocaleLowerCase()}`
    : action === "process"
      ? module.id === "reports" ? "Ejecutar reporte programado" : "Procesar pedido web"
      : action === "calculate"
        ? "Calcular desde asistencia"
        : action === "generate"
          ? "Generar planillas"
          : action === "payment"
            ? "Registrar pago de planilla"
      : action === "upload"
        ? "Subir publicidad"
        : module.id === "installations" && recordId
          ? "Reprogramar instalación"
        : `Crear ${module.title.toLocaleLowerCase()}`

  return (
    <AppFormSheet
      closeDisabled={isSaving}
      footer={(
        <AppFormActions
          cancelDisabled={isSaving}
          onCancel={onClose}
          onSubmit={() => void submit()}
          submitDisabled={action === "upload" && !selectedImage}
          submitLabel={action === "process" && module.id === "reports" ? "Ejecutar" : action === "calculate" ? "Calcular" : action === "generate" ? "Generar" : action === "payment" ? "Registrar pago" : action === "edit" || action === "process" ? "Guardar cambios" : action === "upload" ? "Subir" : module.id === "installations" && recordId ? "Guardar reprogramación" : "Crear"}
          submitting={isSaving}
        />
      )}
      onClose={onClose}
      subtitle="Elige registros de los catálogos disponibles. Los permisos se validan en el servidor."
      title={title}
      visible={visible}
    >
      {action === "upload" ? (
        <View style={styles.uploadBox}>
          {selectedImage ? <Image accessibilityLabel="Vista previa de publicidad" source={{ uri: selectedImage.uri }} style={styles.preview} /> : null}
          <AppButton onPress={() => void pickAdvertisementImage()} variant="secondary">
            <Text style={styles.secondaryButtonText}>{selectedImage ? "Elegir otra imagen" : "Seleccionar imagen"}</Text>
          </AppButton>
          {selectedImage ? <Text style={styles.help}>{selectedImage.fileName || "Imagen seleccionada"}</Text> : null}
          <Text style={styles.help}>Se sube como una nueva pieza publicitaria. La API solo permite cargar o eliminar archivos; no editar una pieza existente.</Text>
        </View>
      ) : fields.map((field) => {
        const source = getOptionSource(field)
        const fieldOptions = source ? catalogOptions[source] ?? [] : field.options ?? []
        const options = field.type === "branch" && !field.required
          ? [{ value: "", label: "Sucursal predeterminada" }, ...fieldOptions]
          : fieldOptions
        const isLoadingOptions = source ? loadingCatalogs.includes(source) : false
        const productNeedsBranch = source === "products" && field.productBranchRequired && !productBranchId

        return (
          <View key={field.name} style={styles.field}>
            {field.type === "select" || field.type === "branch" || field.type === "user" || field.type === "product" || field.type === "sale" || field.type === "vehicle" || field.type === "quotation" ? (
              <AppSelect
                label={field.label}
                onSelect={(value) => updateField(field, value)}
                options={options}
                searchable={Boolean(source)}
                selectedValue={values[field.name] ?? null}
              />
            ) : field.type === "users" ? (
              <AppMultiSelect
                label={field.label}
                onSelect={(selected) => setValues((current) => ({ ...current, [field.name]: selected.join(", ") }))}
                options={catalogOptions.users ?? []}
                selectedValues={parseSelectedIds(values[field.name])}
              />
            ) : field.type === "product-list" || field.type === "kit-list" ? (
              <ModuleOptionListInput
                field={field}
                onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))}
                options={source ? catalogOptions[source] ?? [] : []}
                value={values[field.name] ?? "[]"}
              />
            ) : (
              <>
                <Text style={styles.label}>{field.label}{field.required ? " *" : ""}</Text>
                <AppTextInput
                  autoCapitalize={field.type === "json" ? "none" : "sentences"}
                  keyboardType={field.type === "number" ? "decimal-pad" : "default"}
                  multiline={field.type === "textarea" || field.type === "json"}
                  onChangeText={(value) => updateField(field, value)}
                  placeholder={field.placeholder}
                  value={values[field.name] ?? ""}
                  style={field.type === "textarea" || field.type === "json" ? styles.multiline : undefined}
                />
              </>
            )}
            {field.help ? <Text style={styles.help}>{field.help}</Text> : null}
            {isLoadingOptions ? <Text style={styles.help}>Cargando opciones…</Text> : null}
            {source && catalogErrors[source] ? <Text accessibilityRole="alert" style={styles.error}>{catalogErrors[source]}</Text> : null}
            {productNeedsBranch ? <Text style={styles.help}>Selecciona primero la sucursal para cargar sus productos.</Text> : null}
          </View>
        )
      })}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {isSaving ? <ActivityIndicator color={colors.accent} /> : null}
    </AppFormSheet>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    field: { gap: 7, marginBottom: 14 },
    label: { color: colors.text, fontSize: 13, fontWeight: "600", paddingLeft: 4 },
    multiline: { minHeight: 92, paddingTop: 13, textAlignVertical: "top" },
    help: { color: colors.muted, fontSize: 12, lineHeight: 17, paddingHorizontal: 4 },
    error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
    uploadBox: { alignItems: "stretch", gap: 14 },
    preview: { alignSelf: "center", borderRadius: 14, height: 180, width: "100%" },
    secondaryButtonText: { color: colors.text, fontSize: 13, fontWeight: "600" },
    productList: { gap: 10 },
    productRow: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 10, padding: 12 },
    productQuantity: { gap: 6 },
    removeProductLabel: { color: colors.danger, fontSize: 12, fontWeight: "600" },
    addProductLabel: { color: colors.text, fontSize: 13, fontWeight: "600" },
  })
}

function getOptionSource(field: ModuleFormField): MobileModuleOptionSource | null {
  if (field.type === "branch") return "branches"
  if (field.type === "user" || field.type === "users") return "users"
  if (field.type === "product" || field.type === "product-list") return "products"
  if (field.type === "sale") return "sales"
  if (field.type === "vehicle") return "vehicles"
  if (field.type === "quotation") return "quotations"
  if (field.type === "kit-list") return "kits"
  return null
}

function getSourceId(value: unknown): string | undefined {
  if (typeof value === "string") return value
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id
  return undefined
}

function parseSelectedIds(value: string | undefined): string[] {
  return value?.split(",").map((id) => id.trim()).filter(Boolean) ?? []
}

function getProductRows(value: string): Record<string, unknown>[] {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed)
      ? parsed.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object" && !Array.isArray(row))
      : []
  } catch {
    return []
  }
}

function getProductRowId(row: Record<string, unknown>, idField: string): string {
  return getSourceId(row[idField])
    ?? getSourceId(row.product)
    ?? getSourceId(row.catalogProduct)
    ?? ""
}

function ModuleOptionListInput({
  field,
  onChange,
  options,
  value,
}: {
  field: ModuleFormField
  onChange: (value: string) => void
  options: AppSelectOption[]
  value: string
}) {
  const styles = useThemeStyles(createStyles)
  const idField = field.referenceIdField ?? field.productIdField ?? "productId"
  const rows = getProductRows(value)

  function updateRows(nextRows: Record<string, unknown>[]) {
    onChange(JSON.stringify(nextRows))
  }

  function updateRow(index: number, patch: Record<string, unknown>) {
    updateRows(rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row))
  }

  return (
    <View style={styles.productList}>
      <Text style={styles.label}>{field.label}{field.required ? " *" : ""}</Text>
      {rows.map((row, index) => {
        const productId = getProductRowId(row, idField)
        return (
          <View key={`${field.name}-${index}`} style={styles.productRow}>
            <AppSelect
              label={`${field.optionItemLabel ?? "Producto"} ${index + 1}`}
              onSelect={(selectedId) => {
                const product = options.find((option) => option.value === selectedId)
                updateRow(index, {
                  [idField]: selectedId,
                  ...(field.productNameField && product ? { [field.productNameField]: product.label } : {}),
                })
              }}
              options={options}
              searchable
              selectedValue={productId || null}
            />
            {field.productNameField ? (
              <View style={styles.productQuantity}>
                <Text style={styles.label}>Nombre del componente</Text>
                <AppTextInput
                  onChangeText={(name) => updateRow(index, { [field.productNameField as string]: name })}
                  placeholder="Nombre del componente"
                  value={String(row[field.productNameField] ?? "")}
                />
              </View>
            ) : null}
            <View style={styles.productQuantity}>
              <Text style={styles.label}>Cantidad</Text>
              <AppTextInput
                keyboardType="number-pad"
                onChangeText={(quantity) => updateRow(index, { quantity: quantity ? Number(quantity) : 0 })}
                value={String(row.quantity ?? 1)}
              />
            </View>
            <AppButton
              onPress={() => updateRows(rows.filter((_, rowIndex) => rowIndex !== index))}
              size="compact"
              variant="secondary"
            >
              <Text style={styles.removeProductLabel}>Quitar producto</Text>
            </AppButton>
          </View>
        )
      })}
      <AppButton
        onPress={() => updateRows([...rows, { [idField]: "", quantity: 1, ...(field.productNameField ? { [field.productNameField]: "" } : {}) }])}
        variant="secondary"
      >
        <Text style={styles.addProductLabel}>Agregar producto</Text>
      </AppButton>
    </View>
  )
}