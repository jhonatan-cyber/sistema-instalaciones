import { z } from "zod";

export const BranchSchema = z.object({
  id: z.string().uuid("ID de sucursal inválido").optional(),
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().email("Email inválido").nullable().optional(),
  ),
  type: z.enum(["branch", "warehouse"]).default("branch"),
});

export type BranchInput = z.infer<typeof BranchSchema>;
