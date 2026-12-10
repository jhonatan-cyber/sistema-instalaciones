/**
 * Datos de sincronización para endpoints JSON genéricos
 */
export interface SyncJsonData {
  timestamp?: number;
  isOfflineSync?: boolean;
  [key: string]: unknown;
}

/**
 * Datos de sincronización de asistencia
 */
export interface SyncAttendanceData {
  type: "check-in" | "check-out";
  timestamp?: number;
  [key: string]: unknown;
}

/**
 * Datos de sincronización de fotos
 */
export interface SyncPhotoData {
  file?: File | Blob;
  base64?: string;
  filename?: string;
  installationId?: string;
  type?: string;
  timestamp?: number;
  originalSize?: number;
  compressedSize?: number;
}

/**
 * Datos de un item de sincronización según su tipo
 */
export type SyncItemData = SyncJsonData | SyncAttendanceData | SyncPhotoData;

/**
 * Item pendiente de sincronización
 */
export interface SyncItem {
  id: string;
  type: "sale" | "attendance" | "installation" | "expense" | "photo";
  data: SyncItemData;
  timestamp: number;
  retries: number;
  maxRetries: number;
  originalSize?: number;
  compressedSize?: number;
}

/**
 * Visita registrada a una página
 */
export interface PageVisit {
  id: string;
  path: string;
  timestamp: number;
  duration?: number;
  isOffline: boolean;
  cacheHit: boolean;
}

/**
 * Patrón de uso de página
 */
export interface UsagePattern {
  path: string;
  visits: number;
  avgDuration: number;
  lastVisit: number;
  priority: number;
  offlineAccess: number;
}

/**
 * Producto almacenado en caché para acceso offline
 */
export interface CachedProduct {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryId: string;
  imageUrl?: string;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Cliente almacenado en caché para acceso offline
 */
export interface CachedClient {
  id: string;
  phone?: string;
  address?: string;
  totalPurchases: number;
  createdAt: number;
  ci?: string;
  firstName: string;
  lastName: string;
  active: boolean;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Usuario almacenado en caché para acceso offline
 */
export interface CachedUser {
  id: string;
  ci: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId?: string;
  address?: string;
  phone?: string;
  image?: string;
  status: string;
  createdAt: number;
  branchId?: string;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Venta almacenada en caché para acceso offline
 */
export interface CachedSale {
  id: string;
  date: number;
  clientId?: string;
  clientName?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientCi?: string;
  sellerUserId: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: string;
  status: string;
  installationStatus: string;
  installationCost: number;
  saleDetails?: string;
  installationDetails?: string;
  installerId?: string;
  installerCommission: number;
  quotationId?: string;
  branchId?: string;
  installationScheduledAt?: number;
  installationAssignedAt?: number;
  installationCompletedAt?: number;
  createdAt: number;
  cashRecordId?: string;
  items?: Array<{
    id: string;
    saleId: string;
    productId: string;
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Instalación almacenada en caché para acceso offline
 */
export interface CachedInstallation {
  id: string;
  saleId?: string;
  vehicleId?: string;
  serviceType: string;
  shift?: string;
  installerCommission: number;
  scheduledAt: number;
  timeStart?: string;
  timeEnd?: string;
  status: string;
  assignedAt: number;
  completedAt?: number;
  completedBy?: string;
  startedAt?: number;
  startedBy?: string;
  clientName: string;
  clientPhone?: string;
  clientAddress?: string;
  clientId?: string;
  detalles?: string;
  notes?: string;
  installationDetails?: string;
  technicalDescription?: string;
  technicalDiagnosis?: string;
  workToDo?: string;
  extraChargesApplicable?: boolean;
  extraChargesNote?: string;
  createdAt: number;
  updatedAt: number;
  installationCost: number;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Asistencia almacenada en caché para acceso offline
 */
export interface CachedAttendance {
  id: string;
  userId: string;
  date: number;
  checkIn?: number;
  checkOut?: number;
  hoursWorked: number;
  status: string;
  notes?: string;
  location?: string;
  approvedBy?: string;
  approvedAt?: number;
  createdAt: number;
  updatedAt: number;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Gasto almacenado en caché para acceso offline
 */
export interface CachedExpense {
  id: string;
  date: number;
  description: string;
  amount: number;
  category: string;
  responsibleUserId: string;
  notes?: string;
  createdAt: number;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Registro de caja almacenado en caché para acceso offline
 */
export interface CachedCashRecord {
  id: string;
  date: number;
  openingBalance: number;
  cashIncome: number;
  cashExpenses: number;
  closingBalance: number;
  notes?: string;
  userId: string;
  branchId?: string;
  status: string;
  closedAt?: number;
  closedByUserId?: string;
  metadata?: Record<string, unknown>;
  createdAt: number;
  updatedAt?: number;
  cashCode?: string;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Nómina almacenada en caché para acceso offline
 */
export interface CachedPayroll {
  id: string;
  userId: string;
  periodStart: number;
  periodEnd: number;
  baseSalary: number;
  hoursWorked: number;
  hourlyRate: number;
  overtimeHours: number;
  overtimeRate: number;
  salesCommissions: number;
  installCommissions: number;
  bonuses: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  type: string;
  status: string;
  description?: string;
  notes?: string;
  paymentDate?: number;
  paymentMethod?: string;
  paymentBankName?: string;
  paymentAccountNumber?: string;
  paymentTransactionRef?: string;
  paymentCheckNumber?: string;
  paymentWalletName?: string;
  paymentWalletNumber?: string;
  paymentWalletReference?: string;
  paymentNotes?: string;
  createdAt: number;
  updatedAt: number;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Cotización almacenada en caché para acceso offline
 */
export interface CachedQuotation {
  id: string;
  date: number;
  clientId?: string;
  clientName?: string;
  clientPhone?: string;
  clientAddress?: string;
  sellerUserId: string;
  subtotal: number;
  tax: number;
  discount: number;
  installationCost: number;
  iva: number;
  installationDetail?: string;
  notes?: string;
  total: number;
  validUntil: number;
  status: string;
  convertedToSaleId?: string;
  createdAt: number;
  items?: Array<{
    id: string;
    quotationId: string;
    productId?: string;
    productName?: string;
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  lastSynced: number;
  isDirty: boolean;
}

/**
 * Compra almacenada en caché para acceso offline
 */
export interface CachedPurchase {
  id: string;
  date: number;
  supplierId: string;
  buyerUserId: string;
  subtotal: number;
  tax: number;
  total: number;
  status: string;
  createdAt: number;
  branchId: string;
  notes?: string;
  paymentMethod: string;
  items?: Array<{
    id: string;
    purchaseId: string;
    productId: string;
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  lastSynced: number;
  isDirty: boolean;
}
