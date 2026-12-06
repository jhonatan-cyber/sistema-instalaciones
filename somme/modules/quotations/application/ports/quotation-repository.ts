import type {
  CreateQuotationInput,
  QuotationStatus,
  UpdateQuotationInput,
} from "../../domain/quotation"

export interface ListQuotationsFilters {
  search?: string
  status?: string
  dateFilter?: string
}

export interface QuotationResponse {
  id: string
  date: string
  clientId: string | null
  clientName: string
  clientPhone: string
  sellerUserId: string
  sellerName: string
  items: Array<{
    id: string
    productId: string | null
    productName: string | null
    quantity: number
    price: number
    subtotal: number
  }>
  subtotal: number
  tax: number
  discount: number
  shippingCost: number
  installationCost: number
  iva: number
  installationDetail: string | null
  notes: string | null
  total: number
  validUntil: string
  status: string
  convertedToSaleId: string | null
  createdAt: string
}

export interface CreateQuotationRepository {
  create(input: CreateQuotationInput): Promise<QuotationResponse>
}

export interface UpdateQuotationRepository {
  update(id: string, input: UpdateQuotationInput): Promise<QuotationResponse>
  delete(id: string): Promise<{ success: boolean }>
  updateStatus(id: string, status: QuotationStatus): Promise<QuotationResponse>
}

export interface QuotationQueryRepository {
  list(filters: ListQuotationsFilters): Promise<QuotationResponse[]>
  getById(id: string): Promise<QuotationResponse | null>
}
