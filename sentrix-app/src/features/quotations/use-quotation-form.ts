import { useEffect, useMemo, useRef, useState } from "react"
import type { ScrollViewInstance } from "react-native"
import { useAppToast } from "../../components/app-toast"
import type { MobileUser } from "../../auth/auth-provider"
import { getClients } from "../../lib/mobile-api"
import type {
  MobileClient,
  MobileQuotation,
  MobileQuotationInput,
} from "../../types/mobile"
import { useQuotationProducts } from "./use-quotation-products"
import { quotationWizardSteps } from "./quotation-view-components"
import {
  createDraft,
  createItemDraft,
  parseNumber,
  roundMoney,
  type QuotationDraft,
  type QuotationItemDraft,
} from "./quotation-form-model"
import {
  calculateQuotationTotals,
  getQuotationWizardStepError,
} from "./quotation-view-model"
import { todayInBolivia } from "./quotation-view-utils"

export function useQuotationForm({
  onSave,
  token,
  user,
}: {
  onSave: (
    quotationId: string | null,
    input: MobileQuotationInput,
  ) => Promise<void>
  token: string | null
  user: MobileUser | null
}) {
  const { showToast } = useAppToast()
  const [clients, setClients] = useState<MobileClient[]>([])
  const [clientLoadError, setClientLoadError] = useState<string | null>(null)
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false)
  const [productPickerIndex, setProductPickerIndex] = useState<number | null>(
    null,
  )
  const [isLoadingFormData, setIsLoadingFormData] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formStep, setFormStep] = useState(0)
  const formScrollRef = useRef<ScrollViewInstance | null>(null)
  const [isManualClient, setIsManualClient] = useState(false)
  const [editingQuotation, setEditingQuotation] =
    useState<MobileQuotation | null>(null)
  const [draft, setDraft] = useState<QuotationDraft>(() => createDraft(null))
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const {
    changeProductSearch,
    clearProductSearch,
    isLoadingMoreProducts,
    isSearchingProducts,
    loadNextProductPage,
    productLoadMoreError,
    productLookupError,
    productOptions,
    productSearch,
  } = useQuotationProducts({ isFormOpen, isProductPickerOpen, token })

  const clientOptions = useMemo(
    () =>
      clients.map((client) => ({
        value: client.id,
        label: `${client.firstName} ${client.lastName}`.trim(),
      })),
    [clients],
  )
  const totals = useMemo(
    () =>
      calculateQuotationTotals(
        draft.items.map((item) => ({
          quantity: parseNumber(item.quantity),
          price: parseNumber(item.price),
        })),
        {
          discount: parseNumber(draft.discount),
          shippingCost: parseNumber(draft.shippingCost),
          installationCost: parseNumber(draft.installationCost),
          iva: parseNumber(draft.iva),
        },
      ),
    [draft],
  )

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
        setClientLoadError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar los clientes.",
        )
      })
      .finally(() => {
        if (active) setIsLoadingFormData(false)
      })

    return () => {
      active = false
    }
  }, [isFormOpen, token])

  function openForm(quotation: MobileQuotation | null = null) {
    setEditingQuotation(quotation)
    setDraft(createDraft(quotation))
    setIsManualClient(quotation ? !quotation.clientId : false)
    setIsProductPickerOpen(false)
    setProductPickerIndex(null)
    setFormStep(0)
    clearProductSearch()
    setFormError(null)
    setClientLoadError(null)
    setIsLoadingFormData(Boolean(token))
    setIsFormOpen(true)
  }

  function updateDraft<K extends keyof QuotationDraft>(
    key: K,
    value: QuotationDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updateItem(index: number, patch: Partial<QuotationItemDraft>) {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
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
    changeProductSearch("")
    setIsProductPickerOpen(true)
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
    const stepError = getQuotationWizardStepError(formStep, {
      ...draft,
      isManualClient,
    })
    if (stepError) {
      setFormError(stepError)
      return
    }
    setFormError(null)
    setFormStep((current) =>
      Math.min(current + 1, quotationWizardSteps.length - 1),
    )
  }

  function goToFormStep(step: number) {
    if (step >= formStep) return
    setFormError(null)
    setFormStep(step)
  }

  async function saveQuotation() {
    if (!user?.id) {
      setFormError(
        "No se encontró el usuario actual. Inicia sesión nuevamente.",
      )
      return
    }
    for (let step = 0; step < quotationWizardSteps.length; step += 1) {
      const stepError = getQuotationWizardStepError(step, {
        ...draft,
        isManualClient,
      })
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
    const calculated = calculateQuotationTotals(items, {
      discount,
      shippingCost,
      installationCost,
      iva,
    })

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
      showToast(
        editingQuotation ? "Cotización actualizada." : "Cotización registrada.",
        "success",
      )
    } catch (saveError) {
      setFormError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar la cotización.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  function cancelOrBack() {
    if (formStep === 0) setIsFormOpen(false)
    else {
      setFormStep((current) => Math.max(current - 1, 0))
      setFormError(null)
    }
  }

  function changeManualClient(value: boolean) {
    setIsManualClient(value)
    if (value) setDraft((current) => ({ ...current, clientId: null }))
  }

  function addItem() {
    setDraft((current) => ({
      ...current,
      items: [...current.items, createItemDraft()],
    }))
  }

  function removeItem(index: number) {
    setDraft((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  function toggleManualItem(index: number, isManual: boolean) {
    updateItem(
      index,
      isManual
        ? { productId: null, isManual: true }
        : {
            productId: null,
            productName: "",
            price: "",
            isManual: false,
          },
    )
  }

  return {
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
    openForm,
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
  }
}
