import { z } from "zod";

export const UserSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  role: z.enum(["admin", "vendedor", "compras", "supervisor", "invitado"]),
  status: z.enum(["active", "inactive"]).default("active"),
});

export type UserInput = z.infer<typeof UserSchema>;
