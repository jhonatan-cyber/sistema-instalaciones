"use client"

import { useState } from "react"
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react"
import { toast } from "sonner"
import { ModalLayout } from "@/components/ui/modal-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiFetchJson } from "@/lib/api-config"

type RawRow = { productCode: string; branch: string; stock: number; purchasePrice?: number; salePrice?: number }
type Preview = {
  rows: Array<{ rowNumber: number; productName: string; branchName: string; currentStock: number; targetStock: number }>
  errors: Array<{ rowNumber: number; message: string }>
  canApply: boolean
}

const headerKey = (value: unknown) => String(value || "").trim().toLowerCase().replace(/[á]/g, "a").replace(/[í]/g, "i").replace(/[ _-]/g, "")
const aliases: Record<string, keyof RawRow> = {
  codigoproducto: "productCode", codigo: "productCode", productcode: "productCode",
  sucursal: "branch", branch: "branch", stock: "stock", cantidad: "stock",
  preciocompra: "purchasePrice", purchaseprice: "purchasePrice",
  precioventa: "salePrice", saleprice: "salePrice",
}

function rowsFromMatrix(matrix: unknown[][]): RawRow[] {
  const headers = (matrix[0] || []).map((header) => aliases[headerKey(header)])
  return matrix.slice(1).filter((row) => row.some((cell) => String(cell ?? "").trim())).map((row) => {
    const result: Partial<RawRow> = {}
    headers.forEach((key, index) => {
      if (key) (result as Record<string, unknown>)[key] = row[index]
    })
    return {
      productCode: String(result.productCode || ""), branch: String(result.branch || ""),
      stock: Number(result.stock),
      ...(result.purchasePrice ? { purchasePrice: Number(result.purchasePrice) } : {}),
      ...(result.salePrice ? { salePrice: Number(result.salePrice) } : {}),
    }
  })
}

async function readFile(file: File) {
  const { Workbook } = await import("exceljs")
  const workbook = new Workbook()
  if (file.name.toLowerCase().endsWith(".csv")) {
    const text = await file.text()
    const lines = text.split(/\r?\n/).filter(Boolean)
    return rowsFromMatrix(lines.map((line) => line.split(",").map((cell) => cell.trim())))
  }
  await workbook.xlsx.load(await file.arrayBuffer())
  const sheet = workbook.worksheets[0]
  if (!sheet) return []
  const matrix: unknown[][] = []
  sheet.eachRow((row) => matrix.push((row.values as unknown[]).slice(1)))
  return rowsFromMatrix(matrix)
}

export function InventoryImportDialog({ open, onOpenChange, onSuccess }: {
  open: boolean; onOpenChange: (open: boolean) => void; onSuccess: () => void
}) {
  const [rows, setRows] = useState<RawRow[]>([])
  const [preview, setPreview] = useState<Preview | null>(null)
  const [importId, setImportId] = useState("")
  const [loading, setLoading] = useState(false)

  async function chooseFile(file?: File) {
    if (!file) return
    try {
      setLoading(true)
      const parsed = await readFile(file)
      if (!parsed.length) throw new Error("El archivo no contiene filas")
      setRows(parsed); setPreview(null); setImportId(crypto.randomUUID())
      toast.success(`${parsed.length} filas cargadas`)
    } catch (error) {
      toast.error("No se pudo leer el archivo", { description: error instanceof Error ? error.message : undefined })
    } finally { setLoading(false) }
  }

  async function submit(dryRun: boolean) {
    try {
      setLoading(true)
      const result = await apiFetchJson<Preview & { applied?: number; duplicate?: boolean }>("/api/inventory/import", {
        method: "POST", body: JSON.stringify({ importId, dryRun, rows }),
      })
      if (dryRun) setPreview(result)
      else {
        toast.success(result.duplicate ? "La importación ya había sido aplicada" : `${result.applied} filas importadas`)
        onSuccess(); onOpenChange(false); setRows([]); setPreview(null)
      }
    } catch (error) {
      toast.error("Error al importar inventario", { description: error instanceof Error ? error.message : undefined })
    } finally { setLoading(false) }
  }

  async function downloadTemplate() {
    const { Workbook } = await import("exceljs")
    const workbook = new Workbook(); const sheet = workbook.addWorksheet("Inventario")
    sheet.addRow(["codigo_producto", "sucursal", "stock", "precio_compra", "precio_venta"])
    sheet.addRow(["PROD-001", "Sucursal Central", 10, 50, 75])
    sheet.columns.forEach((column) => { column.width = 20 })
    const blob = new Blob([await workbook.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a")
    anchor.href = url; anchor.download = "plantilla-inventario.xlsx"; anchor.click(); URL.revokeObjectURL(url)
  }

  return <ModalLayout
    open={open} onOpenChange={onOpenChange} title="Importar inventario"
    description="Actualiza el stock objetivo por código y sucursal, con validación antes de aplicar."
    icon={<UploadCloud className="h-5 w-5" />} maxWidth="4xl" headerColor="primary"
    actions={[
      { label: "Cerrar", onClick: () => onOpenChange(false), variant: "outline", disabled: loading },
      { label: preview?.canApply ? "Aplicar importación" : "Validar archivo", onClick: () => submit(!preview?.canApply), disabled: loading || !rows.length, loading },
    ]}
  >
    <div className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-dashed bg-muted/20 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div><p className="font-medium">Archivo XLSX o CSV</p><p className="text-xs text-muted-foreground">Máximo 1.000 filas. El stock indicado reemplaza el stock actual.</p></div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={downloadTemplate}><Download className="mr-2 h-4 w-4" />Plantilla</Button>
          <label className="inline-flex cursor-pointer items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <FileSpreadsheet className="mr-2 h-4 w-4" />Seleccionar
            <Input className="sr-only" type="file" accept=".xlsx,.csv" onChange={(event) => chooseFile(event.target.files?.[0])} />
          </label>
        </div>
      </div>
      {preview && <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border p-3"><h3 className="mb-2 font-semibold text-emerald-700">Filas válidas ({preview.rows.length})</h3><div className="max-h-64 overflow-auto divide-y">{preview.rows.map((row) => <div key={row.rowNumber} className="flex justify-between gap-3 py-2 text-xs"><span>{row.productName}<span className="block text-muted-foreground">{row.branchName}</span></span><strong>{row.currentStock} → {row.targetStock}</strong></div>)}</div></section>
        <section className="rounded-xl border p-3"><h3 className="mb-2 font-semibold text-destructive">Errores ({preview.errors.length})</h3>{preview.errors.length ? <div className="max-h-64 overflow-auto divide-y">{preview.errors.map((error) => <p key={`${error.rowNumber}-${error.message}`} className="py-2 text-xs"><strong>Fila {error.rowNumber}:</strong> {error.message}</p>)}</div> : <p className="text-xs text-muted-foreground">Archivo listo para aplicar.</p>}</section>
      </div>}
    </div>
  </ModalLayout>
}
