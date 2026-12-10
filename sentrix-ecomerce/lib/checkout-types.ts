import { z } from "zod"

export const checkoutSchema = z
  .object({
    name: z.string().min(1, "Nombre requerido"),
    email: z
      .union([z.string().email("Email inválido"), z.literal("")])
      .optional(),
    phone: z.string().min(1, "Teléfono requerido"),
    address: z.string().optional(),
    deliveryMethod: z.enum(["pickup", "delivery"]),
    branchId: z.string().optional(),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.deliveryMethod === "delivery" && !data.address?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["address"],
        message: "Dirección requerida para envíos",
      })
    }

    if (data.deliveryMethod === "pickup" && !data.branchId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["branchId"],
        message: "Selecciona una sucursal para recoger tu pedido",
      })
    }
  })

// Tipo derivado del schema: evita incompatibilidades de zodResolver con opcionales de Zod 4.
export type CheckoutFormValues = z.infer<typeof checkoutSchema>

export type StoreBranch = {
  id: string
  name: string
  address?: string | null
  phone?: string | null
  email?: string | null
  type: string
}

export type PickupConfirmationNotice = {
  orderId: string
  branchName: string
  branchAddress: string
  mapsUrl: string
  mapsEmbedUrl: string
  requiresPayment: boolean
}

export type DeliveryConfirmationNotice = {
  orderId: string
  orderCode: string
}

export type PendingOrderNotice = {
  localId: string
  message: string
}

export type FinalizeOrderOptions = { allowWithoutPayment: boolean }

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : ""
      const [, base64Payload = ""] = result.split(",", 2)
      resolve(base64Payload)
    }
    reader.onerror = () => reject(new Error("No se pudo leer el voucher"))
    reader.readAsDataURL(file)
  })
}

export const MAX_VOUCHER_SIZE_BYTES = 5 * 1024 * 1024
