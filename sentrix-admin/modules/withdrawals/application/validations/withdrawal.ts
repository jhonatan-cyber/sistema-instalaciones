import { z } from "zod";

const ProductWithdrawalSchema = z.object({
  productId: z.string().min(1, "ID de producto requerido"),
  quantity: z.number().int().min(1, "La cantidad debe ser al menos 1"),
});

export const WithdrawalSchema = z.object({
  id: z.string().optional(),
  products: z.array(ProductWithdrawalSchema).min(1, "Debe agregar al menos un producto"),
  reason: z
    .string()
    .min(1, "La razón es requerida")
    .max(500, "La razón no puede exceder 500 caracteres"),
  notes: z
    .string()
    .max(1000, "Las notas no pueden exceder 1000 caracteres")
    .optional(),
  userId: z.string().min(1, "Debe seleccionar quién recibe el producto"),
  branchId: z.string().nullable().optional(),
  status: z.enum(["pending", "completed", "cancelled"]).default("completed"),
});

export type WithdrawalFormData = z.infer<typeof WithdrawalSchema>;

export const WithdrawalUpdateSchema = z.object({
  products: z.array(
    z.object({
      productId: z.string().min(1, "ID de producto requerido").optional(),
      quantity: z
        .number()
        .int()
        .min(1, "La cantidad debe ser al menos 1")
        .optional(),
    })
  ).optional(),
  reason: z
    .string()
    .min(1, "La razón es requerida")
    .max(500, "La razón no puede exceder 500 caracteres")
    .optional(),
  notes: z
    .string()
    .max(1000, "Las notas no pueden exceder 1000 caracteres")
    .optional()
    .nullable(),
  userId: z.string().optional(),
  status: z.enum(["pending", "completed", "cancelled"]).optional(),
});

export type WithdrawalUpdateData = z.infer<typeof WithdrawalUpdateSchema>;
