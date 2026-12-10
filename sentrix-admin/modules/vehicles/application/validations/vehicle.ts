import { z } from "zod";

export const VehicleSchema = z.object({
  placa: z.string().min(5, "La placa debe tener al menos 5 caracteres"),
  marca: z.string().min(2, "La marca debe tener al menos 2 caracteres"),
  modelo: z.string().min(2, "El modelo debe tener al menos 2 caracteres"),
  color: z.string().nullable().optional(),
  anio: z.coerce
    .number()
    .int()
    .min(1900, "Año inválido")
    .max(2100, "Año inválido")
    .nullable()
    .optional(),
  descripcion: z.string().nullable().optional(),
  operatorIds: z.array(z.string()).optional(),
});

export type VehicleInput = z.infer<typeof VehicleSchema>;
