import { z } from "zod";

export const ExpenseSchema = z.object({
  date: z.string().or(z.date()),
  time: z.string().optional().default("00:00"),
  description: z
    .string()
    .min(3, "La descripción debe tener al menos 3 caracteres"),
  amount: z.number().positive("El monto debe ser positivo"),
  category: z.string().min(2, "La categoría es requerida"),
  responsibleUserId: z.string().min(1, "Debe seleccionar un responsable"),
  branchId: z.string().min(1, "La sucursal es requerida"),
  notes: z.string().nullable().optional(),
});

export type ExpenseInput = z.infer<typeof ExpenseSchema>;
