import { z } from "zod";

export const SaleFormSchema = z.object({
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  clientPhone: z.string().optional(),
  clientAddress: z.string().optional(),
  clientCi: z.string().optional(),
  branchId: z.string().optional(),
  phone: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "El producto es requerido"),
        productName: z.string().min(1, "El producto es requerido"),
        quantity: z.number().int().positive("La cantidad debe ser positiva"),
        price: z.number().min(0, "El precio debe ser positivo"),
        priceType: z
          .enum(["installer", "customer", "custom"])
          .nullable()
          .optional(),
        subtotal: z.number(),
        serialNumbers: z
          .string()
          .optional()
          .transform((value) => (value ? value.trim().toUpperCase() : "")),
      }),
    )
    .min(1, "Debe agregar al menos un producto"),
  discount: z.number().min(0).default(0),
  iva: z.number().min(0).max(100).default(0),
  paymentMethod: z.string().min(1, "El método de pago es requerido"),
  payments: z
    .array(
      z.object({
        method: z.string().min(1),
        amount: z.number().min(0),
      }),
    )
    .optional(),
  saleDetails: z.string().optional(),
  notes: z
    .string()
    .max(2000, "La nota no puede superar los 2000 caracteres")
    .optional(),
  isManualClient: z.boolean().default(false),
});

export type SaleFormData = z.infer<typeof SaleFormSchema>;

export interface SaleItemForm {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  priceType?: "installer" | "customer" | "custom" | null;
  subtotal: number;
  serialNumbers: string;
}

export const EMPTY_ITEM: SaleItemForm = {
  productId: "",
  productName: "",
  quantity: 1,
  price: 0,
  priceType: null,
  subtotal: 0,
  serialNumbers: "",
};

export function getDefaultValues(
  overrides?: Partial<SaleFormData>,
): SaleFormData {
  return {
    clientId: "",
    clientName: "",
    clientPhone: "",
    clientAddress: "",
    clientCi: "",
    branchId: "",
    phone: "",
    items: [EMPTY_ITEM],
    discount: 0,
    iva: 0,
    paymentMethod: "efectivo",
    payments: [{ method: "efectivo", amount: 0 }],
    saleDetails: "",
    notes: "",
    isManualClient: false,
    ...overrides,
  };
}
