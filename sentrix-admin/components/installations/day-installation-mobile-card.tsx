import { CalendarDays, CheckCircle, Clock, Eye, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Sale } from "@/lib/types";
import {
  canRescheduleInstallation,
  getInstallationStatusLabel,
  isInstallationInProgress,
  isInstallationPendingLike,
  normalizeInstallationStatus,
} from "./installation-status";
import { getDayInstallationStatusColor } from "./day-installations-model";

export function DayInstallationMobileCard({
  currentTime,
  isUpdating,
  onDelete,
  onSchedule,
  onStatusUpdate,
  onViewDetails,
  sale,
}: {
  currentTime: Date;
  isUpdating: boolean;
  onDelete?: (saleId: string) => void;
  onSchedule: (saleId: string) => void;
  onStatusUpdate: (sale: Sale, status: string) => void;
  onViewDetails: (sale: Sale) => void;
  sale: Sale;
}) {
  const statusColor = getDayInstallationStatusColor(sale, currentTime);
  const borderClass = statusColor.includes("red")
    ? "border-red-200"
    : statusColor.includes("yellow")
      ? "border-yellow-200"
      : statusColor.includes("orange")
        ? "border-orange-200"
        : statusColor.includes("green")
          ? "border-green-200"
          : "border-border/40";
  const status = normalizeInstallationStatus(sale.installationStatus);

  return (
    <Card
      className={`hover:shadow-sm transition-shadow border ${borderClass} overflow-hidden shadow-none bg-background`}
    >
      <CardContent className="p-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-xs truncate leading-none mb-1">
                {sale.client?.firstName && sale.client?.lastName
                  ? `${sale.client.firstName} ${sale.client.lastName}`
                  : sale.clientName || "N/A"}
              </h3>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium uppercase tracking-tight">
                <span className="opacity-70">
                  #{sale.id.slice(-6).toUpperCase()}
                </span>
                <span className="h-2 w-px bg-border/60" />
                <Badge
                  variant="outline"
                  className="h-4 px-1.5 text-[8px] font-bold uppercase border-blue-200 bg-blue-50 text-blue-700"
                >
                  {sale.serviceType === "technical_visit"
                    ? "Soporte Técnico"
                    : "Instalación"}
                </Badge>
              </div>
            </div>
            <Badge
              className={`${statusColor} text-[9px] px-1.5 py-0 h-4 border-none font-bold uppercase tracking-tighter shrink-0`}
            >
              {getInstallationStatusLabel(
                sale.installationStatus || "pendiente",
              )}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2 bg-muted/30 rounded-lg p-2 border border-border/20">
            <div className="flex flex-col">
              <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">
                Teléfono
              </span>
              <span className="text-[10px] font-bold truncate">
                {sale.clientPhone || "-"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none mb-0.5">
                Técnico
              </span>
              <span className="text-[10px] font-bold truncate">
                {sale.installerName || "-"}
              </span>
            </div>
            <div className="flex flex-col col-span-2 mt-1 pt-1 border-t border-border/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <Clock className="h-2.5 w-2.5 text-muted-foreground" />
                  <span className="text-[9px] font-bold">
                    {(() => {
                      if (
                        sale.serviceType === "technical_visit" &&
                        sale.shift
                      ) {
                        return sale.shift === "morning"
                          ? "08:00 - 12:00"
                          : "14:00 - 18:00";
                      }
                      if (sale.timeStart && sale.timeEnd)
                        return `${sale.timeStart} - ${sale.timeEnd}`;
                      return "Por definir";
                    })()}
                  </span>
                </div>
                {sale.clientAddress ? (
                  <span className="text-[9px] text-muted-foreground truncate max-w-[150px] italic">
                    {sale.clientAddress}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {sale.workToDo ? (
            <div className="mt-2 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900 rounded-lg p-2">
              <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">
                Trabajos a realizar
              </span>
              <p className="text-[10px] font-medium text-foreground mt-0.5 whitespace-pre-wrap leading-snug">
                {sale.workToDo}
              </p>
            </div>
          ) : null}

          {sale.extraChargesApplicable ? (
            <div className="mt-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-lg p-2">
              <span className="text-[8px] text-amber-700 dark:text-amber-400 uppercase font-bold leading-none">
                Aviso: cobro extra
              </span>
              <p className="text-[10px] font-medium text-amber-900 dark:text-amber-200 mt-0.5 leading-snug">
                Trabajos o materiales fuera del presupuesto se cobran aparte.
                {sale.extraChargesNote ? ` ${sale.extraChargesNote}` : ""}
              </p>
            </div>
          ) : null}

          <div className="flex gap-1.5 mt-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-7 w-10 text-[10px] font-bold uppercase tracking-tight py-0 bg-secondary/50 px-0"
                  onClick={() => onViewDetails(sale)}
                >
                  <Eye className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Ver detalles</TooltipContent>
            </Tooltip>

            {onDelete && canRescheduleInstallation(sale.installationStatus) ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-10 text-[10px] font-bold uppercase tracking-tight py-0 text-red-600 hover:text-red-700 hover:bg-red-50 px-0"
                    onClick={() => onDelete(sale.id)}
                    disabled={isUpdating}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Eliminar instalación</TooltipContent>
              </Tooltip>
            ) : null}

            {canRescheduleInstallation(sale.installationStatus) ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-10 text-[10px] font-bold uppercase tracking-tight py-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50 px-0"
                    onClick={() => onSchedule(sale.id)}
                    disabled={isUpdating}
                  >
                    <CalendarDays className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reprogramar instalación</TooltipContent>
              </Tooltip>
            ) : null}

            {isInstallationPendingLike(status) ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="default"
                    className="h-7 flex-1 text-[10px] font-bold uppercase tracking-tight py-0 bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => onStatusUpdate(sale, "en-progreso")}
                    disabled={isUpdating}
                  >
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Iniciar
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Iniciar instalación</TooltipContent>
              </Tooltip>
            ) : isInstallationInProgress(status) ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="default"
                    className="h-7 flex-1 text-[10px] font-bold uppercase tracking-tight py-0 bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => onStatusUpdate(sale, "completada")}
                    disabled={isUpdating}
                  >
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Finalizar
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Finalizar y retirar productos</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
