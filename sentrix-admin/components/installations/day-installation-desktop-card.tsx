import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CalendarDays,
  CheckCircle,
  Clock,
  Eye,
  MapPin,
  Phone,
  Trash2,
  Wrench,
} from "lucide-react";
import type { Sale } from "@/lib/types";
import {
  canRescheduleInstallation,
  getInstallationStatusIcon,
  getInstallationStatusLabel,
  isInstallationInProgress,
  isInstallationPendingLike,
} from "./installation-status";
import {
  getDayInstallationStatusColor,
  isDayInstallationOverdue,
} from "./day-installations-model";

export function DayInstallationDesktopCard({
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
  const status = sale.installationStatus || "pendiente";
  const StatusIcon = getInstallationStatusIcon(status);
  const statusColor = getDayInstallationStatusColor(sale, currentTime);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              <Badge className={statusColor}>
                <div className="flex items-center gap-1">
                  <StatusIcon className="h-3 w-3" />
                  <span className="text-sm">
                    {getInstallationStatusLabel(status)}
                  </span>
                </div>
              </Badge>
              <Badge
                variant="outline"
                className={
                  sale.serviceType === "technical_visit"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-purple-50 text-purple-700 border-purple-200"
                }
              >
                {sale.serviceType === "technical_visit"
                  ? "Soporte Técnico"
                  : "Instalación"}
              </Badge>
              {isDayInstallationOverdue(sale, currentTime) ? (
                <Badge
                  variant="outline"
                  className="bg-red-50 text-red-600 border-red-200"
                >
                  Atrasada
                </Badge>
              ) : null}
              <span className="text-sm text-muted-foreground">
                #{sale.id.slice(-8).toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <h3 className="font-semibold text-lg">
                  {sale.client?.firstName && sale.client?.lastName
                    ? `${sale.client.firstName} ${sale.client.lastName}`
                    : sale.clientName || "N/A"}
                </h3>
                {sale.clientPhone ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    <Phone className="h-4 w-4" />
                    {sale.clientPhone}
                  </div>
                ) : null}
                {sale.clientAddress || sale.client?.address ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    <MapPin className="h-4 w-4" />
                    <span className="truncate">
                      {sale.clientAddress || sale.client?.address}
                    </span>
                  </div>
                ) : null}
              </div>

              <div>
                {sale.installerName ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Wrench className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{sale.installerName}</span>
                  </div>
                ) : null}
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  <Clock className="h-4 w-4" />
                  <span>
                    {(() => {
                      if (
                        sale.serviceType === "technical_visit" &&
                        sale.shift
                      ) {
                        return sale.shift === "morning"
                          ? "08:00-12:00"
                          : "14:00-18:00";
                      }
                      if (sale.timeStart && sale.timeEnd)
                        return `${sale.timeStart}-${sale.timeEnd}`;
                      if (sale.installationScheduledAt) {
                        return new Date(
                          sale.installationScheduledAt,
                        ).toLocaleTimeString("es-ES", {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                      }
                      return "N/A";
                    })()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Ver toda la información"
                      onClick={() => onViewDetails(sale)}
                      className="rounded-full h-8 w-8"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Ver toda la información</TooltipContent>
                </Tooltip>

                {isInstallationPendingLike(sale.installationStatus) ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="icon"
                        aria-label="Comenzar el trabajo de instalación"
                        onClick={() => onStatusUpdate(sale, "en-progreso")}
                        disabled={isUpdating}
                        className="bg-green-600 hover:bg-green-700 text-white rounded-full h-8 w-8"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      Comenzar el trabajo de instalación
                    </TooltipContent>
                  </Tooltip>
                ) : null}

                {canRescheduleInstallation(sale.installationStatus) ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="icon"
                        aria-label="Reprogramar instalación"
                        variant="ghost"
                        onClick={() => onSchedule(sale.id)}
                        disabled={isUpdating}
                        className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-full h-8 w-8"
                      >
                        <CalendarDays className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Reprogramar instalación</TooltipContent>
                  </Tooltip>
                ) : null}

                {onDelete &&
                canRescheduleInstallation(sale.installationStatus) ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="icon"
                        aria-label="Eliminar permanentemente"
                        variant="ghost"
                        onClick={() => onDelete(sale.id)}
                        disabled={isUpdating}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded-full h-8 w-8"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Eliminar permanentemente</TooltipContent>
                  </Tooltip>
                ) : null}

                {isInstallationInProgress(sale.installationStatus) ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="sm"
                        onClick={() => onStatusUpdate(sale, "completada")}
                        disabled={isUpdating}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full"
                      >
                        Finalizar
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      Completar y registrar productos
                    </TooltipContent>
                  </Tooltip>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
