"use client"

import { useState } from "react"
import { FileSpreadsheet, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

interface ProductsExportButtonProps {
  categoryId?: string | null
  supplierId?: string | null
  branchId?: string | null
  search?: string
}

export function ProductsExportButton({
  categoryId,
  supplierId,
  branchId,
  search,
}: ProductsExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const params = new URLSearchParams()
      if (categoryId && categoryId !== "all") params.set("categoryId", categoryId)
      if (supplierId && supplierId !== "all") params.set("supplierId", supplierId)
      if (branchId && branchId !== "all") params.set("branchId", branchId)
      if (search) params.set("search", search)

      const response = await fetch(`/api/products/export?${params.toString()}`)

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err?.error ?? "Error al exportar")
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      const date = new Date().toISOString().split("T")[0]
      a.href = url
      a.download = `catalogo-productos-${date}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      toast.success("Catálogo exportado correctamente")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al exportar productos")
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Button
      onClick={handleExport}
      variant="outline"
      className="rounded-full w-full sm:w-auto"
      disabled={isExporting}
      title="Exportar catálogo a Excel"
    >
      {isExporting ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <FileSpreadsheet className="mr-2 h-4 w-4" />
      )}
      {isExporting ? "Exportando..." : "Exportar Excel"}
    </Button>
  )
}
