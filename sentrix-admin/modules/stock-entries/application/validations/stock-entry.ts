import { z } from "zod";

export const StockEntrySchema = z.object({
  id: z.string().optional(),
  productId: z.string().min(1, "ID de producto requerido"),
  quantity: z.number().int().min(-999999, "La cantidad debe estar entre -999999 y 999999"),
  purchasePrice: z.number().min(0, "El precio de compra no puede ser negativo").optional(),
  salePrice: z.number().min(0, "El precio de venta no puede ser negativo").optional(),
  paymentMethod: z.enum(["efectivo", "transferencia", "qr"]).optional(),
  reason: z
    .string()
    .min(1, "La razon es requerida")
    .max(500, "La razon no puede exceder 500 caracteres"),
  notes: z
    .string()
    .max(1000, "Las notas no pueden exceder 1000 caracteres")
    .optional(),
  userId: z.string().min(1, "ID de usuario requerido"),
  branchId: z.string().nullable().optional(),
  originBranchId: z.string().nullable().optional(),
});

export type StockEntryFormData = z.infer<typeof StockEntrySchema>;
