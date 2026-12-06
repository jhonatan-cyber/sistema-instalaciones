import { z } from "zod";

export const SupplierSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  company: z.string().nullable().optional(),
  phone: z.string().min(7, "El teléfono debe tener al menos 7 caracteres"),
  email: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().email("Email inválido").nullable().optional(),
  ),
  address: z.string().nullable().optional(),
});

export type SupplierInput = z.infer<typeof SupplierSchema>;
