import { z } from "zod";

export const InstallationKitSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(1, "El nombre es requerido")
    .max(200, "El nombre no puede exceder 200 caracteres"),
  description: z.string().max(1000).optional().default(""),
  price: z.number().min(0, "El precio debe ser mayor o igual a 0"),
  components: z
    .array(
      z.object({
        name: z.string().min(1, "El nombre del componente es requerido"),
        quantity: z.number().min(1, "La cantidad debe ser al menos 1"),
        productId: z.string().optional(),
      }),
    )
    .min(1, "Debe haber al menos un componente"),
  features: z.array(z.string()).optional(),
  warranty: z.string().optional(),
  installationIncluded: z.boolean().default(true),
  status: z.enum(["active", "inactive", "discontinued"]).default("active"),
});

export type InstallationKitInput = z.infer<typeof InstallationKitSchema>;
