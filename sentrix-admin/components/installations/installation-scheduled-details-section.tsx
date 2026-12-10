"use client";

import { Calendar, MapPin, Phone, User, Wrench } from "lucide-react";
import {
  formatCurrency,
  formatDate as formatGlobalDate,
} from "@/lib/format-utils";
import type { Sale } from "@/lib/types";

interface InstallationScheduledDetailsSectionProps {
  sale: Sale;
}

export function InstallationScheduledDetailsSection({
  sale,
}: InstallationScheduledDetailsSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
      <section className="space-y-3 sm:space-y-4">
        <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
          <User className="h-4 w-4" /> Información del Cliente
        </h3>
        <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
            <span className="text-muted-foreground flex items-center gap-1">
              Nombre:
            </span>
            <span className="font-medium">
              {sale.client?.firstName && sale.client?.lastName
                ? `${sale.client.firstName} ${sale.client.lastName}`
                : sale.clientName || "No especificado"}
            </span>
          </div>

          <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
            <span className="text-muted-foreground flex items-center gap-1">
              <Phone className="h-3 w-3" /> Teléfono:
            </span>
            <span className="break-all">
              {sale.client?.phone || sale.clientPhone || "No especificado"}
            </span>
          </div>

          {sale.client?.ci && (
            <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
              <span className="text-muted-foreground flex items-center gap-1">
                CI:
              </span>
              <span>{sale.client.ci}</span>
            </div>
          )}

          <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
            <span className="text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Dirección:
            </span>
            <span className="wrap-break-word">
              {sale.client?.address || sale.clientAddress || "No especificada"}
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-3 sm:space-y-4">
        <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
          <Wrench className="h-4 w-4" /> Detalles Técnicos
        </h3>
        <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-muted-foreground">Fecha:</span>
            <div className="flex items-center gap-2 font-medium">
              <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
              <span className="truncate">
                {sale.installationScheduledAt
                  ? formatGlobalDate(new Date(sale.installationScheduledAt))
                  : "No programada"}
              </span>
            </div>
          </div>

          {(sale.timeStart || sale.timeEnd || sale.shift) && (
            <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
              <span className="text-muted-foreground">Horario:</span>
              <div className="flex items-center gap-2">
                <span className="font-medium">
                  {sale.timeStart && sale.timeEnd
                    ? `${sale.timeStart} a ${sale.timeEnd}`
                    : sale.shift
                      ? sale.shift === "morning"
                        ? "08:00 - 12:00"
                        : "14:00 - 18:00"
                      : "No especificado"}
                </span>
              </div>
            </div>
          )}

          {sale.shift && (
            <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
              <span className="text-muted-foreground">Turno:</span>
              <div className="flex items-center gap-2">
                <span className="font-medium">
                  {sale.shift === "morning"
                    ? "Mañana (8:00 - 12:00)"
                    : "Tarde (14:00 - 18:00)"}
                </span>
              </div>
            </div>
          )}

          {sale.vehicle && (
            <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
              <span className="text-muted-foreground">Vehículo:</span>
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">
                  {`${sale.vehicle.placa} - ${sale.vehicle.marca} ${sale.vehicle.modelo}`}
                </span>
              </div>
            </div>
          )}

          {(sale.installers?.length ||
            sale.vehicle?.operators?.length ||
            sale.installerName) && (
            <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
              <span className="text-muted-foreground">Técnicos:</span>
              <div className="flex flex-col gap-1">
                {sale.installers && sale.installers.length > 0 ? (
                  sale.installers.map((installer) => (
                    <span key={installer.id} className="font-medium text-sm">
                      {installer.firstName} {installer.lastName}
                    </span>
                  ))
                ) : sale.vehicle?.operators &&
                  sale.vehicle.operators.length > 0 ? (
                  sale.vehicle.operators.map((operator) => (
                    <span key={operator.id} className="font-medium text-sm">
                      {operator.firstName} {operator.lastName}
                    </span>
                  ))
                ) : (
                  <span className="font-medium">{sale.installerName}</span>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-muted-foreground">
              {sale.serviceType === "technical_visit" ? "Costo:" : "Precio:"}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-medium text-emerald-600">
                {formatCurrency(Number(sale.installationCost || 0))}
              </span>
            </div>
          </div>

          {sale.installationDetails && (
            <div className="mt-2 sm:mt-3">
              <span className="text-muted-foreground block mb-1 sm:mb-1.5 text-[10px] sm:text-xs uppercase tracking-wide">
                {sale.serviceType === "technical_visit"
                  ? "Notas de servicio:"
                  : "Notas de instalación:"}
              </span>
              <div className="bg-muted/30 p-2 sm:p-3 rounded-md text-xs sm:text-sm border">
                {sale.installationDetails}
              </div>
            </div>
          )}

          {sale.serviceType === "technical_visit" &&
            sale.technicalDescription && (
              <div className="mt-2 sm:mt-3">
                <span className="text-muted-foreground block mb-1 sm:mb-1.5 text-[10px] sm:text-xs uppercase tracking-wide">
                  Descripción del servicio:
                </span>
                <div className="bg-blue-50 dark:bg-blue-950/30 p-2 sm:p-3 rounded-md text-xs sm:text-sm border border-blue-200 dark:border-blue-800">
                  {sale.technicalDescription}
                </div>
              </div>
            )}

          {sale.serviceType === "technical_visit" &&
            sale.technicalDiagnosis && (
              <div className="mt-2 sm:mt-3">
                <span className="text-muted-foreground block mb-1 sm:mb-1.5 text-[10px] sm:text-xs uppercase tracking-wide">
                  Diagnóstico y checklist:
                </span>
                <div className="bg-amber-50 dark:bg-amber-950/30 p-2 sm:p-3 rounded-md text-xs sm:text-sm border border-amber-200 dark:border-amber-800 whitespace-pre-wrap">
                  {sale.technicalDiagnosis}
                </div>
              </div>
            )}
        </div>
      </section>
    </div>
  );
}
