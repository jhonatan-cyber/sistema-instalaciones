import { z } from "zod";

export const PayrollSettingsSchema = z.object({
  userId: z.string().min(1, "Debe seleccionar un empleado"),
  salaryType: z.enum(["monthly", "hourly", "daily"]).default("monthly"),
  baseSalary: z.number().min(0).default(0),
  hourlyRate: z.number().min(0).default(0),
  standardHoursPerDay: z.number().min(0).default(8),
  standardDaysPerWeek: z.number().int().min(0).default(5),
  overtimeEnabled: z.boolean().default(true),
  overtimeMultiplier: z.number().min(1).default(1.5),
  salesCommissionRate: z.number().min(0).default(0),
  installCommissionRate: z.number().min(0).default(0),
  taxRate: z.number().min(0).default(0),
  socialSecurityRate: z.number().min(0).default(0),
  transportAllowance: z.number().min(0).default(0),
  foodAllowance: z.number().min(0).default(0),
});

export type PayrollSettingsInput = z.infer<typeof PayrollSettingsSchema>;
