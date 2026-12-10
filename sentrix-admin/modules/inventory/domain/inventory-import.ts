import { z } from "zod"

export const InventoryImportRowSchema = z.object({
  productCode: z.string().trim().min(1, "Código requerido"),
  branch: z.string().trim().min(1, "Sucursal requerida"),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo"),
  purchasePrice: z.coerce.number().positive().optional(),
  salePrice: z.coerce.number().positive().optional(),
})

export const InventoryImportSchema = z.object({
  importId: z.string().uuid(),
  dryRun: z.boolean().default(true),
  rows: z.array(z.unknown()).min(1).max(1000),
})

export type InventoryImportRow = z.infer<typeof InventoryImportRowSchema>

export function validateInventoryImportRows(rows: unknown[]) {
  const valid: Array<InventoryImportRow & { rowNumber: number }> = []
  const errors: Array<{ rowNumber: number; message: string }> = []
  const keys = new Set<string>()
  rows.forEach((row, index) => {
    const parsed = InventoryImportRowSchema.safeParse(row)
    const rowNumber = index + 2
    if (!parsed.success) {
      errors.push({ rowNumber, message: parsed.error.issues[0]?.message || "Fila inválida" })
      return
    }
    const key = `${parsed.data.productCode.toLowerCase()}::${parsed.data.branch.toLowerCase()}`
    if (keys.has(key)) {
      errors.push({ rowNumber, message: "Producto y sucursal repetidos en el archivo" })
      return
    }
    keys.add(key)
    valid.push({ ...parsed.data, rowNumber })
  })
  return { valid, errors }
}
