import { z } from "zod";

export const BrandSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  logo: z.string().nullable().optional(),
});

export type BrandInput = z.infer<typeof BrandSchema>;
