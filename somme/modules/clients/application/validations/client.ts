import { z } from "zod";

export const ClientSchema = z.object({
  firstName: z.string().min(1, "El nombre es requerido"),
  lastName: z.string().min(1, "El apellido es requerido"),
  ci: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  creditLimit: z.number().min(0).optional(),
});

export type ClientInput = z.infer<typeof ClientSchema>;
