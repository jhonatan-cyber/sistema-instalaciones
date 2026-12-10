import { useMemo, useState } from "react"
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import * as ImagePicker from "expo-image-picker"
import { AppButton } from "../../components/app-button"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet"
import { AppSelect } from "../../components/app-select"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type {
  MobileCategory,
  MobileCategorySummary,
  MobileProduct,
  MobileProductFeaturesResponse,
  MobileProductFormOptions,
  MobileProductImageSuggestion,
  MobileProductInput,
  MobileProductSuggestionInput,
} from "../../types/mobile"
import { calculateCustomerPrice, getProductCategoryInput, getProductCategorySelection, mergeProductPhotos } from "./product-create-view-model"

const MAX_PRODUCT_PHOTOS = 6

type ProductDraft = {
  code: string
  name: string
  categoryId: string
  subcategoryId: string
  brandId: string
  model: string
  purchasePrice: string
  installerPrice: string
  minimumStock: string
  supplierId: string
  description: string[]
  photos: string[]
}

export function ProductCreateSheet({
  categories,
  formOptions,
  isLoadingOptions,
  optionsError,
  product,
  selectedCategory,
  onLoadOptions,
  onClose,
  onSubmit,
  onUploadPhoto,
  onSuggestFeatures,
  onSuggestImages,
}: {
  categories: MobileCategory[]
  formOptions: MobileProductFormOptions | null
  isLoadingOptions: boolean
  optionsError: string | null
  product?: MobileProduct
  selectedCategory: MobileCategorySummary | null
  onLoadOptions: () => void
  onClose: () => void
  onSubmit: (input: MobileProductInput) => Promise<void>
  onUploadPhoto: (asset: ImagePicker.ImagePickerAsset) => Promise<string>
  onSuggestFeatures: (input: MobileProductSuggestionInput) => Promise<MobileProductFeaturesResponse>
  onSuggestImages: (input: MobileProductSuggestionInput) => Promise<{ suggestions: MobileProductImageSuggestion[] }>
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const { showToast } = useAppToast()
  const categorySelection = useMemo(
    () => getProductCategorySelection(categories, selectedCategory, product),
    [categories, product, selectedCategory],
  )
  const [draft, setDraft] = useState<ProductDraft>(() => ({
    code: product?.code ?? "",
    name: product?.name ?? "",
    categoryId: categorySelection.category?.id ?? "",
    subcategoryId: categorySelection.subcategoryId,
    brandId: product?.brandId
      ?? (typeof product?.brand === "object" ? product.brand?.id : null)
      ?? (product?.brand ? "__current_brand__" : ""),
    model: product?.model ?? "",
    purchasePrice: product?.purchasePrice == null ? "" : String(product.purchasePrice),
    installerPrice: product?.salePrice == null ? "" : String(product.salePrice),
    minimumStock: product?.minimumStock == null ? "0" : String(product.minimumStock),
    supplierId: product?.supplierId ?? (typeof product?.supplier === "object" ? product.supplier?.id ?? "" : ""),
    description: product?.description?.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) ?? [],
    photos: mergeProductPhotos([product?.photo], product?.photos ?? []),
  }))
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false)
  const [isSuggestingFeatures, setIsSuggestingFeatures] = useState(false)
  const [isSuggestingImages, setIsSuggestingImages] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [imageSuggestions, setImageSuggestions] = useState<MobileProductImageSuggestion[]>([])
  const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(() => new Set())
  const category = categories.find(({ id }) => id === draft.categoryId) ?? null
  const subcategoryOptions = useMemo(() => [
    { value: "", label: "Sin subcategoría" },
    ...(category?.children ?? [])
      .filter((subcategory) => subcategory.active || subcategory.id === draft.subcategoryId)
      .map((subcategory) => ({ value: subcategory.id, label: subcategory.name })),
  ], [category, draft.subcategoryId])
  const brandOptions = (formOptions?.brands ?? []).map((brand) => ({ value: brand.id, label: brand.name }))
  if (draft.brandId && !brandOptions.some(({ value }) => value === draft.brandId)) {
    const currentName = typeof product?.brand === "object" ? product.brand?.name : product?.brand
    brandOptions.unshift({ value: draft.brandId, label: currentName || "Marca actual" })
  }
  brandOptions.unshift({ value: "", label: "Sin marca" })
  const supplierOptions = (formOptions?.suppliers ?? []).map((supplier) => ({ value: supplier.id, label: supplier.name }))
  if (draft.supplierId && !supplierOptions.some(({ value }) => value === draft.supplierId)) {
    const currentName = typeof product?.supplier === "object" ? product?.supplier?.name : product?.supplier
    supplierOptions.unshift({ value: draft.supplierId, label: currentName || "Proveedor actual" })
  }
  supplierOptions.unshift({ value: "", label: "Sin proveedor" })
  const installerPrice = parseNumber(draft.installerPrice)
  const customerPrice = formOptions && installerPrice != null
    ? calculateCustomerPrice(installerPrice, formOptions.customerPriceMultiplier)
    : null
  const selectedBrandName = draft.brandId
    ? draft.brandId === "__current_brand__"
      ? typeof product?.brand === "string" ? product.brand : product?.brand?.name ?? null
      : brandOptions.find(({ value }) => value === draft.brandId)?.label ?? null
    : null
  const canUseAi = draft.name.trim().length >= 2 && !isSaving
  const isBusy = isSaving || isUploadingPhotos || isSuggestingFeatures || isSuggestingImages

  function getSuggestionInput(): MobileProductSuggestionInput {
    return {
      name: draft.name.trim(),
      brandName: selectedBrandName ?? (typeof product?.brand === "string" ? product.brand : product?.brand?.name) ?? null,
      model: draft.model.trim() || null,
      categoryName: category
        ? [category.name, category.children?.find(({ id }) => id === draft.subcategoryId)?.name].filter(Boolean).join(" · ")
        : null,
      description: draft.description.join("\n").trim() || null,
    }
  }

  async function saveProduct() {
    const name = draft.name.trim()
    const purchasePrice = draft.purchasePrice.trim() ? parseNumber(draft.purchasePrice) : 0
    const minimumStock = draft.minimumStock.trim() ? Number(draft.minimumStock.trim()) : 0

    if (!draft.code.trim() && product?.code) {
      setFormError("El código del producto es obligatorio.")
      return
    }
    if (name.length < 3) {
      setFormError("El nombre debe tener al menos 3 caracteres.")
      return
    }
    if (!category) {
      setFormError("No se encontró la categoría actual.")
      return
    }
    if (!formOptions) {
      setFormError("Carga las opciones del formulario antes de guardar.")
      return
    }
    if (!product && (purchasePrice == null || purchasePrice < 0)) {
      setFormError("Ingresa un precio de compra válido, igual o mayor a cero.")
      return
    }
    if (installerPrice == null) {
      setFormError("Ingresa un precio instalador mayor a cero.")
      return
    }
    if (!Number.isInteger(minimumStock) || minimumStock < 0) {
      setFormError("El stock mínimo debe ser un número entero igual o mayor a cero.")
      return
    }

    setIsSaving(true)
    setFormError(null)
    try {
      const photos = mergeProductPhotos(draft.photos)
      const input: MobileProductInput = {
        code: draft.code.trim() || undefined,
        name,
        ...getProductCategoryInput(category.id, draft.subcategoryId),
        brandId: draft.brandId && draft.brandId !== "__current_brand__" ? draft.brandId : null,
        brand: selectedBrandName,
        model: draft.model.trim() || null,
        ...(!product ? { purchasePrice: purchasePrice ?? 0 } : {}),
        salePrice: installerPrice,
        minimumStock,
        supplierId: draft.supplierId || null,
        description: draft.description.join("\n").trim() || null,
        unit: product?.unit ?? "unidad",
        photo: photos[0] ?? null,
        photos,
      }
      await onSubmit(input)
      showToast(product ? "Producto actualizado correctamente." : "Producto creado correctamente.", "success")
      onClose()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : `No se pudo ${product ? "actualizar" : "crear"} el producto.`)
    } finally {
      setIsSaving(false)
    }
  }

  async function pickProductPhotos() {
    setImageError(null)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        allowsMultipleSelection: true,
        mediaTypes: ["images"],
        quality: 0.85,
        selectionLimit: MAX_PRODUCT_PHOTOS - draft.photos.length,
      })
      if (result.canceled || result.assets.length === 0) return

      setIsUploadingPhotos(true)
      for (const asset of result.assets) {
        const path = await onUploadPhoto(asset)
        setDraft((current) => ({
          ...current,
          photos: mergeProductPhotos(current.photos, [path]).slice(0, MAX_PRODUCT_PHOTOS),
        }))
      }
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "No se pudieron subir las imágenes seleccionadas.")
    } finally {
      setIsUploadingPhotos(false)
    }
  }

  async function generateFeatures() {
    if (!canUseAi) return
    setFormError(null)
    setIsSuggestingFeatures(true)
    try {
      const result = await onSuggestFeatures(getSuggestionInput())
      const features = Array.isArray(result.features)
        ? result.features.map((feature) => feature.trim()).filter(Boolean)
        : []
      if (features.length === 0) throw new Error("La IA no devolvió características. Intenta de nuevo.")
      setDraft((current) => ({ ...current, description: features }))
      showToast(`Se generaron ${features.length} ${features.length === 1 ? "característica" : "características"} correctamente.`, "success")
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudieron generar las características."
      showToast(message, "error")
    } finally {
      setIsSuggestingFeatures(false)
    }
  }

  async function suggestImages() {
    if (!canUseAi) return
    setImageError(null)
    setIsSuggestingImages(true)
    setSelectedImageIds(new Set())
    try {
      const result = await onSuggestImages(getSuggestionInput())
      setImageSuggestions(result.suggestions)
      if (result.suggestions.length === 0) setImageError("No encontramos sugerencias de imágenes para estos datos.")
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "No se pudieron sugerir imágenes.")
    } finally {
      setIsSuggestingImages(false)
    }
  }

  function toggleSuggestedImage(suggestion: MobileProductImageSuggestion) {
    setSelectedImageIds((current) => {
      const updated = new Set(current)
      if (updated.has(suggestion.id)) {
        updated.delete(suggestion.id)
      } else if (draft.photos.length + updated.size < MAX_PRODUCT_PHOTOS) {
        updated.add(suggestion.id)
      } else {
        setImageError(`Puedes agregar hasta ${MAX_PRODUCT_PHOTOS} imágenes.`)
      }
      return updated
    })
  }

  function addSuggestedImages() {
    const selectedPhotos = imageSuggestions
      .filter(({ id }) => selectedImageIds.has(id))
      .map(({ imageUrl }) => imageUrl)
    setDraft((current) => ({
      ...current,
      photos: mergeProductPhotos(current.photos, selectedPhotos).slice(0, MAX_PRODUCT_PHOTOS),
    }))
    setSelectedImageIds(new Set())
    setImageSuggestions([])
    setImageError(null)
  }

  return (
    <AppFormSheet
      closeDisabled={isBusy}
      footer={(
        <AppFormActions
          cancelDisabled={isBusy}
          onCancel={onClose}
          onSubmit={() => void saveProduct()}
          submitDisabled={!category || !formOptions || isLoadingOptions || isBusy}
          submitLabel={`${product ? "Guardar" : "Crear"} producto`}
          submitting={isSaving}
        />
      )}
      onClose={onClose}
      subtitle={product ? "Actualiza los datos del producto." : "Completa los datos para añadirlo al inventario."}
      title={product ? "Editar producto" : "Nuevo producto"}
      visible
    >
      {isLoadingOptions ? <Text style={styles.helperText}>Cargando marcas, proveedores y configuración de precios…</Text> : null}
      {optionsError ? (
        <View style={styles.errorBlock}>
          <Text style={styles.errorMessage}>{optionsError}</Text>
          <AppButton onPress={onLoadOptions} size="compact" variant="secondary">
            <Text style={styles.secondaryButtonLabel}>Reintentar carga de opciones</Text>
          </AppButton>
        </View>
      ) : null}
      <Text style={styles.inputLabel}>Código</Text>
      <AppTextInput
        accessibilityLabel="Código del producto"
        autoCapitalize="characters"
        maxLength={80}
        onChangeText={(code) => setDraft((current) => ({ ...current, code }))}
        placeholder="Ej. CAM-001"
        returnKeyType="next"
        value={draft.code}
      />
      {!product ? <Text style={styles.helperText}>Si lo dejas vacío, el sistema generará un código.</Text> : null}
      <Text style={styles.inputLabel}>Nombre</Text>
      <AppTextInput
        accessibilityLabel="Nombre del producto"
        autoCapitalize="sentences"
        maxLength={120}
        onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
        placeholder="Ej. Cámara analógica"
        returnKeyType="next"
        value={draft.name}
      />
      <Text style={styles.inputLabel}>Categoría</Text>
      <AppTextInput
        accessibilityLabel="Categoría del producto, solo lectura"
        editable={false}
        value={category?.name ?? "Categoría no disponible"}
      />
      <Text style={styles.inputLabel}>Subcategoría</Text>
      <AppSelect
        accessibilityLabel="Subcategoría del producto"
        label="Subcategoría"
        onSelect={(subcategoryId) => setDraft((current) => ({ ...current, subcategoryId }))}
        options={subcategoryOptions}
        selectedValue={draft.subcategoryId}
        showLabel={false}
      />
      <Text style={styles.inputLabel}>Marca</Text>
      <AppSelect
        accessibilityLabel="Marca del producto"
        label="Marca"
        onSelect={(brandId) => setDraft((current) => ({ ...current, brandId }))}
        options={brandOptions}
        selectedValue={draft.brandId}
        showLabel={false}
      />
      <Text style={styles.inputLabel}>Modelo</Text>
      <AppTextInput
        accessibilityLabel="Modelo del producto"
        autoCapitalize="characters"
        maxLength={100}
        onChangeText={(model) => setDraft((current) => ({ ...current, model }))}
        placeholder="Modelo"
        returnKeyType="next"
        value={draft.model}
      />
      {!product ? (
        <>
          <Text style={styles.inputLabel}>Precio de compra</Text>
          <AppTextInput
            accessibilityLabel="Precio de compra"
            keyboardType="decimal-pad"
            maxLength={14}
            onChangeText={(purchasePrice) => setDraft((current) => ({ ...current, purchasePrice }))}
            placeholder="0,00"
            value={draft.purchasePrice}
          />
        </>
      ) : null}
      <Text style={styles.inputLabel}>Precio instalador</Text>
      <AppTextInput
        accessibilityLabel="Precio instalador"
        keyboardType="decimal-pad"
        maxLength={14}
        onChangeText={(installerPrice) => setDraft((current) => ({ ...current, installerPrice }))}
        placeholder="0,00"
        value={draft.installerPrice}
      />
      <Text style={styles.inputLabel}>Precio cliente</Text>
      <AppTextInput
        accessibilityLabel="Precio cliente calculado"
        editable={false}
        value={customerPrice == null
          ? "Se calcula al ingresar el precio instalador"
          : `Bs ${customerPrice.toFixed(2)} · factor ${formOptions?.customerPriceMultiplier ?? 1.2}`}
      />
      <Text style={styles.inputLabel}>Stock mínimo</Text>
      <AppTextInput
        accessibilityLabel="Stock mínimo"
        keyboardType="number-pad"
        maxLength={10}
        onChangeText={(minimumStock) => setDraft((current) => ({ ...current, minimumStock }))}
        placeholder="0"
        value={draft.minimumStock}
      />
      <Text style={styles.inputLabel}>Proveedor</Text>
      <AppSelect
        accessibilityLabel="Proveedor del producto"
        label="Proveedor"
        onSelect={(supplierId) => setDraft((current) => ({ ...current, supplierId }))}
        options={supplierOptions}
        selectedValue={draft.supplierId}
        showLabel={false}
      />
      <Text style={styles.inputLabel}>Descripción</Text>
      <View style={styles.descriptionList}>
        {draft.description.map((feature, index) => (
          <View key={`description-${index}`} style={styles.descriptionRow}>
            <Text style={styles.descriptionBullet} accessibilityElementsHidden importantForAccessibility="no">•</Text>
            <TextInput
              accessibilityLabel={`Característica ${index + 1}`}
              placeholderTextColor={colors.muted}
              onChangeText={(value) => setDraft((current) => ({
                ...current,
                description: current.description.map((item, itemIndex) => itemIndex === index ? value : item),
              }))}
              placeholder={`Característica ${index + 1}`}
              style={styles.descriptionFeatureInput}
              value={feature}
            />
            <Pressable
              accessibilityLabel={`Eliminar característica ${index + 1}`}
              accessibilityRole="button"
              disabled={isBusy}
              onPress={() => setDraft((current) => ({
                ...current,
                description: current.description.filter((_, itemIndex) => itemIndex !== index),
              }))}
              style={styles.removeFeature}
            >
              <Text style={styles.removeFeatureLabel}>×</Text>
            </Pressable>
          </View>
        ))}
        <AppButton
          disabled={isBusy}
          onPress={() => setDraft((current) => ({ ...current, description: [...current.description, ""] }))}
          style={styles.addDescriptionButton}
          variant="secondary"
        >
          <Text style={styles.secondaryButtonLabel}>＋ Agregar característica</Text>
        </AppButton>
      </View>
      <AppButton
        disabled={!canUseAi || isSuggestingFeatures || isUploadingPhotos || isSuggestingImages}
        onPress={() => void generateFeatures()}
        style={styles.descriptionAiButton}
        variant="secondary"
      >
        <Text style={styles.secondaryButtonLabel}>{isSuggestingFeatures ? "Generando características…" : "Generar características con IA"}</Text>
      </AppButton>
      <Text style={styles.helperText}>Las características se agregarán una por línea; verifica el contenido antes de guardar.</Text>
      <Text style={styles.inputLabel}>Imágenes</Text>
      <View style={styles.imageActions}>
        <AppButton
          disabled={draft.photos.length >= MAX_PRODUCT_PHOTOS || isBusy}
          onPress={() => void pickProductPhotos()}
          style={styles.imageAction}
          variant="secondary"
        >
          <Text style={styles.secondaryButtonLabel}>{isUploadingPhotos ? "Subiendo…" : "Elegir fotos"}</Text>
        </AppButton>
        <AppButton
          disabled={!canUseAi || isBusy || draft.photos.length >= MAX_PRODUCT_PHOTOS}
          onPress={() => void suggestImages()}
          style={styles.imageAction}
          variant="secondary"
        >
          <Text style={styles.secondaryButtonLabel}>{isSuggestingImages ? "Buscando…" : "Sugerir con IA"}</Text>
        </AppButton>
      </View>
      {draft.photos.length > 0 ? (
        <ScrollView contentContainerStyle={styles.photoList} horizontal showsHorizontalScrollIndicator={false}>
          {draft.photos.map((uri, index) => (
            <View key={`${uri}-${index}`} style={styles.photoCard}>
              <Image accessibilityLabel={`Imagen ${index + 1} del producto`} resizeMode="cover" source={{ uri }} style={styles.productPhoto} />
              <Pressable
                accessibilityLabel={`Quitar imagen ${index + 1}`}
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => setDraft((current) => ({ ...current, photos: current.photos.filter((photo) => photo !== uri) }))}
                style={styles.removePhoto}
              >
                <Text style={styles.removePhotoLabel}>×</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}
      {imageSuggestions.length > 0 ? (
        <>
          <Text style={styles.helperText}>Selecciona imágenes para agregarlas (máximo {MAX_PRODUCT_PHOTOS} en total).</Text>
          <ScrollView contentContainerStyle={styles.suggestionList} horizontal showsHorizontalScrollIndicator={false}>
            {imageSuggestions.map((suggestion) => {
              const isSelected = selectedImageIds.has(suggestion.id)
              return (
                <Pressable
                  accessibilityLabel={`${isSelected ? "Quitar" : "Seleccionar"} imagen sugerida: ${suggestion.title}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  key={suggestion.id}
                  onPress={() => toggleSuggestedImage(suggestion)}
                  style={[styles.suggestionCard, isSelected && styles.suggestionCardSelected]}
                >
                  <Image accessibilityLabel={suggestion.title} resizeMode="cover" source={{ uri: suggestion.thumbnailUrl }} style={styles.suggestionPhoto} />
                  <Text numberOfLines={2} style={styles.suggestionTitle}>{suggestion.title}</Text>
                  <Text numberOfLines={1} style={styles.suggestionSource}>{suggestion.sourceDomain}</Text>
                  <Text style={styles.suggestionMatch}>{suggestion.matchLabel === "high" ? "Coincidencia alta" : suggestion.matchLabel === "medium" ? "Coincidencia media" : "Coincidencia baja"}</Text>
                </Pressable>
              )
            })}
          </ScrollView>
          <AppButton
            disabled={selectedImageIds.size === 0 || isBusy}
            onPress={addSuggestedImages}
            variant="secondary"
          >
            <Text style={styles.secondaryButtonLabel}>Agregar imágenes seleccionadas</Text>
          </AppButton>
          <Text style={styles.helperText}>Las imágenes sugeridas son externas; confirma que correspondan al producto antes de guardarlas.</Text>
        </>
      ) : null}
      {imageError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{imageError}</Text> : null}
      {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
    </AppFormSheet>
  )
}

function parseNumber(value: string): number | null {
  if (!value.trim()) return null
  const parsed = Number(value.trim().replace(",", "."))
  return Number.isFinite(parsed) ? parsed : null
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    inputLabel: { color: colors.text, fontSize: 12, fontWeight: "600", marginBottom: 7, marginTop: 12 },
    helperText: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 8 },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    errorBlock: { gap: 8, marginTop: 8 },
    errorMessage: { backgroundColor: colors.surfaceRaised, borderRadius: 10, color: colors.danger, fontSize: 12, lineHeight: 18, marginTop: 14, padding: 11 },
    descriptionList: { backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderRadius: 12, borderWidth: 1, gap: 8, padding: 10 },
    descriptionRow: { alignItems: "center", flexDirection: "row", gap: 8 },
    descriptionBullet: { color: colors.muted, fontSize: 16 },
    descriptionFeatureInput: { backgroundColor: "transparent", borderWidth: 0, color: colors.text, flex: 1, fontSize: 14, minHeight: 40, minWidth: 0, paddingHorizontal: 4, paddingVertical: 6 },
    removeFeature: { alignItems: "center", borderRadius: 18, height: 36, justifyContent: "center", width: 36 },
    removeFeatureLabel: { color: colors.muted, fontSize: 22, lineHeight: 26 },
    addDescriptionButton: { alignSelf: "flex-start", minHeight: 40, paddingHorizontal: 10 },
    descriptionAiButton: { marginTop: 8, width: "100%" },
    imageActions: { flexDirection: "row", gap: 8 },
    imageAction: { flex: 1, minWidth: 0 },
    photoList: { gap: 10, paddingVertical: 12 },
    photoCard: { borderRadius: 14, height: 98, overflow: "hidden", width: 98 },
    productPhoto: { backgroundColor: colors.surfaceRaised, height: "100%", width: "100%" },
    removePhoto: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.68)", borderRadius: 14, height: 28, justifyContent: "center", position: "absolute", right: 5, top: 5, width: 28 },
    removePhotoLabel: { color: "#FFFFFF", fontSize: 21, lineHeight: 23 },
    suggestionList: { gap: 10, paddingVertical: 12 },
    suggestionCard: { backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderRadius: 12, borderWidth: 1, overflow: "hidden", paddingBottom: 8, width: 128 },
    suggestionCardSelected: { borderColor: colors.accent, borderWidth: 2 },
    suggestionPhoto: { backgroundColor: colors.surface, height: 104, width: "100%" },
    suggestionTitle: { color: colors.text, fontSize: 10, fontWeight: "600", lineHeight: 14, minHeight: 28, paddingHorizontal: 8, paddingTop: 7 },
    suggestionSource: { color: colors.muted, fontSize: 9, paddingHorizontal: 8, paddingTop: 4 },
    suggestionMatch: { color: colors.accentInk, fontSize: 9, paddingHorizontal: 8, paddingTop: 4 },
  })
}