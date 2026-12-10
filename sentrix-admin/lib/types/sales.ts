import type { Branch, Client } from "./common";
import type { InstallationKit } from "./installations";
import type { Product } from "./products";
import type { Quotation } from "./quotations";
import type { User } from "./users";
import type { Vehicle } from "./vehicles";

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  product?: Product;
  productName?: string;
  quantity: number;
  price: number;
  priceType?: "installer" | "customer" | "custom" | null;
  subtotal: number;
  serialNumbers?: string[];
}

export interface Sale {
  id: string;
  date: Date | string;
  clientId: string | null;
  client?: Client;
  clientName?: string;
  clientPhone?: string | null;
  clientAddress?: string | null;
  clientCi?: string | null;
  sellerUserId: string;
  seller?: User;
  sellerName?: string;
  branchId?: string | null;
  branch?: Branch;
  branchName?: string;
  items: SaleItem[];
  subtotal: number;
  installationCost: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: string;
  payments?: { method: string; amount: number }[];
  saleDetails?: string;
  installationDetails?: string;
  notes?: string | null;
  installerId?: string | null;
  installer?: User;
  installerName?: string;
  installers?: User[];
  installerCommission: number;
  vehicleId?: string | null;
  vehicle?: Vehicle;
  timeStart?: string;
  timeEnd?: string;
  status: string;
  installationStatus?: string;
  installationScheduledAt?: Date | string;
  installationAssignedAt?: Date | string;
  installationCompletedAt?: Date | string;
  startedAt?: Date | string;
  startedBy?: User;
  completedAt?: Date | string;
  completedBy?: User;
  quotationId?: string;
  quotation?: Quotation;
  createdAt: Date;
  // Campos adicionales para instalaciones
  installationId?: string;
  isInstallationOnly?: boolean;
  // Nuevos campos para tipos de servicio
  serviceType?: string; // "installation" | "technical_visit"
  shift?: string; // "morning" | "afternoon"
  technicalDescription?: string;
  technicalDiagnosis?: string;
  workToDo?: string;
  extraChargesApplicable?: boolean;
  extraChargesNote?: string;
  // Campos para instalaciones completadas
  usedProducts?: Array<{
    productId: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  warrantyPhotoUrl?: string;
  completionNotes?: string;
  // Kits de instalación asociados
  kits?: {
    kit: InstallationKit;
    quantity: number;
    unitPrice: number;
  }[];
}

export interface InstallationRow {
  id: string;
  saleId?: string | null;
  sale?: Partial<Sale> | null;
  scheduledAt?: string;
  clientId?: string | null;
  client?: Client;
  clientName?: string;
  clientPhone?: string;
  clientAddress?: string;
  installers?: User[];
  installerCommission?: number;
  vehicleId?: string | null;
  vehicle?: Vehicle;
  timeStart?: string | null;
  timeEnd?: string | null;
  installationCost?: number;
  status?: string;
  installationDetails?: string | null;
  startedAt?: string | null;
  startedBy?: User | null;
  completedAt?: string | null;
  completedBy?: User | null;
  notes?: string | null;
  usedProducts?: Sale["usedProducts"];
  warrantyPhotoUrl?: string | null;
  serviceType?: string;
  shift?: string | null;
  technicalDescription?: string | null;
  technicalDiagnosis?: string | null;
  kits?: Sale["kits"];
  createdBy?: string | null;
  createdAt?: string;
  workToDo?: string | null;
  extraChargesApplicable?: boolean;
  extraChargesNote?: string | null;
  updatedAt?: string;
}
