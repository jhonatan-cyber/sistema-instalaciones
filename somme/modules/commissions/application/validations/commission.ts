import { z } from "zod";

export const CommissionSchema = z.object({
  sellerId: z.string().min(1, "Debe seleccionar un vendedor"),
  saleId: z.string().min(1, "Debe seleccionar una venta"),
  amount: z.number().positive("El monto debe ser positivo"),
  percentage: z
    .number()
    .min(0)
    .max(100, "El porcentaje debe estar entre 0 y 100"),
  date: z.string().or(z.date()),
  status: z.enum(["completada", "pendiente"]).default("pendiente"),
});

export type CommissionInput = z.infer<typeof CommissionSchema>;
