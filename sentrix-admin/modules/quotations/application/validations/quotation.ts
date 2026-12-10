import { z } from "zod";

export const QuotationItemSchema = z.object({
  productId: z.string().nullable().optional(),
  productName: z.string().optional(),
  quantity: z.number().int().positive("La cantidad debe ser positiva"),
  price: z.number().positive("El precio debe ser positivo"),
  subtotal: z.number(),
});

export const QuotationSchema = z.object({
  date: z.string().or(z.date()),
  clientId: z.string().nullable().optional(),
  clientName: z.string().optional(),
  clientPhone: z.string().optional(),
  sellerUserId: z.string().min(1, "Debe seleccionar un vendedor"),
  items: z
    .array(QuotationItemSchema)
    .min(1, "Debe agregar al menos un producto"),
  subtotal: z.number(),
  tax: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  shippingCost: z.number().min(0).default(0).optional(),
  installationCost: z.number().min(0).default(0).optional(),
  iva: z.number().min(0).max(100).default(16).optional(),
  installationDetail: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  total: z.number().positive(),
  validUntil: z.string().or(z.date()),
  status: z.enum(["activa", "vencida", "convertida"]).default("activa"),
});

export type QuotationInput = z.infer<typeof QuotationSchema>;
