import { useCallback, useMemo, useState } from "react"
import { type FlatListProps } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { AppFab } from "../../components/app-fab"
import { useAppToast } from "../../components/app-toast"
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout"
import type { MobileUser } from "../../auth/auth-provider"
import { getBranches } from "../../lib/mobile-api"
import type {
  MobileBranch,
  MobileQuotation,
  MobileQuotationInput,
} from "../../types/mobile"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { QuotationProductPickerSheet } from "./quotation-product-picker-sheet"
import { createQuotationStyles } from "./quotation-view-styles"
import { QuotationViewDialogs } from "./quotation-view-dialogs"
import { QuotationFormScreen } from "./quotation-form-screen"
import { QuotationListScreen } from "./quotation-list-screen"
import { getDateKey } from "./quotation-view-utils"
import { useQuotationForm } from "./use-quotation-form"
import {
  calculateQuotationConversionTotals,
  calculateQuotationStats,
  filterQuotations,
  getEffectiveQuotationStatus,
  type QuotationFilters,
} from "./quotation-view-model"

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
  onConvert: (
    quotation: MobileQuotation,
    branchId: string,
    paymentMethod: string,
  ) => Promise<void>
  onDelete: (quotationId: string) => Promise<void>
  onRefresh: () => void
  onSave: (
    quotationId: string | null,
    input: MobileQuotationInput,
  ) => Promise<void>
  quotations: MobileQuotation[]
  token: string | null
  user: MobileUser | null
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { showToast } = useAppToast()
  const [filters, setFilters] = useState<QuotationFilters>({
    search: "",
    status: "all",
    dateFrom: null,
    dateTo: null,
  })
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [detailsQuotation, setDetailsQuotation] =
    useState<MobileQuotation | null>(null)
  const [quotationToDelete, setQuotationToDelete] =
    useState<MobileQuotation | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [quotationToConvert, setQuotationToConvert] =
    useState<MobileQuotation | null>(null)
  const [conversionBranchId, setConversionBranchId] = useState("")
  const [conversionPaymentMethod, setConversionPaymentMethod] =
    useState("efectivo")
  const [conversionError, setConversionError] = useState<string | null>(null)
  const [isLoadingConversionBranches, setIsLoadingConversionBranches] =
    useState(false)
  const [isConverting, setIsConverting] = useState(false)
  const {
    advanceFormStep,
    addItem,
    cancelOrBack,
    changeManualClient,
    changeProductSearch,
    chooseProduct,
    clientLoadError,
    clientOptions,
    closeProductPicker,
    draft,
    editingQuotation,
    formError,
    formScrollRef,
    formStep,
    goToFormStep,
    isFormOpen,
    isLoadingFormData,
    isLoadingMoreProducts,
    isManualClient,
    isProductPickerOpen,
    isSaving,
    isSearchingProducts,
    loadNextProductPage,
    openForm: openQuotationForm,
    openProductPicker,
    productLoadMoreError,
    productLookupError,
    productOptions,
    productPickerIndex,
    productSearch,
    removeItem,
    saveQuotation,
    selectClient,
    toggleManualItem,
    totals,
    updateDraft,
    updateItem,
  } = useQuotationForm({ onSave, token, user })

  const isAdministrator = ["admin", "administrador"].includes(
    user?.role?.trim().toLocaleLowerCase() ?? "",
  )
  const activeBranches = useMemo(
    () => branches.filter((branch) => branch.active !== false),
    [branches],
  )
  const filteredQuotations = useMemo(
    () =>
      filterQuotations(quotations, filters).sort((left, right) =>
        getDateKey(right.date).localeCompare(getDateKey(left.date)),
      ),
    [filters, quotations],
  )
  const [visibleQuotationIds, setVisibleQuotationIds] = useState<Set<string>>(
    () => new Set(),
  )
  const viewabilityConfig = useMemo(
    () => ({ itemVisiblePercentThreshold: 5 }),
    [],
  )
  const onViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<MobileQuotation>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    setVisibleQuotationIds((current) => {
      const newlyVisibleIds = viewableItems
        .map(({ item }) => item.id)
        .filter((id) => !current.has(id))
      return newlyVisibleIds.length
        ? new Set([...current, ...newlyVisibleIds])
        : current
    })
  }, [])
  const stats = useMemo(
    () => calculateQuotationStats(filteredQuotations),
    [filteredQuotations],
  )
  const conversionTotals =
    calculateQuotationConversionTotals(quotationToConvert)

  function openForm(quotation: MobileQuotation | null = null) {
    setDetailsQuotation(null)
    openQuotationForm(quotation)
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
      setDeleteError(
        actionError instanceof Error
          ? actionError.message
          : "No se pudo eliminar la cotización.",
      )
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
    const branchId = isAdministrator
      ? conversionBranchId
      : (user?.branchId ?? "")
    if (!branchId || branchId === "none") {
      setConversionError("Selecciona una sucursal válida para la venta.")
      return
    }
    if (getEffectiveQuotationStatus(quotationToConvert) !== "activa") {
      setConversionError("Solo se pueden convertir cotizaciones activas.")
      return
    }
    if (
      !quotationToConvert.items.length ||
      quotationToConvert.items.some((item) => !item.productId)
    ) {
      setConversionError(
        "La cotización incluye conceptos manuales y no se puede convertir a venta.",
      )
      return
    }

    setIsConverting(true)
    setConversionError(null)
    try {
      await onConvert(quotationToConvert, branchId, conversionPaymentMethod)
      setQuotationToConvert(null)
      showToast("Venta registrada y cotización convertida.", "success")
    } catch (convertError) {
      setConversionError(
        convertError instanceof Error
          ? convertError.message
          : "No se pudo convertir la cotización.",
      )
    } finally {
      setIsConverting(false)
    }
  }

  const branchOptions = activeBranches.map((branch) => ({
    value: branch.id,
    label: branch.name,
  }))
  const paymentOptions = [
    { value: "efectivo", label: "Efectivo" },
    { value: "qr", label: "QR" },
    { value: "tarjeta", label: "Tarjeta" },
    { value: "transferencia", label: "Transferencia" },
  ]
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      {!isFormOpen && (
        <QuotationListScreen
          colors={colors}
          error={error}
          filters={filters}
          filteredQuotations={filteredQuotations}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          onChangeDateRange={(dateFrom, dateTo) =>
            setFilters((current) => ({ ...current, dateFrom, dateTo }))
          }
          onChangeSearch={(search) =>
            setFilters((current) => ({ ...current, search }))
          }
          onChangeStatus={(status) =>
            setFilters((current) => ({ ...current, status }))
          }
          onConvert={openConversion}
          onDelete={(quotation) => {
            setDeleteError(null)
            setQuotationToDelete(quotation)
          }}
          onEdit={openForm}
          onRefresh={onRefresh}
          onView={setDetailsQuotation}
          onViewableItemsChanged={onViewableItemsChanged}
          stats={stats}
          styles={styles}
          tabBarContentPadding={getAppTabBarContentPadding(insets.bottom)}
          visibleQuotationIds={visibleQuotationIds}
          viewabilityConfig={viewabilityConfig}
        />
      )}
      {!isFormOpen && (
        <AppFab
          accessibilityLabel="Nueva cotización"
          onPress={() => openForm()}
        />
      )}

      {isFormOpen ? (
        <QuotationFormScreen
          clientLoadError={clientLoadError}
          clientOptions={clientOptions}
          colors={colors}
          draft={draft}
          editingQuotation={editingQuotation}
          formError={formError}
          formScrollRef={formScrollRef}
          formStep={formStep}
          isLoadingFormData={isLoadingFormData}
          isManualClient={isManualClient}
          isSaving={isSaving}
          onAdvanceFormStep={advanceFormStep}
          onAddItem={addItem}
          onCancelOrBack={cancelOrBack}
          onChangeManualClient={changeManualClient}
          onGoToFormStep={goToFormStep}
          onOpenProductPicker={openProductPicker}
          onRemoveItem={removeItem}
          onSave={() => void saveQuotation()}
          onSelectClient={selectClient}
          onToggleManualItem={toggleManualItem}
          onUpdateDraft={updateDraft}
          onUpdateItem={updateItem}
          styles={styles}
          tabBarContentPadding={getAppTabBarContentPadding(insets.bottom)}
          totals={totals}
        />
      ) : null}

      <QuotationProductPickerSheet
        colors={colors}
        isLoadingMoreProducts={isLoadingMoreProducts}
        isProductPickerOpen={isProductPickerOpen}
        isSearchingProducts={isSearchingProducts}
        onChangeProductSearch={changeProductSearch}
        onChooseProduct={chooseProduct}
        onClose={closeProductPicker}
        onLoadNextProducts={loadNextProductPage}
        productLoadMoreError={productLoadMoreError}
        productLookupError={productLookupError}
        productOptions={productOptions}
        productPickerIndex={productPickerIndex}
        productSearch={productSearch}
        selectedProductId={
          draft.items[productPickerIndex ?? -1]?.productId ?? null
        }
        styles={styles}
      />
      <QuotationViewDialogs
        branchOptions={branchOptions}
        conversionBranchId={conversionBranchId}
        conversionError={conversionError}
        conversionPaymentMethod={conversionPaymentMethod}
        conversionTotal={conversionTotals?.total ?? 0}
        deleteError={deleteError}
        detailsQuotation={detailsQuotation}
        isAdministrator={isAdministrator}
        isConverting={isConverting}
        isDeleting={isDeleting}
        isLoadingConversionBranches={isLoadingConversionBranches}
        onCancelDelete={() => setQuotationToDelete(null)}
        onCloseConversion={() => setQuotationToConvert(null)}
        onCloseDetails={() => setDetailsQuotation(null)}
        onConfirmConversion={() => void confirmConversion()}
        onConfirmDelete={() => void confirmDelete()}
        onSelectConversionBranch={setConversionBranchId}
        onSelectPaymentMethod={setConversionPaymentMethod}
        paymentOptions={paymentOptions}
        quotationToConvert={quotationToConvert}
        quotationToDelete={quotationToDelete}
        styles={styles}
      />
    </SafeAreaView>
  )
}

const createStyles = createQuotationStyles
