import { z } from "zod";

export const SaleItemSchema = z.object({
  productId: z.string().min(1, "Debe seleccionar un producto"),
  quantity: z.number().int().positive("La cantidad debe ser positiva"),
  price: z.number().positive("El precio debe ser positivo"),
  subtotal: z.number(),
});

export const SaleSchema = z.object({
  date: z.string().or(z.date()),
  clientId: z.string().min(1, "Debe seleccionar un cliente"),
  sellerUserId: z.string().min(1, "Debe seleccionar un vendedor"),
  items: z.array(SaleItemSchema).min(1, "Debe agregar al menos un producto"),
  subtotal: z.number(),
  tax: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  total: z.number().positive(),
  paymentMethod: z.enum([
    "efectivo",
    "transferencia",
    "tarjeta",
    "qr",
    "cheque",
    "crédito",
    "mixto",
  ]),
  payments: z
    .array(
      z.object({
        method: z.string().min(1, "Método de pago requerido"),
        amount: z.number().positive("El monto debe ser mayor a 0"),
      }),
    )
    .optional(),
  status: z
    .enum(["completada", "pendiente", "cancelada"])
    .default("completada"),
});

export type SaleInput = z.infer<typeof SaleSchema>;
