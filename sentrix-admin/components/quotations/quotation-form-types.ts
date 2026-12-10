import { z } from "zod";
import type { UseFormReturn } from "react-hook-form";

export interface QuotationDraftItem {
  productId?: string | null;
  productCatalogId?: string | null;
  productName: string;
  quantity: number;
  price: number;
  subtotal?: number;
}

export interface QuotationDraftData {
  clientName?: string | null;
  clientPhone?: string | null;
  branchId?: string | null;
  items: QuotationDraftItem[];
  shippingCost?: number;
  installationCost?: number;
  installationDetail?: string | null;
  notes?: string | null;
}

export interface QuotationItemForm {
  productId: string | null;
  productCatalogId?: string | null;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
  isManual?: boolean;
}

export interface QuotationFormData {
  clientId: string | null;
  clientName: string;
  isClientManual: boolean;
  branchId: string;
  phone: string;
  items: QuotationItemForm[];
  discount: number;
  shippingCost: number;
  installationCost: number;
  iva: number;
  installationDetail: string;
  validUntil: Date;
  notes: string;
}

export type QuotationFormHandle = UseFormReturn<QuotationFormData>;

export const QuotationFormSchema = z.object({
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  isClientManual: z.boolean().default(false),
  branchId: z.string().optional(),
  phone: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        productCatalogId: z.string().optional(),
        productName: z.string().min(1, "El producto es requerido"),
        quantity: z.number().int().positive("La cantidad debe ser positiva"),
        price: z.number().min(0, "El precio debe ser positivo"),
        subtotal: z.number(),
        isManual: z.boolean().optional(),
      }),
    )
    .min(1, "Debe agregar al menos un producto"),
  discount: z.number().min(0).default(0),
  shippingCost: z.number().min(0).default(0),
  installationCost: z.number().min(0).default(0),
  iva: z.number().min(0).max(100).default(0),
  installationDetail: z.string().optional(),
  validUntil: z.date(),
  notes: z.string().optional(),
});
