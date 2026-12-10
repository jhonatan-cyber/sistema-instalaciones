"use client";

import { Calendar, Clock, MapPin, Phone, User, Wrench } from "lucide-react";
import {
  formatCurrency,
  formatDate as formatGlobalDate,
} from "@/lib/format-utils";
import type { Sale } from "@/lib/types";

interface InstallationPendingDetailsSectionProps {
  sale: Sale;
}

export function InstallationPendingDetailsSection({
  sale,
}: InstallationPendingDetailsSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
      <section className="space-y-3 sm:space-y-4">
        <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
          <User className="h-4 w-4" /> Información del Cliente
        </h3>
        <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
            <span className="text-muted-foreground text-xs sm:text-sm">
              Nombre:
            </span>
            <span className="font-medium text-xs sm:text-sm">
              {sale.client?.firstName && sale.client?.lastName
                ? `${sale.client.firstName} ${sale.client.lastName}`
                : sale.clientName || "No especificado"}
            </span>
          </div>

          <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
            <span className="text-muted-foreground flex items-center gap-1 text-xs sm:text-sm">
              <Phone className="h-3 w-3" /> Teléfono:
            </span>
            <span className="break-all text-xs sm:text-sm">
              {sale.client?.phone || sale.clientPhone || "No especificado"}
            </span>
          </div>

          <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
            <span className="text-muted-foreground flex items-center gap-1 text-xs sm:text-sm">
              <MapPin className="h-3 w-3" /> Dirección:
            </span>
            <span className="wrap-break-word text-xs sm:text-sm">
              {sale.client?.address || sale.clientAddress || "No especificada"}
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-3 sm:space-y-4">
        <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
          <Wrench className="h-4 w-4" />
          {sale.serviceType === "technical_visit"
            ? "Información de Servicio"
            : "Información de Instalación"}
        </h3>
        <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-muted-foreground text-xs sm:text-sm">
              Fecha:
            </span>
            <div className="flex items-center gap-2 font-medium">
              <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
              <span className="truncate text-xs sm:text-sm">
                {sale.installationScheduledAt
                  ? formatGlobalDate(new Date(sale.installationScheduledAt))
                  : "No programada"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-muted-foreground text-xs sm:text-sm">
              Horario:
            </span>
            <div className="flex items-center gap-2">
              <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
              <span className="font-medium text-xs sm:text-sm">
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

          {sale.shift && (
            <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
              <span className="text-muted-foreground text-xs sm:text-sm">
                Turno:
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-xs sm:text-sm">
                  {sale.shift === "morning"
                    ? "Mañana (8:00 - 12:00)"
                    : "Tarde (14:00 - 18:00)"}
                </span>
              </div>
            </div>
          )}

          {sale.vehicle && (
            <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
              <span className="text-muted-foreground text-xs sm:text-sm">
                Vehículo:
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium truncate text-xs sm:text-sm">
                  {`${sale.vehicle.placa} - ${sale.vehicle.marca} ${sale.vehicle.modelo}`}
                </span>
              </div>
            </div>
          )}

          {(sale.installers?.length ||
            sale.vehicle?.operators?.length ||
            sale.installerName) && (
            <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
              <span className="text-muted-foreground text-xs sm:text-sm">
                Técnicos:
              </span>
              <div className="flex flex-col gap-1">
                {sale.installers && sale.installers.length > 0 ? (
                  sale.installers.map((installer) => (
                    <span
                      key={installer.id}
                      className="font-medium text-xs sm:text-sm"
                    >
                      {installer.firstName} {installer.lastName}
                    </span>
                  ))
                ) : sale.vehicle?.operators &&
                  sale.vehicle.operators.length > 0 ? (
                  sale.vehicle.operators.map((operator) => (
                    <span
                      key={operator.id}
                      className="font-medium text-xs sm:text-sm"
                    >
                      {operator.firstName} {operator.lastName}
                    </span>
                  ))
                ) : (
                  <span className="font-medium text-xs sm:text-sm">
                    {sale.installerName}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-muted-foreground text-xs sm:text-sm">
              {sale.serviceType === "technical_visit" ? "Costo:" : "Precio:"}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-medium text-emerald-600 text-xs sm:text-sm">
                {formatCurrency(Number(sale.installationCost || 0))}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
