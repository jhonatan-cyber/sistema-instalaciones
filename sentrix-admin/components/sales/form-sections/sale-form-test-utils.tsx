import { render } from "@testing-library/react"
import { ReactNode } from "react"
import { FormProvider, useForm, UseFormReturn } from "react-hook-form"
import { vi } from "vitest"
import { SaleFormProvider } from "../use-sale-form-context"

/** Valores por defecto del contexto del formulario de venta. */
export function createSaleFormContext(overrides: Record<string, any> = {}) {
  return {
    form: undefined,
    user: null,
    sale: null,
    quotation: null,
    clients: [],
    branches: [],
    fields: [],
    openCashBranchIds: [],
    isAdmin: false,
    isManualClient: false,
    setIsManualClient: vi.fn(),
    selectedClient: null,
    setSelectedClient: vi.fn(),
    clientOpen: false,
    setClientOpen: vi.fn(),
    productOpen: {},
    setProductOpen: vi.fn(),
    productSearchQuery: "",
    setProductSearchQuery: vi.fn(),
    productsLoading: false,
    filteredProducts: [],
    availableProducts: [],
    subtotal: 0,
    tax: 0,
    total: 0,
    handleAddItem: vi.fn(),
    handleRemoveItem: vi.fn(),
    handleProductSelect: vi.fn(),
    handleClientSelect: vi.fn(),
    ...overrides,
  }
}

/**
 * Renderiza una sección del formulario envuelta en el SaleFormProvider con un
 * useForm real (para que FormField funcione). Devuelve `getForm()` para
 * inspeccionar/actualizar los valores del formulario.
 */
export function renderWithSaleForm(
  ui: ReactNode,
  {
    defaultValues = {},
    context = {},
  }: { defaultValues?: Record<string, any>; context?: Record<string, any> } = {},
) {
  let formRef: UseFormReturn<any> | null = null

  function Wrapper({ children }: { children: ReactNode }) {
    const form = useForm({ defaultValues })
    formRef = form
    const value = { ...createSaleFormContext(context), form }
    return (
      <FormProvider {...form}>
        <SaleFormProvider value={value as any}>{children}</SaleFormProvider>
      </FormProvider>
    )
  }

  const result = render(<Wrapper>{ui}</Wrapper>)
  return {
    ...result,
    getForm: () => formRef!,
  }
}
