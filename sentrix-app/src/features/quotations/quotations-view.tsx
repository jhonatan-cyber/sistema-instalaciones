import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, type FlatListProps, type ScrollViewInstance } from "react-native"
import { RefreshControl } from "../../components/app-refresh-control"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "../../components/app-button"
import { AppChevron } from "../../components/app-chevron"
import { AppFab } from "../../components/app-fab"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppRecordActions } from "../../components/app-record-actions"
import { AppScrollRevealItem } from "../../components/app-scroll-reveal"
import { AppSearchInput } from "../../components/app-search-input"
import { AppSelect } from "../../components/app-select"
import { AppTextInput } from "../../components/app-text-input"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import { CashDateRangeSelector } from "../cash/cash-date-range-selector"
import { ConfirmActionDialog } from "../../components/confirm-action-dialog"
import { ScreenHeader } from "../../components/screen-header"
import { SkeletonList } from "../../components/skeleton-loader"
import type { MobileUser } from "../../auth/auth-provider"
import { getBranches, getClients, getProducts } from "../../lib/mobile-api"
import type {
  MobileBranch,
  MobileClient,
  MobileProduct,
  MobileQuotation,
  MobileQuotationInput,
} from "../../types/mobile"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { getNextQuotationProductPage, getQuotationProductOptions, quotationProductsPageSize } from "./quotation-products"
import {
  calculateQuotationStats,
  calculateQuotationTotals,
  filterQuotations,
  getEffectiveQuotationStatus,
  getQuotationWizardStepError,
  isQuotationDateBeforeToday,
  sanitizeQuotationNumberInput,
  type QuotationFilters,
  type QuotationEffectiveStatus,
} from "./quotation-view-model"

const quotationWizardSteps = ["Cliente", "Productos", "Resumen"] as const

export function QuotationsView({
  error,
  isLoading,
  isRefreshing,
  onConvert,
  onDelete,
  onRefresh,
  onSave,
  quotations,
  token,
  user,
}: {
  error: string | null
  isLoading: boolean
  isRefreshing: boolean
  onConvert: (quotation: MobileQuotation, branchId: string, paymentMethod: string) => Promise<void>
  onDelete: (quotationId: string) => Promise<void>
  onRefresh: () => void
  onSave: (quotationId: string | null, input: MobileQuotationInput) => Promise<void>
  quotations: MobileQuotation[]
  token: string | null
  user: MobileUser | null
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [filters, setFilters] = useState<QuotationFilters>({ search: "", status: "all", dateFrom: null, dateTo: null })
  const [clients, setClients] = useState<MobileClient[]>([])
  const [clientLoadError, setClientLoadError] = useState<string | null>(null)
  const [products, setProducts] = useState<MobileProduct[]>([])
  const [productPage, setProductPage] = useState(0)
  const [productTotalPages, setProductTotalPages] = useState(0)
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [productSearch, setProductSearch] = useState("")
  const [productLookupError, setProductLookupError] = useState<string | null>(null)
  const [productLoadMoreError, setProductLoadMoreError] = useState<string | null>(null)
  const [isSearchingProducts, setIsSearchingProducts] = useState(false)
  const [isLoadingMoreProducts, setIsLoadingMoreProducts] = useState(false)
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false)
  const [productPickerIndex, setProductPickerIndex] = useState<number | null>(null)
  const [isLoadingFormData, setIsLoadingFormData] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formStep, setFormStep] = useState(0)
  const formScrollRef = useRef<ScrollViewInstance | null>(null)
  const productRequestIdRef = useRef(0)
  const isLoadingMoreProductsRef = useRef(false)
  const [isManualClient, setIsManualClient] = useState(false)
  const [editingQuotation, setEditingQuotation] = useState<MobileQuotation | null>(null)
  const [draft, setDraft] = useState<QuotationDraft>(() => createDraft(null))
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [detailsQuotation, setDetailsQuotation] = useState<MobileQuotation | null>(null)
  const [quotationToDelete, setQuotationToDelete] = useState<MobileQuotation | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [quotationToConvert, setQuotationToConvert] = useState<MobileQuotation | null>(null)
  const [conversionBranchId, setConversionBranchId] = useState("")
  const [conversionPaymentMethod, setConversionPaymentMethod] = useState("efectivo")
  const [conversionError, setConversionError] = useState<string | null>(null)
  const [isLoadingConversionBranches, setIsLoadingConversionBranches] = useState(false)
  const [isConverting, setIsConverting] = useState(false)

  const isAdministrator = ["admin", "administrador"].includes(user?.role?.trim().toLocaleLowerCase() ?? "")
  const activeBranches = useMemo(() => branches.filter((branch) => branch.active !== false), [branches])
  const filteredQuotations = useMemo(
    () => filterQuotations(quotations, filters).sort((left, right) => getDateKey(right.date).localeCompare(getDateKey(left.date))),
    [filters, quotations],
  )
  const [visibleQuotationIds, setVisibleQuotationIds] = useState<Set<string>>(() => new Set())
  const viewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 5 }), [])
  const onViewableItemsChanged = useCallback<NonNullable<FlatListProps<MobileQuotation>["onViewableItemsChanged"]>>(
    ({ viewableItems }) => {
      setVisibleQuotationIds((current) => {
        const newlyVisibleIds = viewableItems.map(({ item }) => item.id).filter((id) => !current.has(id))
        return newlyVisibleIds.length ? new Set([...current, ...newlyVisibleIds]) : current
      })
    },
    [],
  )
  const stats = useMemo(() => calculateQuotationStats(filteredQuotations), [filteredQuotations])
  const productOptions = useMemo(() => getQuotationProductOptions(products), [products])
  const loadNextProductPage = useCallback(() => {
    if (!token || !isProductPickerOpen || isSearchingProducts || isLoadingMoreProductsRef.current) return
    const nextPage = getNextQuotationProductPage(productPage, productTotalPages)
    if (nextPage === null) return

    const requestId = productRequestIdRef.current
    const search = productSearch.trim()
    isLoadingMoreProductsRef.current = true
    setIsLoadingMoreProducts(true)
    setProductLoadMoreError(null)

    void getProducts(token, { ...(search ? { search } : {}), limit: quotationProductsPageSize, page: nextPage })
      .then((response) => {
        if (requestId !== productRequestIdRef.current) return
        setProducts((current) => [...current, ...response.data])
        setProductPage(nextPage)
        setProductTotalPages(response.pagination.totalPages)
      })
      .catch(() => {
        if (requestId === productRequestIdRef.current) setProductLoadMoreError("No se pudieron cargar más productos.")
      })
      .finally(() => {
        if (requestId !== productRequestIdRef.current) return
        isLoadingMoreProductsRef.current = false
        setIsLoadingMoreProducts(false)
      })
  }, [isProductPickerOpen, isSearchingProducts, productPage, productSearch, productTotalPages, token])
  const totals = useMemo(
    () => calculateQuotationTotals(
      draft.items.map((item) => ({ quantity: parseNumber(item.quantity), price: parseNumber(item.price) })),
      {
        discount: parseNumber(draft.discount),
        shippingCost: parseNumber(draft.shippingCost),
        installationCost: parseNumber(draft.installationCost),
        iva: parseNumber(draft.iva),
      },
    ),
    [draft],
  )
  const conversionTotals = quotationToConvert
    ? calculateQuotationTotals(
        quotationToConvert.items.map((item) => ({ quantity: item.quantity, price: item.price })),
        {
          discount: quotationToConvert.discount,
          shippingCost: 0,
          installationCost: 0,
          iva: quotationToConvert.iva,
        },
      )
    : null

  useEffect(() => {
    if (isFormOpen) formScrollRef.current?.scrollTo({ y: 0, animated: false })
  }, [formStep, isFormOpen])


  useEffect(() => {
    if (!isFormOpen || !token) return

    let active = true
    void getClients(token)
      .then((result) => {
        if (active) setClients(result)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setClients([])
        setClientLoadError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los clientes.")
      })
      .finally(() => {
        if (active) setIsLoadingFormData(false)
      })

    return () => {
      active = false
    }
  }, [isFormOpen, token])

  useEffect(() => {
    if (!isFormOpen || !isProductPickerOpen || !token) return

    let active = true
    const requestId = ++productRequestIdRef.current
    isLoadingMoreProductsRef.current = false
    const search = productSearch.trim()
    const timeout = setTimeout(() => {
      void getProducts(token, { ...(search ? { search } : {}), limit: quotationProductsPageSize, page: 1 })
        .then((response) => {
          if (!active || requestId !== productRequestIdRef.current) return
          setProducts(response.data)
          setProductPage(1)
          setProductTotalPages(Math.max(1, response.pagination.totalPages))
          setProductLookupError(null)
        })
        .catch(() => {
          if (active && requestId === productRequestIdRef.current) {
            setProducts([])
            setProductLookupError("No se pudo cargar el catálogo de productos.")
          }
        })
        .finally(() => {
          if (active && requestId === productRequestIdRef.current) setIsSearchingProducts(false)
        })
    }, productSearch.trim() ? 250 : 0)

    return () => {
      active = false
      clearTimeout(timeout)
      if (requestId === productRequestIdRef.current) productRequestIdRef.current += 1
    }
  }, [isFormOpen, isProductPickerOpen, productSearch, token])

  function openForm(quotation: MobileQuotation | null = null) {
    setEditingQuotation(quotation)
    setDraft(createDraft(quotation))
    setIsManualClient(quotation ? !quotation.clientId : false)
    setIsProductPickerOpen(false)
    setProductPickerIndex(null)
    setFormStep(0)
    setProductSearch("")
    setProductLookupError(null)
    setDetailsQuotation(null)
    setFormError(null)
    setClientLoadError(null)
    setIsLoadingFormData(Boolean(token))
    setIsFormOpen(true)
  }

  function updateDraft<K extends keyof QuotationDraft>(key: K, value: QuotationDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updateItem(index: number, patch: Partial<QuotationItemDraft>) {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item),
    }))
  }

  function selectClient(value: string) {
    const client = clients.find((candidate) => candidate.id === value)
    if (!client) return
    setDraft((current) => ({
      ...current,
      clientId: client.id,
      clientName: `${client.firstName} ${client.lastName}`.trim(),
      clientPhone: client.phone ?? "",
    }))
  }

  function selectProduct(index: number, value: string) {
    const product = productOptions.find((option) => option.value === value)
    if (!product) return
    updateItem(index, {
      productId: product.value,
      productName: product.name,
      price: String(product.price),
      isManual: false,
    })
  }

  function openProductPicker(index: number) {
    setProductPickerIndex(index)
    setProductSearch("")
    resetProductSearch()
    setIsProductPickerOpen(true)
  }

  function resetProductSearch() {
    productRequestIdRef.current += 1
    isLoadingMoreProductsRef.current = false
    setProducts([])
    setProductPage(0)
    setProductTotalPages(0)
    setProductLoadMoreError(null)
    setProductLookupError(null)
    setIsSearchingProducts(true)
    setIsLoadingMoreProducts(false)
  }

  function changeProductSearch(search: string) {
    resetProductSearch()
    setProductSearch(search)
  }

  function closeProductPicker() {
    setIsProductPickerOpen(false)
    setProductPickerIndex(null)
  }

  function chooseProduct(value: string) {
    if (productPickerIndex === null) return
    selectProduct(productPickerIndex, value)
    closeProductPicker()
  }

  function advanceFormStep() {
    const stepError = getQuotationWizardStepError(formStep, { ...draft, isManualClient })
    if (stepError) {
      setFormError(stepError)
      return
    }
    setFormError(null)
    setFormStep((current) => Math.min(current + 1, quotationWizardSteps.length - 1))
  }

  function goToFormStep(step: number) {
    if (step >= formStep) return
    setFormError(null)
    setFormStep(step)
  }

  async function saveQuotation() {
    if (!user?.id) {
      setFormError("No se encontró el usuario actual. Inicia sesión nuevamente.")
      return
    }
    for (let step = 0; step < quotationWizardSteps.length; step += 1) {
      const stepError = getQuotationWizardStepError(step, { ...draft, isManualClient })
      if (stepError) {
        setFormStep(step)
        setFormError(stepError)
        return
      }
    }

    const items: MobileQuotationInput["items"] = draft.items.map((item) => {
      const quantity = Number(item.quantity)
      const price = Number(item.price)
      return {
        productId: item.productId,
        productName: item.productName.trim(),
        quantity,
        price,
        subtotal: roundMoney(quantity * price),
      }
    })
    const discount = Number(draft.discount)
    const shippingCost = Number(draft.shippingCost)
    const installationCost = Number(draft.installationCost)
    const iva = Number(draft.iva)

    const calculated = calculateQuotationTotals(items, { discount, shippingCost, installationCost, iva })

    setIsSaving(true)
    setFormError(null)
    try {
      const input: MobileQuotationInput = {
        date: editingQuotation?.date ?? `${todayInBolivia()}T12:00:00-04:00`,
        clientId: draft.clientId,
        clientName: draft.clientName.trim() || "Cliente no registrado",
        clientPhone: draft.clientPhone.trim() || null,
        sellerUserId: editingQuotation?.sellerUserId ?? user.id,
        items,
        ...calculated,
        discount,
        shippingCost,
        installationCost,
        iva,
        installationDetail: draft.installationDetail.trim() || null,
        notes: draft.notes.trim() || null,
        validUntil: `${draft.validUntil}T12:00:00-04:00`,
        status: editingQuotation?.status ?? "activa",
      }
      await onSave(editingQuotation?.id ?? null, input)
      setIsFormOpen(false)
      showToast(editingQuotation ? "Cotización actualizada." : "Cotización registrada.", "success")
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "No se pudo guardar la cotización.")
    } finally {
      setIsSaving(false)
    }
  }

  async function confirmDelete() {
    if (!quotationToDelete) return
    setIsDeleting(true)
    setDeleteError(null)
    try {
      await onDelete(quotationToDelete.id)
      setQuotationToDelete(null)
      showToast("Cotización eliminada.", "success")
    } catch (actionError) {
      setDeleteError(actionError instanceof Error ? actionError.message : "No se pudo eliminar la cotización.")
    } finally {
      setIsDeleting(false)
    }
  }

  function openConversion(quotation: MobileQuotation) {
    setQuotationToConvert(quotation)
    setConversionBranchId(user?.branchId ?? "")
    setConversionPaymentMethod("efectivo")
    setConversionError(null)
    if (!isAdministrator || activeBranches.length > 0 || !token) return

    setIsLoadingConversionBranches(true)
    void getBranches(token)
      .then(setBranches)
      .catch(() => setConversionError("No se pudieron cargar las sucursales."))
      .finally(() => setIsLoadingConversionBranches(false))
  }

  async function confirmConversion() {
    if (!quotationToConvert) return
    const branchId = isAdministrator ? conversionBranchId : user?.branchId ?? ""
    if (!branchId || branchId === "none") {
      setConversionError("Selecciona una sucursal válida para la venta.")
      return
    }
    if (getEffectiveQuotationStatus(quotationToConvert) !== "activa") {
      setConversionError("Solo se pueden convertir cotizaciones activas.")
      return
    }
    if (!quotationToConvert.items.length || quotationToConvert.items.some((item) => !item.productId)) {
      setConversionError("La cotización incluye conceptos manuales y no se puede convertir a venta.")
      return
    }

    setIsConverting(true)
    setConversionError(null)
    try {
      await onConvert(quotationToConvert, branchId, conversionPaymentMethod)
      setQuotationToConvert(null)
      showToast("Venta registrada y cotización convertida.", "success")
    } catch (convertError) {
      setConversionError(convertError instanceof Error ? convertError.message : "No se pudo convertir la cotización.")
    } finally {
      setIsConverting(false)
    }
  }

  const clientOptions = clients.map((client) => ({ value: client.id, label: `${client.firstName} ${client.lastName}`.trim() }))
  const branchOptions = activeBranches.map((branch) => ({ value: branch.id, label: branch.name }))
  const paymentOptions = [
    { value: "efectivo", label: "Efectivo" },
    { value: "qr", label: "QR" },
    { value: "tarjeta", label: "Tarjeta" },
    { value: "transferencia", label: "Transferencia" },
  ]
  const statusOptions = [
    { value: "all", label: "Todos los estados" },
    { value: "activa", label: "Activas" },
    { value: "vencida", label: "Vencidas" },
    { value: "vendida", label: "Vendidas" },
  ]
  const header = (
    <View>
      <ScreenHeader title="Cotizaciones" subtitle="Consulta, crea y administra propuestas para tus clientes." />
      <View style={styles.statsGrid}>
        <SummaryMetric label="Cotizaciones" value={String(stats.total)} styles={styles} />
        <SummaryMetric label="Activas" value={String(stats.active)} styles={styles} />
        <SummaryMetric label="Vencidas" value={String(stats.expired)} styles={styles} />
        <SummaryMetric label="Vendidas" value={String(stats.sold)} styles={styles} />
      </View>
      <AppSearchInput
        accessibilityLabel="Buscar cotizaciones"
        containerStyle={styles.searchInput}
        onChangeText={(search) => setFilters((current) => ({ ...current, search }))}
        placeholder="Cliente, vendedor o código"
        returnKeyType="search"
        value={filters.search}
      />
      <View style={styles.filters}>
        <AppSelect
          accessibilityLabel="Filtrar cotizaciones por estado"
          centered
          labelAtStart
          label="Estado"
          onSelect={(status) => setFilters((current) => ({ ...current, status }))}
          options={statusOptions}
          selectedValue={filters.status}
        />
        <CashDateRangeSelector
          centered
          endDate={filters.dateTo}
          labelAtStart
          onChange={(dateFrom, dateTo) => setFilters((current) => ({ ...current, dateFrom, dateTo }))}
          startDate={filters.dateFrom}
        />
      </View>
      {error ? (
        <Pressable accessibilityRole="button" onPress={onRefresh} style={styles.errorBanner}>
          <Text style={styles.errorMessage}>{error}</Text>
          <Text style={styles.retryLabel}>Toca para reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  )

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      {!isFormOpen && (
        <FlatList
        contentContainerStyle={[styles.listContent, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
        data={filteredQuotations}
        extraData={visibleQuotationIds}
        initialNumToRender={8}
        ItemSeparatorComponent={() => <View style={styles.listSeparator} />}
        keyExtractor={(quotation) => quotation.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={isLoading
          ? <SkeletonList count={3} />
          : (
            <AppListCard style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>{error ? "No se pudieron cargar las cotizaciones" : "Sin cotizaciones"}</Text>
              <Text style={styles.emptyMessage}>
                {filters.search || filters.status !== "all" || filters.dateFrom || filters.dateTo
                  ? "Prueba cambiando la búsqueda o los filtros."
                  : "Las cotizaciones registradas aparecerán aquí."}
              </Text>
            </AppListCard>
          )}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={styles.listHeader}
        maxToRenderPerBatch={6}
        onViewableItemsChanged={onViewableItemsChanged}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        renderItem={({ item: quotation, index }) => (
          <AppScrollRevealItem index={index} visible={visibleQuotationIds.has(quotation.id)}>
            <QuotationCard
              onConvert={() => openConversion(quotation)}
              onDelete={() => {
                setDeleteError(null)
                setQuotationToDelete(quotation)
              }}
              onEdit={() => openForm(quotation)}
              onView={() => setDetailsQuotation(quotation)}
              quotation={quotation}
              styles={styles}
            />
          </AppScrollRevealItem>
        )}
        showsVerticalScrollIndicator={false}
        viewabilityConfig={viewabilityConfig}
        windowSize={5}
        />
      )}
      {!isFormOpen && <AppFab accessibilityLabel="Nueva cotización" onPress={() => openForm()} />}

      {isFormOpen ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.formScreen}
        >
          <View style={styles.formPageHeader}>
            <View style={styles.formPageHeading}>
              <Text accessibilityRole="header" style={styles.formPageTitle}>
                {editingQuotation ? "Editar cotización" : "Nueva cotización"}
              </Text>
              <Text style={styles.formPageSubtitle}>
                {editingQuotation ? "Actualiza los datos y productos de la propuesta." : "Completa los datos del cliente y los importes."}
              </Text>
            </View>
          </View>
          <ScrollView
            contentContainerStyle={styles.formPageContent}
            keyboardShouldPersistTaps="handled"
            ref={formScrollRef}
            showsVerticalScrollIndicator={false}
            stickyHeaderIndices={[0]}
            style={styles.formPageScroll}
          >
        <QuotationStepper currentStep={formStep} onSelectStep={goToFormStep} styles={styles} />
        <View style={styles.formFields}>
          {isLoadingFormData ? <Text style={styles.loadingHint}>Cargando clientes y sucursales…</Text> : null}
          {formStep === 0 ? <>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Datos del cliente</Text>
              <Text style={styles.sectionHint}>Selecciona un cliente registrado o ingresa sus datos.</Text>
            </View>
          <View style={styles.formField}>
            <View style={styles.clientModeRow}>
              <View style={styles.clientModeCopy}>
                <Text style={styles.fieldLabel}>{isManualClient ? "Ingreso manual" : "Cliente registrado"}</Text>
                <Text style={styles.clientModeHint}>{isManualClient ? "Escribe el nombre y teléfono del cliente." : "Selecciona un cliente de la lista."}</Text>
              </View>
              <Switch
                accessibilityLabel="Ingresar los datos del cliente manualmente"
                ios_backgroundColor={colors.border}
                onValueChange={(value) => {
                  setIsManualClient(value)
                  if (value) setDraft((current) => ({ ...current, clientId: null }))
                }}
                trackColor={{ false: colors.border, true: colors.accent }}
                value={isManualClient}
              />
            </View>
            {isManualClient ? (
              <>
                <Text style={styles.fieldLabel}>Nombre del cliente *</Text>
                <AppTextInput
                  accessibilityLabel="Nombre del cliente"
                  autoCapitalize="words"
                  onChangeText={(clientName) => updateDraft("clientName", clientName)}
                  placeholder="Nombre del cliente"
                  value={draft.clientName}
                />
                <AppTextInput
                  accessibilityLabel="Teléfono del cliente"
                  keyboardType="phone-pad"
                  onChangeText={(clientPhone) => updateDraft("clientPhone", clientPhone)}
                  placeholder="Teléfono (opcional)"
                  value={draft.clientPhone}
                />
              </>
            ) : (
              <>
                <AppSelect
                  label="Cliente *"
                  onSelect={selectClient}
                  options={clientOptions}
                  searchable
                  selectedValue={draft.clientId}
                />
                {clientLoadError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{clientLoadError}</Text> : null}
                {!isLoadingFormData && !clientLoadError && clientOptions.length === 0
                  ? <Text style={styles.sectionHint}>No hay clientes registrados para seleccionar.</Text>
                  : null}
              </>
            )}
          </View>

          </> : null}

          {formStep === 1 ? <>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Productos</Text>
            <Text style={styles.sectionHint}>Agrega productos del catálogo o conceptos manuales.</Text>
          </View>
          {draft.items.map((item, index) => (
            <AppListCard key={`${editingQuotation?.id ?? "new"}-${index}`} style={styles.itemDraftCard}>
              <View style={styles.itemDraftHeader}>
                <Text style={styles.itemDraftTitle}>Producto {index + 1}</Text>
                <AppIconButton
                  accessibilityLabel={`Quitar producto ${index + 1}`}
                  disabled={draft.items.length === 1}
                  iconName={{ ios: "trash", android: "delete", web: "delete" }}
                  onPress={() => setDraft((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))}
                  danger
                  style={{ borderWidth: 0 }}
                />
              </View>
              <View style={styles.formField}>
                <View style={styles.clientModeRow}>
                  <View style={styles.clientModeCopy}>
                    <Text style={styles.fieldLabel}>{item.isManual ? "Ingreso manual" : "Producto del inventario"}</Text>
                  </View>
                  <Switch
                    accessibilityLabel={`Ingresar el producto ${index + 1} manualmente, sin registrarlo en el inventario`}
                    ios_backgroundColor={colors.border}
                    onValueChange={(isManual) => updateItem(index, isManual
                      ? { productId: null, isManual: true }
                      : { productId: null, productName: "", price: "", isManual: false })}
                    trackColor={{ false: colors.border, true: colors.accent }}
                    value={item.isManual}
                  />
                </View>
              </View>
              {item.isManual ? (
                <AppTextInput
                  accessibilityLabel={`Nombre del producto ${index + 1}`}
                  autoCapitalize="sentences"
                  onChangeText={(productName) => updateItem(index, { productName })}
                  placeholder="Nombre del producto o servicio"
                  value={item.productName}
                />
              ) : (
                <View style={styles.formField}>
                  <AppButton
                    accessibilityLabel={`${item.productId ? "Cambiar" : "Seleccionar"} producto del inventario para el producto ${index + 1}`}
                    onPress={() => openProductPicker(index)}
                    variant="secondary"
                  >
                    <Text style={styles.secondaryButtonLabel}>
                      {item.productId ? item.productName || "Cambiar producto" : "Seleccionar producto del inventario"}
                    </Text>
                  </AppButton>
                </View>
              )}
              <View style={styles.itemNumericRow}>
                <View style={styles.formFieldHalf}>
                  <Text style={styles.fieldLabel}>Cantidad</Text>
                  <AppTextInput
                    accessibilityLabel={`Cantidad del producto ${index + 1}`}
                    keyboardType="number-pad"
                    onChangeText={(quantity) => updateItem(index, { quantity: sanitizeQuotationNumberInput(quantity) })}
                    placeholder="1"
                    value={item.quantity}
                  />
                </View>
                <View style={styles.formFieldHalf}>
                  <Text style={styles.fieldLabel}>Precio unitario</Text>
                  <AppTextInput
                    accessibilityLabel={`Precio del producto ${index + 1}`}
                    keyboardType="decimal-pad"
                    onChangeText={(price) => updateItem(index, { price: sanitizeQuotationNumberInput(price, true) })}
                    placeholder="0.00"
                    value={item.price}
                  />
                </View>
              </View>
              <Text style={styles.itemSubtotal}>Subtotal: {formatCurrency(parseNumber(item.quantity) * parseNumber(item.price))}</Text>
            </AppListCard>
          ))}
          <AppButton
            onPress={() => setDraft((current) => ({ ...current, items: [...current.items, createItemDraft()] }))}
            variant="secondary"
          >
            <Text style={styles.secondaryButtonLabel}>Agregar producto</Text>
          </AppButton>
          </> : null}

          {formStep === 2 ? <>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Revisión de la cotización</Text>
            <Text style={styles.sectionHint}>Verifica el cliente y los productos antes de guardar.</Text>
          </View>
          <View style={styles.totalSummary}>
            <SummaryLine label="Cliente" value={draft.clientName.trim() || "Cliente no registrado"} styles={styles} />
            {draft.clientPhone.trim() ? <SummaryLine label="Teléfono" value={draft.clientPhone.trim()} styles={styles} /> : null}
            <SummaryLine label="Productos" value={String(draft.items.length)} styles={styles} />
          </View>
          {draft.items.map((item, index) => (
            <View key={`${editingQuotation?.id ?? "new"}-review-${index}`} style={styles.detailItem}>
              <View style={styles.detailItemCopy}>
                <Text numberOfLines={2} style={styles.detailItemName}>{item.productName.trim() || `Producto ${index + 1}`}</Text>
                <Text style={styles.detailItemMeta}>{item.quantity} × {formatCurrency(parseNumber(item.price))}</Text>
              </View>
              <Text style={styles.detailItemTotal}>{formatCurrency(parseNumber(item.quantity) * parseNumber(item.price))}</Text>
            </View>
          ))}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Resumen y vigencia</Text>
            <Text style={styles.sectionHint}>El IVA se aplica al subtotal más envío e instalación.</Text>
          </View>
          <View style={styles.itemNumericRow}>
            <AmountField label="Descuento" value={draft.discount} onChange={(value) => updateDraft("discount", value)} styles={styles} />
            <AmountField label="Envío" value={draft.shippingCost} onChange={(value) => updateDraft("shippingCost", value)} styles={styles} />
          </View>
          <View style={styles.itemNumericRow}>
            <AmountField label="Instalación" value={draft.installationCost} onChange={(value) => updateDraft("installationCost", value)} styles={styles} />
            <AmountField label="IVA (%)" value={draft.iva} onChange={(value) => updateDraft("iva", value)} styles={styles} />
          </View>
          <View style={styles.totalSummary}>
            <SummaryLine label="Subtotal productos" value={formatCurrency(totals.subtotal)} styles={styles} />
            <SummaryLine label="IVA" value={formatCurrency(totals.tax)} styles={styles} />
            <SummaryLine label="Total" value={formatCurrency(totals.total)} styles={styles} highlight />
          </View>
          <View style={styles.formField}>
            <QuotationDatePicker
              colors={colors}
              onChange={(validUntil) => updateDraft("validUntil", validUntil)}
              styles={styles}
              value={draft.validUntil}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Detalle de instalación</Text>
            <AppTextInput
              accessibilityLabel="Detalle de instalación"
              multiline
              onChangeText={(installationDetail) => updateDraft("installationDetail", installationDetail)}
              placeholder="Detalle opcional"
              style={styles.multilineInput}
              value={draft.installationDetail}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Notas</Text>
            <AppTextInput
              accessibilityLabel="Notas de la cotización"
              multiline
              onChangeText={(notes) => updateDraft("notes", notes)}
              placeholder="Información adicional (opcional)"
              style={styles.multilineInput}
              value={draft.notes}
            />
          </View>
          </> : null}
          {formError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{formError}</Text> : null}
        </View>
          </ScrollView>
          <View style={[styles.formFooter, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}>
            <AppFormActions
              cancelDisabled={isSaving}
              cancelLabel={formStep === 0 ? "Cancelar" : "Atrás"}
              onCancel={() => {
                if (formStep === 0) setIsFormOpen(false)
                else {
                  setFormStep((current) => Math.max(current - 1, 0))
                  setFormError(null)
                }
              }}
              onSubmit={() => {
                if (formStep === quotationWizardSteps.length - 1) void saveQuotation()
                else advanceFormStep()
              }}
              submitDisabled={isLoadingFormData}
              submitLabel={formStep === quotationWizardSteps.length - 1
                ? editingQuotation ? "Guardar cambios" : "Crear cotización"
                : "Continuar"}
              submitting={isSaving}
            />
          </View>
        </KeyboardAvoidingView>
      ) : null}

      <AppFormSheet
        footer={<Text style={styles.productPickerHint}>La selección se aplicará al producto {productPickerIndex === null ? "" : productPickerIndex + 1}.</Text>}
        onClose={closeProductPicker}
        scrollable={false}
        subtitle="Busca y selecciona un producto del catálogo."
        title="Buscar producto"
        visible={isProductPickerOpen}
      >
        <View style={styles.productPickerContent}>
          <AppSearchInput
            accessibilityLabel="Buscar productos del catálogo"
            onChangeText={changeProductSearch}
            placeholder="Buscar productos"
            value={productSearch}
          />
          {isSearchingProducts ? <Text style={styles.loadingHint}>Buscando productos…</Text> : null}
          {productLookupError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{productLookupError}</Text> : null}
          <FlatList
            data={productOptions}
            keyExtractor={(product) => product.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={!isSearchingProducts && !productLookupError
              ? <Text style={styles.loadingHint}>No se encontraron productos.</Text>
              : undefined}
            ListFooterComponent={isLoadingMoreProducts ? (
              <ActivityIndicator color={colors.accent} style={styles.productPickerLoadingMore} />
            ) : productLoadMoreError ? (
              <View style={styles.productPickerRetry}>
                <Text accessibilityRole="alert" style={styles.errorMessage}>{productLoadMoreError}</Text>
                <AppButton onPress={loadNextProductPage} size="compact" variant="secondary">
                  <Text style={styles.secondaryButtonLabel}>Reintentar</Text>
                </AppButton>
              </View>
            ) : undefined}
            onEndReached={loadNextProductPage}
            onEndReachedThreshold={0.4}
            renderItem={({ item: product }) => {
              const isSelected = draft.items[productPickerIndex ?? -1]?.productId === product.value
              return (
                <Pressable
                  accessibilityLabel={`${product.name}, ${formatCurrency(product.price)}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => chooseProduct(product.value)}
                  style={styles.productPickerOption}
                >
                  <View style={styles.productPickerOptionCopy}>
                    <Text numberOfLines={2} style={styles.productPickerOptionName}>{product.name}</Text>
                    <Text style={styles.productPickerOptionPrice}>{formatCurrency(product.price)}</Text>
                  </View>
                  <Text style={styles.productPickerOptionAction}>{isSelected ? "✓" : "+"}</Text>
                </Pressable>
              )
            }}
            showsVerticalScrollIndicator={false}
            style={styles.productPickerList}
            contentContainerStyle={styles.productPickerListContent}
          />
        </View>
      </AppFormSheet>

      <AppFormSheet
        closeDisabled={isConverting}
        footer={(
          <AppFormActions
            cancelDisabled={isConverting}
            onCancel={() => setQuotationToConvert(null)}
            onSubmit={() => void confirmConversion()}
            submitDisabled={isLoadingConversionBranches}
            submitLabel="Registrar venta"
            submitting={isConverting}
          />
        )}
        onClose={() => setQuotationToConvert(null)}
        subtitle="La venta conservará los productos, el descuento y el IVA de la cotización."
        title="Convertir a venta"
        visible={Boolean(quotationToConvert)}
      >
        {quotationToConvert ? (
          <View style={styles.formFields}>
            <Text style={styles.conversionClient}>{quotationToConvert.clientName || "Cliente no registrado"}</Text>
            <View style={styles.totalSummary}>
              <SummaryLine label="Productos" value={String(quotationToConvert.items.length)} styles={styles} />
              <SummaryLine label="Importe estimado de venta" value={formatCurrency(conversionTotals?.total ?? 0)} styles={styles} highlight />
            </View>
            <Text style={styles.sectionHint}>Se validarán caja abierta, sucursal y stock antes de registrar la venta.</Text>
            {isAdministrator ? (
              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Sucursal</Text>
                <AppSelect
                  label="Sucursal"
                  onSelect={setConversionBranchId}
                  options={branchOptions}
                  selectedValue={conversionBranchId || null}
                />
              </View>
            ) : (
              <Text style={styles.sectionHint}>Se usará la sucursal asignada a tu cuenta.</Text>
            )}
            {isLoadingConversionBranches ? <Text style={styles.loadingHint}>Cargando sucursales…</Text> : null}
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Método de pago</Text>
              <AppSelect
                label="Método de pago"
                onSelect={setConversionPaymentMethod}
                options={paymentOptions}
                selectedValue={conversionPaymentMethod}
              />
            </View>
            {conversionError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{conversionError}</Text> : null}
          </View>
        ) : null}
      </AppFormSheet>

      <AppFormSheet
        footer={(
          <AppButton onPress={() => setDetailsQuotation(null)} variant="secondary">
            <Text style={styles.secondaryButtonLabel}>Cerrar</Text>
          </AppButton>
        )}
        onClose={() => setDetailsQuotation(null)}
        subtitle={detailsQuotation ? `Vendedor: ${detailsQuotation.sellerName || "No asignado"}` : undefined}
        title="Detalles de cotización"
        visible={Boolean(detailsQuotation)}
      >
        {detailsQuotation ? (
          <View style={styles.detailsContent}>
            <Text style={styles.detailsClient}>{detailsQuotation.clientName || "Cliente no registrado"}</Text>
            <View style={styles.detailsGrid}>
              <DetailField label="Código" value={detailsQuotation.id} styles={styles} />
              <DetailField label="Fecha" value={formatDate(detailsQuotation.date)} styles={styles} />
              <DetailField label="Estado" value={getStatusLabel(getEffectiveQuotationStatus(detailsQuotation))} styles={styles} />
              <DetailField label="Válida hasta" value={formatDate(detailsQuotation.validUntil)} styles={styles} />
              {detailsQuotation.clientPhone ? <DetailField label="Teléfono" value={detailsQuotation.clientPhone} styles={styles} /> : null}
            </View>
            <Text style={styles.sectionTitle}>Productos</Text>
            {detailsQuotation.items.map((item, index) => (
              <View key={item.id ?? `${item.productId ?? "manual"}-${index}`} style={styles.detailItem}>
                <View style={styles.detailItemCopy}>
                  <Text style={styles.detailItemName}>{item.productName || "Producto"}</Text>
                  <Text style={styles.detailItemMeta}>{item.quantity} × {formatCurrency(item.price)}</Text>
                </View>
                <Text style={styles.detailItemTotal}>{formatCurrency(item.subtotal)}</Text>
              </View>
            ))}
            <View style={styles.totalSummary}>
              <SummaryLine label="Subtotal" value={formatCurrency(detailsQuotation.subtotal)} styles={styles} />
              {detailsQuotation.shippingCost > 0 ? <SummaryLine label="Envío" value={formatCurrency(detailsQuotation.shippingCost)} styles={styles} /> : null}
              {detailsQuotation.installationCost > 0 ? <SummaryLine label="Instalación" value={formatCurrency(detailsQuotation.installationCost)} styles={styles} /> : null}
              {detailsQuotation.iva > 0 ? <SummaryLine label={`IVA (${detailsQuotation.iva}%)`} value={formatCurrency(detailsQuotation.tax)} styles={styles} /> : null}
              {detailsQuotation.discount > 0 ? <SummaryLine label="Descuento" value={`−${formatCurrency(detailsQuotation.discount)}`} styles={styles} /> : null}
              <SummaryLine label="Total" value={formatCurrency(detailsQuotation.total)} styles={styles} highlight />
            </View>
            {detailsQuotation.installationDetail ? <DetailField label="Detalle de instalación" value={detailsQuotation.installationDetail} styles={styles} /> : null}
            {detailsQuotation.notes ? <DetailField label="Notas" value={detailsQuotation.notes} styles={styles} /> : null}
          </View>
        ) : null}
      </AppFormSheet>

      <ConfirmActionDialog
        confirmLabel="Eliminar cotización"
        confirmVariant="danger"
        description={quotationToDelete
          ? `Se eliminará la cotización de ${quotationToDelete.clientName || "Cliente no registrado"}. Esta acción no se puede deshacer.`
          : "Esta acción no se puede deshacer."}
        errorMessage={deleteError}
        isLoading={isDeleting}
        onCancel={() => setQuotationToDelete(null)}
        onConfirm={() => void confirmDelete()}
        open={Boolean(quotationToDelete)}
        title="¿Eliminar cotización?"
      />
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    listContent: { flexGrow: 1 },
    listHeader: { paddingBottom: 10 },
    listSeparator: { height: 10 },
    statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
    summaryMetric: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, flexBasis: "47%", flexGrow: 1, gap: 6, minWidth: 0, padding: 12 },
    metricLabel: { color: colors.muted, fontSize: 11, fontWeight: "500" },
    metricValue: { color: colors.text, fontSize: 16, fontWeight: "700" },
    searchInput: { marginBottom: 12 },
    filters: { gap: 10, marginBottom: 8 },
    errorBanner: { backgroundColor: colors.surfaceRaised, borderColor: colors.danger, borderRadius: 12, borderWidth: 1, gap: 4, marginBottom: 12, padding: 12 },
    retryLabel: { color: colors.danger, fontSize: 11, fontWeight: "700" },
    card: { gap: 12, padding: 14 },
    cardHeader: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
    cardHeaderCopy: { flex: 1, gap: 4, minWidth: 0 },
    cardDate: { color: colors.muted, fontSize: 11 },
    cardClient: { color: colors.text, fontSize: 16, fontWeight: "700" },
    cardSeller: { color: colors.muted, fontSize: 11 },
    statusBadge: { borderRadius: 999, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 5 },
    statusActive: { backgroundColor: colors.accentSurface, color: colors.accentInk, fontSize: 10, fontWeight: "700" },
    statusExpired: { backgroundColor: colors.surfaceRaised, color: colors.danger, fontSize: 10, fontWeight: "700" },
    statusConverted: { backgroundColor: colors.surfaceRaised, color: colors.info, fontSize: 10, fontWeight: "700" },
    cardTotals: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 10, justifyContent: "space-between", paddingBottom: 12 },
    cardTotal: { flex: 1, gap: 4, minWidth: 0 },
    cardTotalLabel: { color: colors.muted, fontSize: 10 },
    cardTotalValue: { color: colors.text, fontSize: 12, fontWeight: "600" },
    cardTotalHighlight: { color: colors.accentInk, fontSize: 13, fontWeight: "700" },
    cardValidity: { color: colors.muted, fontSize: 11 },
    cardActions: { alignItems: "center", flexDirection: "row", flexWrap: "nowrap", gap: 8 },
    emptyCard: { alignItems: "center", gap: 8, marginTop: 6, padding: 22 },
    emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700", textAlign: "center" },
    emptyMessage: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
    formScreen: { flex: 1 },
    formPageHeader: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 12, justifyContent: "space-between", paddingBottom: 12, paddingTop: 8 },
    formPageHeading: { flex: 1, gap: 5, minWidth: 0 },
    formPageTitle: { color: colors.text, fontSize: 20, fontWeight: "700" },
    formPageSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 17 },
    formPageScroll: { flex: 1 },
    formPageContent: { gap: 16, paddingBottom: 24, paddingTop: 16 },
    formFooter: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
    formFields: { gap: 16 },
    datePickerField: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, gap: 5, paddingHorizontal: 12, paddingVertical: 10 },
    datePickerFieldLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    datePickerFieldValue: { color: colors.text, fontSize: 12, fontWeight: "600" },
    calendar: { gap: 10 },
    monthHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    monthButton: { alignItems: "center", borderColor: colors.border, borderRadius: 10, borderWidth: 1, height: 38, justifyContent: "center", width: 42 },
    monthButtonDisabled: { opacity: 0.45 },
    monthLabel: { color: colors.text, fontSize: 14, fontWeight: "700", textTransform: "capitalize" },
    calendarRow: { flexDirection: "row", gap: 4 },
    weekday: { color: colors.muted, flex: 1, fontSize: 11, fontWeight: "600", textAlign: "center" },
    dayCell: { alignItems: "center", aspectRatio: 1, flex: 1, justifyContent: "center" },
    dayCellSelected: { backgroundColor: colors.accent, borderRadius: 999 },
    dayLabel: { color: colors.text, fontSize: 12 },
    dayLabelDisabled: { color: colors.muted, opacity: 0.55 },
    dayLabelSelected: { color: colors.accentText, fontWeight: "700" },
    calendarHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    clientModeRow: { alignItems: "center", flexDirection: "row", gap: 12, justifyContent: "space-between" },
    clientModeCopy: { flex: 1, gap: 4, minWidth: 0 },
    clientModeHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    stepper: { alignItems: "center", backgroundColor: colors.background, flexDirection: "row", marginBottom: 4, paddingVertical: 8, zIndex: 1 },
    stepperGroup: { alignItems: "center", flex: 1, minWidth: 0, position: "relative" },
    stepperButton: { alignItems: "center", gap: 5, minWidth: 50, zIndex: 1 },
    stepperCircle: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderRadius: 999, borderWidth: 1, height: 28, justifyContent: "center", width: 28 },
    stepperCircleCurrent: { backgroundColor: colors.accent, borderColor: colors.accent },
    stepperCircleComplete: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder },
    stepperNumber: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    stepperNumberCurrent: { color: colors.accentText },
    stepperNumberComplete: { color: colors.accentInk },
    stepperLabel: { color: colors.muted, fontSize: 10, fontWeight: "600", textAlign: "center" },
    stepperLabelCurrent: { color: colors.text },
    stepperConnector: { backgroundColor: colors.border, height: StyleSheet.hairlineWidth, left: "50%", position: "absolute", top: 14, width: "100%" },
    stepperConnectorComplete: { backgroundColor: colors.accent },
    formField: { gap: 8 },
    fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    loadingHint: { color: colors.muted, fontSize: 12 },
    sectionHeading: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4, paddingBottom: 8, paddingTop: 4 },
    sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    sectionHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    itemDraftCard: { gap: 10, padding: 12 },
    itemDraftHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    itemDraftTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
    productPickerContent: { flex: 1, gap: 10, minHeight: 0 },
    productPickerList: { flex: 1, minHeight: 0 },
    productPickerListContent: { gap: 10, paddingBottom: 8 },
    productPickerLoadingMore: { paddingVertical: 12 },
    productPickerRetry: { alignItems: "center", gap: 8, paddingVertical: 10 },
    productPickerOption: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 12, justifyContent: "space-between", minHeight: 58, paddingHorizontal: 14, paddingVertical: 10 },
    productPickerOptionCopy: { flex: 1, gap: 4, minWidth: 0 },
    productPickerOptionName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    productPickerOptionPrice: { color: colors.muted, fontSize: 11 },
    productPickerOptionAction: { color: colors.accentInk, fontSize: 20, fontWeight: "700", paddingLeft: 8 },
    productPickerHint: { color: colors.muted, fontSize: 12, textAlign: "center" },
    itemNumericRow: { flexDirection: "row", gap: 10 },
    formFieldHalf: { flex: 1, gap: 8, minWidth: 0 },
    itemSubtotal: { color: colors.muted, fontSize: 12, fontWeight: "600", textAlign: "right" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    totalSummary: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 14, borderWidth: 1, gap: 10, padding: 14 },
    totalLine: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    totalLineLabel: { color: colors.muted, fontSize: 12 },
    totalLineValue: { color: colors.text, fontSize: 12, fontWeight: "600" },
    totalLineHighlight: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 2, paddingTop: 10 },
    totalLineLabelHighlight: { color: colors.text, fontSize: 13, fontWeight: "700" },
    totalLineValueHighlight: { color: colors.accentInk, fontSize: 16, fontWeight: "700" },
    multilineInput: { minHeight: 80, paddingTop: 12, textAlignVertical: "top" },
    errorMessage: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    conversionClient: { color: colors.text, fontSize: 16, fontWeight: "700" },
    detailsContent: { gap: 14 },
    detailsClient: { color: colors.text, fontSize: 17, fontWeight: "700" },
    detailsGrid: { gap: 10 },
    detailField: { backgroundColor: colors.background, borderRadius: 12, gap: 4, padding: 12 },
    detailLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    detailValue: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: "600" },
    detailItem: { alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 10, justifyContent: "space-between", paddingVertical: 10 },
    detailItemCopy: { flex: 1, gap: 3, minWidth: 0 },
    detailItemName: { color: colors.text, fontSize: 13, fontWeight: "600" },
    detailItemMeta: { color: colors.muted, fontSize: 11 },
    detailItemTotal: { color: colors.text, fontSize: 12, fontWeight: "700" },
  })
}

function QuotationStepper({
  currentStep,
  onSelectStep,
  styles,
}: {
  currentStep: number
  onSelectStep: (step: number) => void
  styles: ReturnType<typeof createStyles>
}) {
  return (
    <View accessibilityLabel={`Paso ${currentStep + 1} de ${quotationWizardSteps.length}`} style={styles.stepper}>
      {quotationWizardSteps.map((label, index) => {
        const isCurrent = index === currentStep
        const isComplete = index < currentStep
        const canNavigate = index < currentStep

        return (
          <View key={label} style={styles.stepperGroup}>
            {index < quotationWizardSteps.length - 1 ? (
              <View style={[styles.stepperConnector, isComplete && styles.stepperConnectorComplete]} />
            ) : null}
            <Pressable
              accessibilityLabel={`Paso ${index + 1}: ${label}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canNavigate, selected: isCurrent }}
              disabled={!canNavigate}
              onPress={() => onSelectStep(index)}
              style={styles.stepperButton}
            >
              <View style={[styles.stepperCircle, isCurrent && styles.stepperCircleCurrent, isComplete && styles.stepperCircleComplete]}>
                <Text style={[styles.stepperNumber, isCurrent && styles.stepperNumberCurrent, isComplete && styles.stepperNumberComplete]}>
                  {isComplete ? "✓" : index + 1}
                </Text>
              </View>
              <Text numberOfLines={1} style={[styles.stepperLabel, isCurrent && styles.stepperLabelCurrent]}>{label}</Text>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

type QuotationDraft = {
  clientId: string | null
  clientName: string
  clientPhone: string
  items: QuotationItemDraft[]
  discount: string
  shippingCost: string
  installationCost: string
  iva: string
  installationDetail: string
  validUntil: string
  notes: string
}

type QuotationItemDraft = {
  productId: string | null
  productName: string
  quantity: string
  price: string
  isManual: boolean
}

function QuotationCard({
  onConvert,
  onDelete,
  onEdit,
  onView,
  quotation,
  styles,
}: {
  onConvert: () => void
  onDelete: () => void
  onEdit: () => void
  onView: () => void
  quotation: MobileQuotation
  styles: ReturnType<typeof createStyles>
}) {
  const status = getEffectiveQuotationStatus(quotation)
  const statusStyle = status === "activa"
    ? styles.statusActive
    : status === "vencida" ? styles.statusExpired : styles.statusConverted
  const conversionTotal = calculateQuotationTotals(
    quotation.items.map((item) => ({ quantity: item.quantity, price: item.price })),
    { discount: quotation.discount, shippingCost: 0, installationCost: 0, iva: quotation.iva },
  ).total
  const hasRegisteredItems = quotation.items.length > 0 && quotation.items.every((item) => Boolean(item.productId))
  const canConvert = status === "activa" && hasRegisteredItems && conversionTotal > 0
  const canModify = status !== "vendida"

  return (
    <AppListCard style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderCopy}>
          <Text style={styles.cardDate}>{formatDate(quotation.date)}</Text>
          <Text numberOfLines={2} style={styles.cardClient}>{quotation.clientName || "Cliente no registrado"}</Text>
          <Text numberOfLines={1} style={styles.cardSeller}>Vendedor: {quotation.sellerName || "No asignado"}</Text>
        </View>
        <Text style={[styles.statusBadge, statusStyle]}>{getStatusLabel(status)}</Text>
      </View>
      <View style={styles.cardTotals}>
        <View style={styles.cardTotal}>
          <Text style={styles.cardTotalLabel}>Subtotal</Text>
          <Text style={styles.cardTotalValue}>{formatCurrency(quotation.subtotal)}</Text>
        </View>
        <View style={styles.cardTotal}>
          <Text style={styles.cardTotalLabel}>Descuento</Text>
          <Text style={styles.cardTotalValue}>{formatCurrency(quotation.discount)}</Text>
        </View>
        <View style={styles.cardTotal}>
          <Text style={styles.cardTotalLabel}>Total</Text>
          <Text style={styles.cardTotalHighlight}>{formatCurrency(quotation.total)}</Text>
        </View>
      </View>
      <Text style={styles.cardValidity}>Válida hasta {formatDate(quotation.validUntil)} · {quotation.items.length} productos</Text>
      <View style={styles.cardActions}>
        <AppRecordActions
          actions={[
            { type: "view", accessibilityLabel: "Ver detalles de cotización", onPress: onView },
            { type: "edit", accessibilityLabel: "Editar cotización", disabled: !canModify, onPress: onEdit },
            { type: "delete", accessibilityLabel: "Eliminar cotización", disabled: !canModify, onPress: onDelete },
          ]}
        />
        {status === "activa" ? (
          <AppIconButton
            accessibilityLabel="Convertir a venta"
            disabled={!canConvert}
            iconName={{ ios: "cart.fill", android: "point_of_sale", web: "point_of_sale" }}
            onPress={onConvert}
            tone="warning"
          />
        ) : null}
      </View>
      {status === "activa" && !canConvert ? (
        <Text style={styles.sectionHint}>
          {!hasRegisteredItems ? "Solo se pueden convertir cotizaciones con productos registrados." : "La venta requiere un total mayor a cero."}
        </Text>
      ) : null}
    </AppListCard>
  )
}

function SummaryMetric({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.summaryMetric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function AmountField({
  label,
  onChange,
  styles,
  value,
}: {
  label: string
  onChange: (value: string) => void
  styles: ReturnType<typeof createStyles>
  value: string
}) {
  return (
    <View style={styles.formFieldHalf}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <AppTextInput
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        onChangeText={onChange}
        placeholder="0"
        value={value}
      />
    </View>
  )
}

function QuotationDatePicker({
  colors,
  onChange,
  styles,
  value,
}: {
  colors: import("../../theme").ThemeColors
  onChange: (value: string) => void
  styles: ReturnType<typeof createStyles>
  value: string
}) {
  const [isCalendarVisible, setIsCalendarVisible] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => parseCalendarDate(value || todayInBolivia()))
  const [draftDate, setDraftDate] = useState(value)
  const today = todayInBolivia()
  const monthLabel = new Intl.DateTimeFormat("es-BO", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)))
  const calendarRows = getCalendarRows(calendarMonth)
  const isPreviousMonthDisabled = calendarDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1, 12)).slice(0, 7) <= today.slice(0, 7)
  const weekdays = ["D", "L", "M", "M", "J", "V", "S"]

  function openPicker() {
    const selectableValue = isQuotationDateBeforeToday(value, today) ? "" : value
    setCalendarMonth(parseCalendarDate(selectableValue || today))
    setDraftDate(selectableValue)
    setIsCalendarVisible(true)
  }

  function applyDate() {
    if (!draftDate || isQuotationDateBeforeToday(draftDate)) return
    onChange(draftDate)
    setIsCalendarVisible(false)
  }

  return (
    <>
      <Pressable
        accessibilityLabel={`Seleccionar fecha de vigencia, ${value ? formatDate(value) : "sin seleccionar"}`}
        accessibilityRole="button"
        onPress={openPicker}
        style={styles.datePickerField}
      >
        <Text style={styles.datePickerFieldLabel}>Válida hasta *</Text>
        <Text numberOfLines={1} style={styles.datePickerFieldValue}>{value ? formatDate(value) : "Seleccionar fecha"}</Text>
      </Pressable>
      <AppFormSheet
        footer={(
          <AppFormActions
            onCancel={() => setIsCalendarVisible(false)}
            onSubmit={applyDate}
            submitDisabled={!draftDate || isQuotationDateBeforeToday(draftDate, today)}
            submitLabel="Aplicar"
          />
        )}
        onClose={() => setIsCalendarVisible(false)}
        subtitle="Selecciona la fecha de validez de la cotización."
        title="Fecha de vigencia"
        visible={isCalendarVisible}
      >
        <View style={styles.calendar}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="Mes anterior"
              accessibilityState={{ disabled: isPreviousMonthDisabled }}
              accessibilityRole="button"
              disabled={isPreviousMonthDisabled}
              onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              style={[styles.monthButton, isPreviousMonthDisabled && styles.monthButtonDisabled]}
            >
              <AppChevron direction="left" tintColor={colors.text} />
            </Pressable>
            <Text style={styles.monthLabel}>{monthLabel}</Text>
            <Pressable
              accessibilityLabel="Mes siguiente"
              accessibilityRole="button"
              onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              style={styles.monthButton}
            >
              <AppChevron direction="right" tintColor={colors.text} />
            </Pressable>
          </View>
          <View style={styles.calendarRow}>
            {weekdays.map((weekday, index) => (
              <Text key={`${weekday}-${index}`} style={styles.weekday}>{weekday}</Text>
            ))}
          </View>
          {calendarRows.map((week, rowIndex) => (
            <View key={rowIndex} style={styles.calendarRow}>
              {week.map((day, columnIndex) => {
                if (!day) return <View key={`empty-${columnIndex}`} style={styles.dayCell} />
                const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day, 12)
                const dateValue = calendarDateKey(date)
                const selected = dateValue === draftDate
                const disabled = isQuotationDateBeforeToday(dateValue, today)

                return (
                  <Pressable
                    accessibilityLabel={`${day} ${monthLabel}`}
                    accessibilityRole="button"
                    accessibilityState={{ disabled, selected }}
                    disabled={disabled}
                    key={dateValue}
                    onPress={() => setDraftDate(dateValue)}
                    style={[styles.dayCell, selected && styles.dayCellSelected]}
                  >
                    <Text style={[styles.dayLabel, selected && styles.dayLabelSelected, disabled && styles.dayLabelDisabled]}>{day}</Text>
                  </Pressable>
                )
              })}
            </View>
          ))}
          <Text style={styles.calendarHint}>Elige el día hasta el que la cotización será válida.</Text>
        </View>
      </AppFormSheet>
    </>
  )
}

function calendarDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function parseCalendarDate(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day, 12)
}

function getCalendarRows(month: Date) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((firstDay + dayCount) / 7) * 7
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDay + 1
    return day > 0 && day <= dayCount ? day : null
  })

  return Array.from({ length: cellCount / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7))
}

function SummaryLine({
  highlight = false,
  label,
  styles,
  value,
}: {
  highlight?: boolean
  label: string
  styles: ReturnType<typeof createStyles>
  value: string
}) {
  return (
    <View style={[styles.totalLine, highlight && styles.totalLineHighlight]}>
      <Text style={highlight ? styles.totalLineLabelHighlight : styles.totalLineLabel}>{label}</Text>
      <Text style={highlight ? styles.totalLineValueHighlight : styles.totalLineValue}>{value}</Text>
    </View>
  )
}

function DetailField({ label, styles, value }: { label: string; styles: ReturnType<typeof createStyles>; value: string }) {
  return (
    <View style={styles.detailField}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  )
}

function createDraft(quotation: MobileQuotation | null): QuotationDraft {
  return {
    clientId: quotation?.clientId ?? null,
    clientName: quotation?.clientName ?? "",
    clientPhone: quotation?.clientPhone ?? "",
    items: quotation?.items.map((item) => ({
      productId: item.productId,
      productName: item.productName ?? "",
      quantity: String(item.quantity),
      price: String(item.price),
      isManual: !item.productId,
    })) ?? [createItemDraft()],
    discount: String(quotation?.discount ?? 0),
    shippingCost: String(quotation?.shippingCost ?? 0),
    installationCost: String(quotation?.installationCost ?? 0),
    iva: String(quotation?.iva ?? 0),
    installationDetail: quotation?.installationDetail ?? "",
    validUntil: quotation ? getDateKey(quotation.validUntil) : addDays(todayInBolivia(), 30),
    notes: quotation?.notes ?? "",
  }
}

function createItemDraft(): QuotationItemDraft {
  return { productId: null, productName: "", quantity: "1", price: "", isManual: false }
}

function getStatusLabel(status: QuotationEffectiveStatus) {
  if (status === "activa") return "Activa"
  if (status === "vencida") return "Vencida"
  return "Vendida"
}

function formatCurrency(value: number | string | null | undefined) {
  const amount = Number(value)
  return new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB", maximumFractionDigits: 2 }).format(Number.isFinite(amount) ? amount : 0)
}

function formatDate(value: string) {
  const date = new Date(`${getDateKey(value)}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date)
}

function getDateKey(value: string) {
  return value.slice(0, 10)
}

function todayInBolivia() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(new Date())
}

function addDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function parseNumber(value: string | number | null | undefined) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
