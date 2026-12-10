"use client"

import { useEffect, useState } from "react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  BookmarkPlus,
  Download,
  RefreshCw,
  GitCompareArrows,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge"
import { toLocalDateStr } from "@/lib/format-utils"

const MONTHS = [
  { value: "0", label: "Enero" },
  { value: "1", label: "Febrero" },
  { value: "2", label: "Marzo" },
  { value: "3", label: "Abril" },
  { value: "4", label: "Mayo" },
  { value: "5", label: "Junio" },
  { value: "6", label: "Julio" },
  { value: "7", label: "Agosto" },
  { value: "8", label: "Septiembre" },
  { value: "9", label: "Octubre" },
  { value: "10", label: "Noviembre" },
  { value: "11", label: "Diciembre" },
]

const QUARTERS = [
  { value: "0", label: "Q1 — Ene · Feb · Mar" },
  { value: "1", label: "Q2 — Abr · May · Jun" },
  { value: "2", label: "Q3 — Jul · Ago · Sep" },
  { value: "3", label: "Q4 — Oct · Nov · Dic" },
]

const BIMESTERS = [
  { value: "0", label: "B1 — Ene · Feb" },
  { value: "1", label: "B2 — Mar · Abr" },
  { value: "2", label: "B3 — May · Jun" },
  { value: "3", label: "B4 — Jul · Ago" },
  { value: "4", label: "B5 — Sep · Oct" },
  { value: "5", label: "B6 — Nov · Dic" },
]

function getYearOptions() {
  const current = new Date().getFullYear()
  return Array.from({ length: 5 }, (_, i) => current - i)
}

interface ReportFiltersProps {
  viewKey?: string
  startDate: string
  endDate: string
  selectedBranch: string
  branches: Array<{ id: string; name: string }>
  onStartDateChange: (date: string) => void
  onEndDateChange: (date: string) => void
  onBranchChange: (branchId: string) => void
  onExport?: () => void
  onExportExcel?: () => void
  onRefresh?: () => void
  showComparison?: boolean
  comparisonEnabled?: boolean
  onComparisonToggle?: () => void
  compareStartDate?: string
  compareEndDate?: string
  onCompareStartDateChange?: (date: string) => void
  onCompareEndDateChange?: (date: string) => void
  additionalFilters?: React.ReactNode
  isLoading?: boolean
}

export function ReportFilters({
  viewKey,
  startDate,
  endDate,
  selectedBranch,
  branches,
  onStartDateChange,
  onEndDateChange,
  onBranchChange,
  onExport,
  onExportExcel,
  onRefresh,
  showComparison = false,
  comparisonEnabled = false,
  onComparisonToggle,
  compareStartDate,
  compareEndDate,
  onCompareStartDateChange,
  onCompareEndDateChange,
  additionalFilters,
  isLoading = false,
}: ReportFiltersProps) {
  type SavedView = { id: string; name: string; startDate: string; endDate: string; branch: string }
  const namespace = viewKey ?? "report"
  const storageKey = `somme:report-views:${namespace}`
  const [savedViews, setSavedViews] = useState<SavedView[]>([])
  const [selectedView, setSelectedView] = useState("")

  useEffect(() => {
    try {
      setSavedViews(JSON.parse(localStorage.getItem(storageKey) || "[]"))
      const params = new URLSearchParams(window.location.search)
      if (viewKey) {
        const start = params.get(`${namespace}Start`)
        const end = params.get(`${namespace}End`)
        const branch = params.get(`${namespace}Branch`)
        if (start) onStartDateChange(start)
        if (end) onEndDateChange(end)
        if (branch) onBranchChange(branch)
      }
    } catch {
      setSavedViews([])
    }
    // Restore once for this report namespace.
  }, [storageKey]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!viewKey) return
    params.set(`${namespace}Start`, startDate)
    params.set(`${namespace}End`, endDate)
    params.set(`${namespace}Branch`, selectedBranch)
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`)
  }, [viewKey, namespace, startDate, endDate, selectedBranch])

  const persistViews = (views: SavedView[]) => {
    setSavedViews(views)
    localStorage.setItem(storageKey, JSON.stringify(views))
  }

  const saveCurrentView = () => {
    const id = crypto.randomUUID()
    const name = `Vista ${savedViews.length + 1} · ${startDate}–${endDate}`
    persistViews([
      ...savedViews,
      { id, name, startDate, endDate, branch: selectedBranch },
    ]);
    setSelectedView(id)
  };

  const applySavedView = (id: string) => {
    setSelectedView(id)
    const view = savedViews.find((candidate) => candidate.id === id)
    if (!view) return
    onStartDateChange(view.startDate)
    onEndDateChange(view.endDate)
    onBranchChange(view.branch)
  }

  const deleteSelectedView = () => {
    if (!selectedView) return
    persistViews(savedViews.filter((view) => view.id !== selectedView))
    setSelectedView("")
  }

  const [quarterPickerOpen, setQuarterPickerOpen] = useState(false)
  const [selectedQuarter, setSelectedQuarter] = useState(() => String(Math.floor(new Date().getMonth() / 3)))
  const [selectedQuarterYear, setSelectedQuarterYear] = useState(() => String(new Date().getFullYear()))

  const [bimesterPickerOpen, setBimesterPickerOpen] = useState(false)
  const [selectedBimester, setSelectedBimester] = useState(() => String(Math.floor(new Date().getMonth() / 2)))
  const [selectedBimesterYear, setSelectedBimesterYear] = useState(() => String(new Date().getFullYear()))

  const years = getYearOptions()

  const applyQuarter = (q: string, y: string) => {
    const qi = Number(q), yi = Number(y)
    onStartDateChange(toLocalDateStr(new Date(yi, qi * 3, 1)))
    onEndDateChange(toLocalDateStr(new Date(yi, qi * 3 + 3, 0)))
    setQuarterPickerOpen(false)
  }

  const applyBimester = (b: string, y: string) => {
    const bi = Number(b), yi = Number(y)
    onStartDateChange(toLocalDateStr(new Date(yi, bi * 2, 1)))
    onEndDateChange(toLocalDateStr(new Date(yi, bi * 2 + 2, 0)))
    setBimesterPickerOpen(false)
  }

  const setPreset = (type: "today" | "week" | "month" | "prevmonth" | "quarter" | "bimester" | "year") => {
    if (type === "quarter") {
      setQuarterPickerOpen((v) => !v)
      setBimesterPickerOpen(false)
      return
    }
    if (type === "bimester") {
      setBimesterPickerOpen((v) => !v)
      setQuarterPickerOpen(false)
      return
    }
    setQuarterPickerOpen(false)
    setBimesterPickerOpen(false)
    const now = new Date()
    const today = toLocalDateStr(now)
    switch (type) {
      case "today":
        onStartDateChange(today); onEndDateChange(today); break
      case "week": {
        const s = new Date(now); s.setDate(now.getDate() - 7)
        onStartDateChange(toLocalDateStr(s)); onEndDateChange(today); break
      }
      case "month": {
        const s = new Date(now.getFullYear(), now.getMonth(), 1)
        onStartDateChange(toLocalDateStr(s)); onEndDateChange(today); break
      }
      case "prevmonth": {
        const s = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        const e = new Date(now.getFullYear(), now.getMonth(), 0)
        onStartDateChange(toLocalDateStr(s)); onEndDateChange(toLocalDateStr(e)); break
      }
      case "year": {
        const s = new Date(now.getFullYear(), 0, 1)
        onStartDateChange(toLocalDateStr(s)); onEndDateChange(today); break
      }
    }
  }

  // Helpers comparación
  const parseMonthYear = (dateStr?: string) => {
    if (!dateStr)
      return {
        month: String(new Date().getMonth()),
        year: String(new Date().getFullYear()),
      };
    const d = new Date(dateStr)
    return { month: String(d.getMonth()), year: String(d.getFullYear()) }
  };

  const compareFrom = parseMonthYear(compareStartDate)
  const compareTo = parseMonthYear(compareEndDate)

  const handleCompareFromChange = (month: string, year: string) => {
    if (!onCompareStartDateChange) return
    onCompareStartDateChange(toLocalDateStr(new Date(Number(year), Number(month), 1)))
  }

  const handleCompareToChange = (month: string, year: string) => {
    if (!onCompareEndDateChange) return
    onCompareEndDateChange(toLocalDateStr(new Date(Number(year), Number(month) + 1, 0)))
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle>Filtros de Reporte</CardTitle>
            <CardDescription>
              Selecciona el período y parámetros para generar el reporte
            </CardDescription>
          </div>
          {showComparison && onComparisonToggle && (
            <Button
              variant={comparisonEnabled ? "default" : "outline"}
              size="sm"
              onClick={onComparisonToggle}
              className="gap-2 rounded-full"
            >
              <GitCompareArrows className="h-4 w-4" />
              {comparisonEnabled ? "Comparando meses" : "Comparar meses"}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Presets rápidos */}
        <div className="flex flex-wrap gap-2 items-center">
          {(
            [
              "today",
              "week",
              "month",
              "prevmonth",
              "quarter",
              "bimester",
              "year",
            ] as const
          ).map((p) => (
            <Badge
              key={p}
              variant={
                (p === "quarter" && quarterPickerOpen) ||
                (p === "bimester" && bimesterPickerOpen)
                  ? "default"
                  : "outline"
              }
              className="cursor-pointer hover:bg-accent"
              onClick={() => setPreset(p)}
            >
              {
                {
                  today: "Hoy",
                  week: "Última semana",
                  month: "Este mes",
                  prevmonth: "Mes anterior",
                  quarter: "Trimestre ▾",
                  bimester: "Bimestre ▾",
                  year: "Este año",
                }[p]
              }
            </Badge>
          ))}
        </div>

        {/* Selector de trimestre */}
        {quarterPickerOpen && (
          <div className="p-4 bg-muted/40 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Selecciona el trimestre:</p>
              <button aria-label="Cerrar selector de trimestre" onClick={() => setQuarterPickerOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex flex-col gap-1 min-w-[200px]">
                <Label className="text-xs text-muted-foreground">
                  Trimestre
                </Label>
                <Select value={selectedQuarter} onValueChange={setSelectedQuarter}>
                  <SelectTrigger className="rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUARTERS.map((q) => (
                      <SelectItem key={q.value} value={q.value}>
                        {q.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1 w-[100px]">
                <Label className="text-xs text-muted-foreground">Año</Label>
                <Select value={selectedQuarterYear} onValueChange={setSelectedQuarterYear}>
                  <SelectTrigger className="rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button size="sm" className="rounded-full" onClick={() => applyQuarter(selectedQuarter, selectedQuarterYear)}>
                Aplicar
              </Button>
            </div>
          </div>
        )}

        {/* Selector de bimestre */}
        {bimesterPickerOpen && (
          <div className="p-4 bg-muted/40 rounded-xl border space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Selecciona el bimestre:</p>
              <button aria-label="Cerrar selector de bimestre" onClick={() => setBimesterPickerOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex flex-col gap-1 min-w-[200px]">
                <Label className="text-xs text-muted-foreground">
                  Bimestre
                </Label>
                <Select value={selectedBimester} onValueChange={setSelectedBimester}>
                  <SelectTrigger className="rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BIMESTERS.map((b) => (
                      <SelectItem key={b.value} value={b.value}>
                        {b.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1 w-[100px]">
                <Label className="text-xs text-muted-foreground">Año</Label>
                <Select value={selectedBimesterYear} onValueChange={setSelectedBimesterYear}>
                  <SelectTrigger className="rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button size="sm" className="rounded-full" onClick={() => applyBimester(selectedBimester, selectedBimesterYear)}>
                Aplicar
              </Button>
            </div>
          </div>
        )}

        {/* Filtros principales */}
        <div className="grid gap-4 md:grid-cols-5">
          <div>
            <Label>Fecha Inicio</Label>
            <Input type="date" value={startDate} onChange={(e) => onStartDateChange(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Fecha Fin</Label>
            <Input type="date" value={endDate} onChange={(e) => onEndDateChange(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Sucursal</Label>
            <Select value={selectedBranch} onValueChange={onBranchChange}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las sucursales</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {additionalFilters && (
            <div className="md:col-span-2">{additionalFilters}</div>
          )}

          {!additionalFilters && (
            <div className="flex items-end gap-2 md:col-span-2">
              {onRefresh && (
                <Button onClick={onRefresh} variant="outline" className="flex-1" disabled={isLoading}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                  Actualizar
                </Button>
              )}
              {onExport && (
                <Button onClick={onExport} variant="default" className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Exportar PDF
                </Button>
              )}
              {onExportExcel && (
                <Button onClick={onExportExcel} variant="outline" className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Excel
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Selectores de meses a comparar */}
        {comparisonEnabled && (
          <div className="p-4 bg-muted/40 rounded-xl border space-y-3">
            <p className="text-sm font-semibold">
              Selecciona los meses a comparar:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Desde</Label>
                <div className="flex gap-2">
                  <Select value={compareFrom.month} onValueChange={(m) => handleCompareFromChange(m, compareFrom.year)}>
                    <SelectTrigger className="rounded-full flex-1">
                      <SelectValue placeholder="Mes" />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={compareFrom.year} onValueChange={(y) => handleCompareFromChange(compareFrom.month, y)}>
                    <SelectTrigger className="rounded-full w-[90px]">
                      <SelectValue placeholder="Año" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Hasta</Label>
                <div className="flex gap-2">
                  <Select value={compareTo.month} onValueChange={(m) => handleCompareToChange(m, compareTo.year)}>
                    <SelectTrigger className="rounded-full flex-1">
                      <SelectValue placeholder="Mes" />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={compareTo.year} onValueChange={(y) => handleCompareToChange(compareTo.month, y)}>
                    <SelectTrigger className="rounded-full w-[90px]">
                      <SelectValue placeholder="Año" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            {compareStartDate && compareEndDate && (
              <p className="text-xs text-muted-foreground">
                Comparando:{" "}
                <span className="font-medium text-foreground">
                  {compareStartDate}
                </span>{" "}
                →{" "}
                <span className="font-medium text-foreground">
                  {compareEndDate}
                </span>
              </p>
            )}
          </div>
        )}

        {viewKey && (
          <div className="flex flex-col gap-2 rounded-xl border bg-muted/20 p-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Label htmlFor={`${namespace}-saved-view`}>
                Vistas Guardadas
              </Label>
              <Select value={selectedView} onValueChange={applySavedView}>
                <SelectTrigger id={`${namespace}-saved-view`} className="mt-1">
                  <SelectValue placeholder="Selecciona una vista…" />
                </SelectTrigger>
                <SelectContent>
                  {savedViews.map((view) => (
                    <SelectItem key={view.id} value={view.id}>
                      {view.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" onClick={saveCurrentView}>
              <BookmarkPlus className="mr-2 h-4 w-4" aria-hidden="true" />
              Guardar Vista
            </Button>
            <Button type="button" size="icon" variant="ghost" onClick={deleteSelectedView} disabled={!selectedView} aria-label="Eliminar vista guardada">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
