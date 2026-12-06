import { z } from "zod";

export const CashRecordSchema = z.object({
  date: z.string().or(z.date()),
  openingBalance: z
    .number()
    .min(0, "El saldo inicial debe ser mayor o igual a 0"),
  cashIncome: z.number().min(0).default(0),
  cashExpenses: z.number().min(0).default(0),
  closingBalance: z.number(),
  notes: z.string().nullable().optional(),
  userId: z.string().min(1, "Debe seleccionar un usuario"),
  branchId: z.string().min(1, "Debe seleccionar una sucursal"),
});

export type CashRecordInput = z.infer<typeof CashRecordSchema>;
