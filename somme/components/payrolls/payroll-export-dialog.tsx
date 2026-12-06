"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Download, FileText, FileSpreadsheet, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface PayrollExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PayrollExportDialog({ open, onOpenChange }: PayrollExportDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [format, setFormat] = useState<"pdf" | "excel">("pdf")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [includeDetails, setIncludeDetails] = useState(true)
  const [includeDeductions, setIncludeDeductions] = useState(true)
  const [includeBonuses, setIncludeBonuses] = useState(true)

  const handleExport = async () => {
    if (!startDate || !endDate) {
      toast.error("Selecciona un rango de fechas")
      return
    }

    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.append("startDate", startDate)
      params.append("endDate", endDate)
      params.append("format", format)
      params.append("includeDetails", includeDetails.toString())
      params.append("includeDeductions", includeDeductions.toString())
      params.append("includeBonuses", includeBonuses.toString())

      const response = await fetch(`/api/payrolls/export?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error("Error al exportar planillas")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `planillas_${startDate}_${endDate}.${format === "pdf" ? "pdf" : "xlsx"}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success("Planillas exportadas correctamente")
      onOpenChange(false)
    } catch (error) {
      toast.error("Error al exportar planillas")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-hidden p-0" showCloseButton={false}>
        <DialogHeader className="bg-gradient-to-r from-primary to-primary/90 text-primary-foreground px-6 py-5 -mx-6 -mt-6 mb-4">
          <div className="flex items-center gap-3 px-6 pt-6">
            <div className="p-2 bg-primary-foreground/20 rounded-lg">
              <Download className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">Exportar Planillas</DialogTitle>
              <p className="text-sm text-primary-foreground/80 mt-1">
                Genera un reporte de planillas en PDF o Excel
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto max-h-[calc(90vh-200px)] px-6 py-4 space-y-5">
          <div className="space-y-2">
            <Label>Formato de Exportación</Label>
            <Select value={format} onValueChange={(value: "pdf" | "excel") => setFormat(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pdf">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    PDF
                  </div>
                </SelectItem>
                <SelectItem value="excel">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Fecha Inicio</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Fecha Fin</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t">
            <Label>Incluir en el Reporte</Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="details"
                  checked={includeDetails}
                  onCheckedChange={(checked) => setIncludeDetails(checked as boolean)}
                />
                <label
                  htmlFor="details"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Detalles de empleados
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="deductions"
                  checked={includeDeductions}
                  onCheckedChange={(checked) => setIncludeDeductions(checked as boolean)}
                />
                <label
                  htmlFor="deductions"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Deducciones
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="bonuses"
                  checked={includeBonuses}
                  onCheckedChange={(checked) => setIncludeBonuses(checked as boolean)}
                />
                <label
                  htmlFor="bonuses"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Bonificaciones
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-row justify-center gap-3 pt-4 border-t px-6 pb-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-w-[120px] rounded-full flex-1 sm:flex-initial"
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleExport}
            disabled={isLoading}
            className="rounded-full bg-green-600 hover:bg-green-700 flex-1 sm:flex-initial"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Exportando...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Exportar
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
