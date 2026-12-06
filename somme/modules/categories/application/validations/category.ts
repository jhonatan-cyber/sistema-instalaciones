import { z } from "zod";

export const CategorySchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  description: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
});

export type CategoryInput = z.infer<typeof CategorySchema>;
