import { z } from "zod";

export const PurchaseItemSchema = z.object({
  productId: z.string().min(1, "Debe seleccionar un producto"),
  productName: z.string().optional(),
  quantity: z.number().int().positive("La cantidad debe ser positiva"),
  receivedQuantity: z.number().int().min(0).optional(),
  price: z.number().positive("El precio debe ser positivo"),
  subtotal: z.number(),
});

export const PurchaseSchema = z.object({
  date: z.string().or(z.date()),
  supplierId: z.string().min(1, "Debe seleccionar un proveedor"),
  buyerUserId: z.string().min(1, "Debe seleccionar un comprador"),
  branchId: z.string().min(1, "Debe seleccionar una sucursal"),
  items: z
    .array(PurchaseItemSchema)
    .min(1, "Debe agregar al menos un producto"),
  subtotal: z.number(),
  tax: z.number().min(0).default(0),
  total: z.number().positive(),
  paymentMethod: z.enum(["efectivo", "transferencia", "qr"]),
  notes: z.string().nullable().optional(),
  status: z
    .enum(["borrador", "recibida", "parcial", "pagada", "anulada", "pendiente", "cancelada", "finalizado"])
    .default("borrador"),
});

export type PurchaseInput = z.infer<typeof PurchaseSchema>;
