import type { MobileQuotation } from "../../types/mobile"

export type QuotationFilters = {
  search: string
  status: string
  dateFrom: string | null
  dateTo: string | null
}

export type QuotationEffectiveStatus = "activa" | "vencida" | "vendida"

export function calculateQuotationTotals(
  items: { quantity: number; price: number }[],
  options: {
    discount: number
    shippingCost: number
    installationCost: number
    iva: number
  },
) {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.quantity * item.price, 0),
  )
  const base = subtotal + options.shippingCost + options.installationCost
  const tax = roundMoney(base * (options.iva / 100))

  return {
    subtotal,
    tax,
    total: roundMoney(base + tax - options.discount),
  }
}

export function calculateQuotationConversionTotals(
  quotation: MobileQuotation | null,
) {
  if (!quotation) return null

  return calculateQuotationTotals(
    quotation.items.map((item) => ({
      quantity: item.quantity,
      price: item.price,
    })),
    {
      discount: quotation.discount,
      shippingCost: 0,
      installationCost: 0,
      iva: quotation.iva,
    },
  )
}

export type QuotationWizardValidationInput = {
  clientId: string | null
  clientName: string
  isManualClient: boolean
  validUntil: string
  items: { productName: string; quantity: string; price: string }[]
  discount: string
  shippingCost: string
  installationCost: string
  iva: string
}

export function sanitizeQuotationNumberInput(
  value: string,
  allowDecimals = false,
) {
  const numericValue = value
    .replace(/,/g, ".")
    .replace(allowDecimals ? /[^\d.]/g : /\D/g, "")
  if (!allowDecimals) return numericValue

  const decimalSeparatorIndex = numericValue.indexOf(".")
  if (decimalSeparatorIndex === -1) return numericValue
  return `${numericValue.slice(0, decimalSeparatorIndex + 1)}${numericValue.slice(decimalSeparatorIndex + 1).replace(/\./g, "")}`
}

export function getQuotationWizardStepError(
  step: number,
  draft: QuotationWizardValidationInput,
  today = todayInBolivia(),
): string | null {
  if (step === 0) {
    if (draft.isManualClient)
      return draft.clientName.trim() ? null : "Ingresa el nombre del cliente."
    return draft.clientId
      ? null
      : "Selecciona un cliente registrado o ingresa el nombre del cliente."
  }

  if (step === 1) {
    if (draft.items.length === 0)
      return "Agrega al menos un producto a la cotización."

    for (const item of draft.items) {
      if (!item.productName.trim())
        return "Completa el nombre de cada producto."
      const quantity = Number(item.quantity)
      if (!Number.isInteger(quantity) || quantity <= 0)
        return "La cantidad debe ser un número entero mayor a cero."
      const price = Number(item.price)
      if (!item.price.trim() || !Number.isFinite(price) || price < 0) {
        return "El precio de cada producto debe ser cero o mayor."
      }
    }

    return null
  }

  if (step !== 2) return null
  if (!isValidDateKey(draft.validUntil))
    return "Ingresa una fecha válida con formato AAAA-MM-DD."
  if (isQuotationDateBeforeToday(draft.validUntil, today))
    return "La fecha de validez no puede ser anterior a hoy."

  const discount = Number(draft.discount)
  const shippingCost = Number(draft.shippingCost)
  const installationCost = Number(draft.installationCost)
  const iva = Number(draft.iva)
  if (
    [discount, shippingCost, installationCost, iva].some(
      (value) => !Number.isFinite(value) || value < 0,
    ) ||
    iva > 100
  ) {
    return "Revisa los cargos, el descuento y el porcentaje de IVA."
  }

  const itemsError = getQuotationWizardStepError(1, draft)
  if (itemsError) return itemsError

  const calculated = calculateQuotationTotals(
    draft.items.map((item) => ({
      quantity: Number(item.quantity),
      price: Number(item.price),
    })),
    { discount, shippingCost, installationCost, iva },
  )
  if (calculated.total < 0)
    return "El total de la cotización no puede ser negativo."

  return null
}

export function filterQuotations(
  quotations: MobileQuotation[],
  filters: QuotationFilters,
  today = todayInBolivia(),
): MobileQuotation[] {
  const search = filters.search.trim().toLocaleLowerCase()

  return quotations.filter((quotation) => {
    if (
      filters.status !== "all" &&
      getEffectiveQuotationStatus(quotation, today) !== filters.status
    )
      return false

    if (search) {
      const searchableText =
        `${quotation.id} ${quotation.clientName ?? ""} ${quotation.sellerName}`.toLocaleLowerCase()
      if (!searchableText.includes(search)) return false
    }

    return matchesDateRange(quotation, filters.dateFrom, filters.dateTo)
  })
}

export function getEffectiveQuotationStatus(
  quotation: MobileQuotation,
  today = todayInBolivia(),
): QuotationEffectiveStatus {
  if (quotation.status === "convertida" || quotation.convertedToSaleId)
    return "vendida"
  if (
    quotation.status === "vencida" ||
    getDateKey(quotation.validUntil) < today
  )
    return "vencida"
  return "activa"
}

export function calculateQuotationStats(
  quotations: MobileQuotation[],
  today = todayInBolivia(),
) {
  return {
    total: quotations.length,
    active: quotations.filter(
      (quotation) => getEffectiveQuotationStatus(quotation, today) === "activa",
    ).length,
    expired: quotations.filter(
      (quotation) =>
        getEffectiveQuotationStatus(quotation, today) === "vencida",
    ).length,
    sold: quotations.filter(
      (quotation) =>
        getEffectiveQuotationStatus(quotation, today) === "vendida",
    ).length,
    totalValue: roundMoney(
      quotations.reduce((sum, quotation) => sum + Number(quotation.total), 0),
    ),
  }
}

export function isQuotationDateBeforeToday(
  date: string,
  today = todayInBolivia(),
) {
  return date < today
}

function matchesDateRange(
  quotation: MobileQuotation,
  dateFrom: string | null,
  dateTo: string | null,
) {
  const quotationDate = getDateKey(quotation.date)
  if (dateFrom && quotationDate < dateFrom) return false
  if (dateTo && quotationDate > dateTo) return false
  return true
}

function todayInBolivia() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/La_Paz",
  }).format(new Date())
}

function getDateKey(value: string) {
  return value.slice(0, 10)
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function isValidDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T12:00:00Z`)
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}
