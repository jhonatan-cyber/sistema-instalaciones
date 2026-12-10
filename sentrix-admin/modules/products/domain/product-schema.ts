import { z } from "zod";

export const ProductSchema = z.object({
  code: z.string().optional(),
  name: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres"),
  sn: z.string().nullable().optional(),
  categoryId: z.string().min(1, "Debe seleccionar una categoría"),
  parentId: z.string().nullable().optional(),
  purchasePrice: z
    .number()
    .finite()
    .min(0, "El precio de compra no puede ser negativo")
    .max(9999999999.99),
  salePrice: z
    .number()
    .finite()
    .positive("El precio de venta debe ser positivo")
    .max(9999999999.99),
  stock: z
    .number()
    .int()
    .min(0, "El stock no puede ser negativo")
    .max(2147483647)
    .default(0),
  minimumStock: z
    .number()
    .int()
    .min(0, "El stock mínimo no puede ser negativo")
    .max(2147483647)
    .default(0),
  unit: z.string().default("unidad"),
  brandId: z.string().nullable().optional(),
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  nextArrivalDate: z
    .union([z.string(), z.date()])
    .refine(
      (value) => value === "" || Number.isFinite(new Date(value).getTime()),
      "Fecha de llegada inválida",
    )
    .nullable()
    .optional(),
  description: z.string().nullable().optional(),
  photo: z.string().nullable().optional(),
  photos: z.array(z.string().min(1)).default([]).optional(),
  supplierId: z.string().nullable().optional(),
  branchId: z.string().nullable().optional(),
  active: z.boolean().optional(),
});

export const CreateProductSchema = ProductSchema.extend({
  purchasePrice: ProductSchema.shape.purchasePrice.optional(),
  createdByUserId: z.string().nullable().optional(),
});
export const UpdateProductSchema = CreateProductSchema.partial();

export type ProductInput = z.infer<typeof ProductSchema>;
