import ExpoDateTimePicker from "@expo/ui/community/datetime-picker"
import { useEffect, useMemo, useState } from "react"
import { Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet"
import { AppIconButton } from "../../components/app-icon-button"
import { AppSearchInput } from "../../components/app-search-input"
import { AppSelect } from "../../components/app-select"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { useTheme, useThemeStyles } from "../../theme-provider"
import type {
  MobileBranch,
  MobileProduct,
  MobilePurchase,
  MobilePurchaseInput,
  MobileSupplier,
} from "../../types/mobile"
import { getPurchaseBranchProduct } from "./purchase-view-model"

type PurchaseDraftItem = {
  productId: string
  productName: string
  quantity: number
  price: number
}

type ProductSearchState = {
  key: string
  products: MobileProduct[]
  error: string | null
  loading: boolean
}

type PurchaseFormSheetProps = {
  branches: MobileBranch[]
  defaultBranchId: string | null
  onClose: () => void
  onSave: (purchaseId: string | null, input: MobilePurchaseInput) => Promise<void>
  searchProducts: (search: string, branchId: string, supplierId: string) => Promise<MobileProduct[]>
  suppliers: MobileSupplier[]
  visible: boolean
  purchase?: MobilePurchase | null
}

export function PurchaseFormSheet({
  branches,
  defaultBranchId,
  onClose,
  onSave,
  searchProducts,
  suppliers,
  visible,
  purchase,
}: PurchaseFormSheetProps) {
  const styles = useThemeStyles(createStyles)
  const { colors } = useTheme()
  const { showToast } = useAppToast()
  const [branchId, setBranchId] = useState(purchase?.branchId ?? defaultBranchId ?? branches[0]?.id ?? "")
  const [supplierId, setSupplierId] = useState(purchase?.supplierId ?? "")
  const [date, setDate] = useState(purchase ? getDateKey(purchase.date) : todayDateKey())
  const [notes, setNotes] = useState(purchase?.notes ?? "")
  const [paymentMethod, setPaymentMethod] = useState<MobilePurchaseInput["paymentMethod"]>(isPaymentMethod(purchase?.paymentMethod) ? purchase.paymentMethod : "efectivo")
  const [items, setItems] = useState<PurchaseDraftItem[]>(() => purchase?.items.map((item) => ({
    productId: item.productId,
    productName: item.productName || item.product?.name || "Producto",
    quantity: Number(item.quantity) || 1,
    price: Number(item.price) || 0,
  })) ?? [])
  const [productSearch, setProductSearch] = useState("")
  const [productSearchState, setProductSearchState] = useState<ProductSearchState | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showDatePicker, setShowDatePicker] = useState(false)

  const searchKey = JSON.stringify([visible, branchId, supplierId, productSearch.trim()])
  const currentSearchState = productSearchState?.key === searchKey ? productSearchState : null
  const availableProducts = currentSearchState?.products ?? []
  const productSearchError = currentSearchState?.error ?? null
  const isLoadingProducts = Boolean(visible && branchId && supplierId && (!currentSearchState || currentSearchState.loading))

  useEffect(() => {
    if (!visible || !branchId || !supplierId) return

    let active = true
    const timeout = setTimeout(() => {
      setProductSearchState({ key: searchKey, products: [], error: null, loading: true })
      void searchProducts(productSearch.trim(), branchId, supplierId)
        .then((products) => {
          if (active) setProductSearchState({ key: searchKey, products, error: null, loading: false })
        })
        .catch((error: unknown) => {
          if (active) {
            setProductSearchState({
              key: searchKey,
              products: [],
              error: error instanceof Error ? error.message : "No se pudieron buscar productos.",
              loading: false,
            })
          }
        })
    }, productSearch.trim() ? 250 : 0)

    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [branchId, productSearch, searchKey, searchProducts, supplierId, visible])

  const subtotal = useMemo(() => roundMoney(items.reduce((sum, item) => sum + item.quantity * item.price, 0)), [items])
  const branchOptions = branches
    .filter((branch) => branch.active !== false)
    .map((branch) => ({ value: branch.id, label: branch.name }))
  const supplierOptions = [
    { value: "", label: "Seleccionar proveedor" },
    ...suppliers.filter((supplier) => supplier.active).map((supplier) => ({
      value: supplier.id,
      label: supplier.company ? `${supplier.name} · ${supplier.company}` : supplier.name,
    })),
  ]
  const paymentOptions = [
    { value: "efectivo", label: "Efectivo" },
    { value: "transferencia", label: "Transferencia" },
    { value: "qr", label: "QR" },
  ]

  function addProduct(product: MobileProduct) {
    const branchProduct = getPurchaseBranchProduct(product, branchId)
    if (!branchProduct) {
      showToast(`“${product.name}” no está registrado en esta sucursal.`, "error")
      return
    }

    if (items.some((item) => item.productId === branchProduct.id)) {
      showToast("Ese producto ya está agregado a la compra.", "info")
      return
    }

    setItems((current) => [...current, {
      productId: branchProduct.id,
      productName: product.name,
      quantity: 1,
      price: Number(branchProduct.purchasePrice ?? product.purchasePrice ?? 0),
    }])
    setProductSearch("")
  }

  function updateItem(index: number, patch: Partial<PurchaseDraftItem>) {
    setItems((current) => current.map((item, currentIndex) => currentIndex === index
      ? { ...item, ...patch }
      : item))
  }

  async function submit() {
    setFormError(null)
    if (!branchId) return setFormError("Selecciona la sucursal de la compra.")
    if (!supplierId) return setFormError("Selecciona un proveedor.")
    if (!items.length) return setFormError("Agrega al menos un producto.")
    if (items.some((item) => !item.productId || item.quantity <= 0 || item.price <= 0)) {
      return setFormError("Revisa las cantidades y asegúrate de que cada precio sea mayor a cero.")
    }

    const parsedDate = new Date(`${date}T12:00:00`)
    if (!date || Number.isNaN(parsedDate.getTime())) return setFormError("Ingresa una fecha válida.")

    const input: MobilePurchaseInput = {
      date: parsedDate.toISOString(),
      supplierId,
      buyerUserId: purchase?.buyerUserId ?? "",
      branchId,
      items: items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        price: roundMoney(item.price),
        subtotal: roundMoney(item.quantity * item.price),
      })),
      subtotal,
      tax: 0,
      total: subtotal,
      paymentMethod,
      notes: notes.trim() || null,
      status: "borrador",
    }

    setIsSaving(true)
    try {
      await onSave(purchase?.id ?? null, input)
      showToast(purchase ? "Compra actualizada." : "Compra registrada.", "success")
      onClose()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No se pudo guardar la compra.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AppFormSheet
      closeDisabled={isSaving}
      footer={(
        <AppFormActions
          cancelDisabled={isSaving}
          onCancel={onClose}
          onSubmit={() => void submit()}
          submitLabel={purchase ? "Guardar cambios" : "Registrar compra"}
          submitting={isSaving}
        />
      )}
      onClose={onClose}
      subtitle={purchase ? "Actualiza los datos de esta compra." : "Registra proveedor, sucursal y productos adquiridos."}
      title={purchase ? "Editar compra" : "Nueva compra"}
      visible={visible}
    >
      <View style={styles.fields}>
        <View style={styles.field}>
          <Text style={styles.label}>Fecha de compra</Text>
          {Platform.OS === "web" ? (
            <AppTextInput
              accessibilityLabel="Fecha de compra, formato año mes día"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              onChangeText={setDate}
              placeholder="AAAA-MM-DD"
              value={date}
            />
          ) : (
            <Pressable
              accessibilityLabel={`Seleccionar fecha de compra, ${date}`}
              accessibilityRole="button"
              accessibilityState={{ expanded: showDatePicker }}
              onPress={() => setShowDatePicker((current) => !current)}
              style={styles.dateButton}
            >
              <Text style={styles.dateValue}>{formatDate(date)}</Text>
            </Pressable>
          )}
          {showDatePicker && Platform.OS !== "web" ? (
            <View style={styles.datePicker}>
              <ExpoDateTimePicker
                accentColor={colors.accent}
                display={Platform.OS === "ios" ? "spinner" : undefined}
                mode="date"
                onDismiss={() => setShowDatePicker(false)}
                onValueChange={(_, selectedDate) => setDate(getDateKey(selectedDate.toISOString()))}
                presentation={Platform.OS === "android" ? "dialog" : "inline"}
                value={dateToPickerValue(date)}
              />
              {Platform.OS === "ios" ? (
                <AppButton onPress={() => setShowDatePicker(false)} size="compact" variant="secondary">
                  <Text style={styles.doneLabel}>Listo</Text>
                </AppButton>
              ) : null}
            </View>
          ) : null}
        </View>

        {purchase ? (
          <View style={styles.field}>
            <Text style={styles.label}>Sucursal</Text>
            <Text style={styles.readOnlyValue}>{branches.find((branch) => branch.id === branchId)?.name ?? purchase.branch?.name ?? "Sucursal"}</Text>
          </View>
        ) : (
          <View style={styles.field}>
            <Text style={styles.label}>Sucursal *</Text>
            <AppSelect
              label="Sucursal"
              onSelect={(nextBranchId) => {
                if (nextBranchId !== branchId && items.length) {
                  setItems([])
                  showToast("Se limpiaron los productos al cambiar de sucursal.", "info")
                }
                setBranchId(nextBranchId)
              }}
              options={branchOptions}
              selectedValue={branchId || null}
            />
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Proveedor *</Text>
          <AppSelect label="Proveedor" onSelect={setSupplierId} options={supplierOptions} selectedValue={supplierId} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Buscar productos</Text>
          <AppSearchInput
            accessibilityLabel="Buscar productos del proveedor"
            editable={Boolean(branchId && supplierId)}
            onChangeText={setProductSearch}
            placeholder={supplierId ? "Nombre, modelo o código" : "Selecciona primero un proveedor"}
            value={productSearch}
          />
          {isLoadingProducts ? <Text style={styles.helper}>Buscando productos…</Text> : null}
          {productSearchError ? <Text style={styles.error}>{productSearchError}</Text> : null}
          {!supplierId ? <Text style={styles.helper}>La lista muestra productos asociados al proveedor elegido.</Text> : null}
          {supplierId && availableProducts.length ? (
            <View style={styles.productResults}>
              {availableProducts.slice(0, 8).map((product) => {
                const branchProduct = getPurchaseBranchProduct(product, branchId)
                const alreadyAdded = items.some((item) => item.productId === branchProduct?.id)
                return (
                  <Pressable
                    accessibilityLabel={`Agregar ${product.name}`}
                    accessibilityRole="button"
                    disabled={!branchProduct || alreadyAdded}
                    key={product.id}
                    onPress={() => addProduct(product)}
                    style={[styles.productResult, (!branchProduct || alreadyAdded) && styles.productResultDisabled]}
                  >
                    <View style={styles.productResultCopy}>
                      <Text numberOfLines={1} style={styles.productName}>{product.name}</Text>
                      <Text numberOfLines={1} style={styles.productDescription}>
                        {product.model || product.code || (branchProduct ? "Disponible en la sucursal" : "No registrado en esta sucursal")}
                      </Text>
                    </View>
                    <Text style={styles.addLabel}>{alreadyAdded ? "Agregado" : branchProduct ? "+" : "—"}</Text>
                  </Pressable>
                )
              })}
            </View>
          ) : null}
          {supplierId && !isLoadingProducts && !productSearchError && availableProducts.length === 0 ? (
            <Text style={styles.helper}>No se encontraron productos para este proveedor.</Text>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Productos de la compra</Text>
          {items.length ? items.map((item, index) => (
            <View key={`${item.productId}-${index}`} style={styles.itemCard}>
              <View style={styles.itemHeading}>
                <Text numberOfLines={2} style={styles.productName}>{item.productName}</Text>
                <AppIconButton
                  accessibilityLabel={`Quitar ${item.productName}`}
                  iconName={{ ios: "trash", android: "delete", web: "delete" }}
                  onPress={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  tone="danger"
                />
              </View>
              <View style={styles.itemInputs}>
                <View style={styles.itemInput}>
                  <Text style={styles.inputLabel}>Cantidad</Text>
                  <AppTextInput
                    accessibilityLabel={`Cantidad de ${item.productName}`}
                    keyboardType="number-pad"
                    onChangeText={(value) => updateItem(index, { quantity: Math.max(0, Math.floor(Number(value) || 0)) })}
                    value={String(item.quantity)}
                  />
                </View>
                <View style={styles.itemInput}>
                  <Text style={styles.inputLabel}>Precio unitario</Text>
                  <AppTextInput
                    accessibilityLabel={`Precio de compra de ${item.productName}`}
                    keyboardType="decimal-pad"
                    onChangeText={(value) => updateItem(index, { price: Math.max(0, parseDecimal(value)) })}
                    value={String(item.price)}
                  />
                </View>
              </View>
              <Text style={styles.itemSubtotal}>Subtotal: {formatCurrency(item.quantity * item.price)}</Text>
            </View>
          )) : (
            <Text style={styles.helper}>Aún no agregaste productos.</Text>
          )}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Forma de pago</Text>
          <AppSelect
            label="Forma de pago"
            onSelect={(value) => setPaymentMethod(value as MobilePurchaseInput["paymentMethod"])}
            options={paymentOptions}
            selectedValue={paymentMethod}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Notas</Text>
          <AppTextInput
            accessibilityLabel="Notas de la compra"
            multiline
            onChangeText={setNotes}
            placeholder="Notas adicionales"
            textAlignVertical="top"
            value={notes}
          />
        </View>

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total de la compra</Text>
          <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
          <Text style={styles.helper}>El registro conserva el estado y los efectos de inventario definidos por el backend.</Text>
        </View>
        {formError ? <Text accessibilityRole="alert" style={styles.error}>{formError}</Text> : null}
      </View>
    </AppFormSheet>
  )
}

function todayDateKey() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(new Date())
}

function getDateKey(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? todayDateKey()
    : new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(parsed)
}

function dateToPickerValue(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day, 12)
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return value
  return new Intl.DateTimeFormat("es-BO", { day: "2-digit", month: "long", year: "numeric" })
    .format(new Date(year, month - 1, day, 12))
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(value)
}

function parseDecimal(value: string) {
  return Number(value.replace(",", "."))
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function isPaymentMethod(value: string | undefined): value is MobilePurchaseInput["paymentMethod"] {
  return value === "efectivo" || value === "transferencia" || value === "qr"
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    fields: { gap: 16 },
    field: { gap: 8 },
    label: { color: colors.text, fontSize: 13, fontWeight: "600" },
    dateButton: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, justifyContent: "center", minHeight: 50, paddingHorizontal: 14 },
    dateValue: { color: colors.text, fontSize: 14 },
    datePicker: { alignItems: "flex-end", gap: 8 },
    doneLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    readOnlyValue: { color: colors.muted, fontSize: 13, paddingVertical: 8 },
    helper: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    productResults: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, maxHeight: 240, overflow: "hidden" },
    productResult: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 10, justifyContent: "space-between", minHeight: 54, paddingHorizontal: 12, paddingVertical: 8 },
    productResultDisabled: { opacity: 0.48 },
    productResultCopy: { flex: 1, gap: 3, minWidth: 0 },
    productName: { color: colors.text, flex: 1, fontSize: 13, fontWeight: "600" },
    productDescription: { color: colors.muted, fontSize: 11 },
    addLabel: { color: colors.accentInk, fontSize: 13, fontWeight: "700" },
    itemCard: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 10, padding: 12 },
    itemHeading: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "space-between" },
    itemInputs: { flexDirection: "row", gap: 10 },
    itemInput: { flex: 1, gap: 6 },
    inputLabel: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    itemSubtotal: { color: colors.text, fontSize: 12, fontWeight: "600", textAlign: "right" },
    totalCard: { backgroundColor: colors.accentSurface, borderRadius: 14, gap: 5, padding: 14 },
    totalLabel: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    totalValue: { color: colors.accentInk, fontSize: 22, fontWeight: "700" },
  })
}