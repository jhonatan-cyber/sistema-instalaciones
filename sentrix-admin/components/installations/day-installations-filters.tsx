import {
  AlertCircle,
  CheckCircle,
  Clock,
  Search,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DayInstallationsFilters({
  activeFilters,
  onClearFilters,
  onSearchChange,
  onStatusChange,
  onTechnicianChange,
  search,
  stats,
  statusFilter,
  technicianFilter,
  technicians,
}: {
  activeFilters: number;
  onClearFilters: () => void;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onTechnicianChange: (value: string) => void;
  search: string;
  stats: {
    pending: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };
  statusFilter: string;
  technicianFilter: string;
  technicians: string[];
}) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card className="hover:shadow-sm transition-shadow h-full border-amber-500/20 bg-linear-to-br from-card to-amber-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-amber-600 uppercase tracking-tighter">
                Pendientes
              </span>
              <div className="bg-amber-100 p-0.5 rounded sm:p-1.5">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-amber-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-amber-600 leading-none">
              {stats.pending}
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-sm transition-shadow h-full border-orange-500/20 bg-linear-to-br from-card to-orange-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-orange-600 uppercase tracking-tighter">
                Activas
              </span>
              <div className="bg-orange-100 p-0.5 rounded sm:p-1.5">
                <Wrench className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-orange-600 leading-none">
              {stats.inProgress}
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-sm transition-shadow h-full border-emerald-500/20 bg-linear-to-br from-card to-emerald-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-emerald-600 uppercase tracking-tighter">
                Cerradas
              </span>
              <div className="bg-emerald-100 p-0.5 rounded sm:p-1.5">
                <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-emerald-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-emerald-600 leading-none">
              {stats.completed}
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-sm transition-shadow h-full border-red-500/20 bg-linear-to-br from-card to-red-500/5">
          <CardContent className="p-2 sm:p-4">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <span className="text-[10px] sm:text-xs font-bold text-red-600 uppercase tracking-tighter">
                Cancel
              </span>
              <div className="bg-red-100 p-0.5 rounded sm:p-1.5">
                <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-600" />
              </div>
            </div>
            <div className="text-sm sm:text-2xl font-bold text-red-600 leading-none">
              {stats.cancelled}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative w-full">
          <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">
            Buscar
          </span>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/60" />
            <Input
              id="installations-search-input"
              placeholder="Nombre, teléfono o producto..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="pl-9 pr-9 rounded-xl border-border/40 h-10 bg-background w-full text-xs"
            />
            {search ? (
              <button
                aria-label="Limpiar búsqueda"
                onClick={() => onSearchChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>
        <div className="grid grid-cols-2 lg:flex lg:flex-row gap-3">
          <div className="flex flex-col gap-1.5 col-span-1 lg:flex-1">
            <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">
              Estado
            </span>
            <Select value={statusFilter} onValueChange={onStatusChange}>
              <SelectTrigger
                id="status-filter"
                className="rounded-xl border-border/40 h-10 bg-background w-full text-xs"
              >
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendiente">Pendiente</SelectItem>
                <SelectItem value="programada">Programado</SelectItem>
                <SelectItem value="en-progreso">En progreso</SelectItem>
                <SelectItem value="completada">Completado</SelectItem>
                <SelectItem value="cancelada">Cancelado</SelectItem>
                <SelectItem value="sin_instalacion">Sin instalación</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {technicians.length > 0 ? (
            <div className="flex flex-col gap-1.5 col-span-1 lg:flex-1">
              <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">
                Técnico
              </span>
              <Select
                value={technicianFilter}
                onValueChange={onTechnicianChange}
              >
                <SelectTrigger
                  id="technician-filter"
                  className="rounded-xl border-border/40 h-10 bg-background w-full text-xs"
                >
                  <SelectValue placeholder="Técnico" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {technicians.map((technician) => (
                    <SelectItem key={technician} value={technician}>
                      {technician}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
        {activeFilters > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-8 w-fit text-[10px] font-bold uppercase tracking-tight text-muted-foreground hover:text-primary transition-colors"
          >
            <X className="h-3 w-3 mr-1" />
            Limpiar filtros ({activeFilters})
          </Button>
        ) : null}
      </div>
    </>
  );
}
