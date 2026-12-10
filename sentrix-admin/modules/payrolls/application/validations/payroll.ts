import { z } from "zod";

export const PayrollSchema = z.object({
  userId: z.string().min(1, "Debe seleccionar un empleado"),
  periodStart: z.string().or(z.date()),
  periodEnd: z.string().or(z.date()),
  baseSalary: z.number().min(0).default(0),
  hoursWorked: z.number().min(0).default(0),
  hourlyRate: z.number().min(0).default(0),
  overtimeHours: z.number().min(0).default(0),
  overtimeRate: z.number().min(0).default(0),
  salesCommissions: z.number().min(0).default(0),
  installCommissions: z.number().min(0).default(0),
  bonuses: z.number().min(0).default(0),
  deductions: z.number().min(0).default(0),
  grossPay: z.number().min(0),
  netPay: z.number().min(0),
  type: z.enum(["monthly", "weekly", "biweekly", "extra"]).default("monthly"),
  status: z.enum(["pending", "approved", "paid"]).default("pending"),
  description: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  paymentDate: z.string().or(z.date()).nullable().optional(),
});

export type PayrollInput = z.infer<typeof PayrollSchema>;
