"use client";

import { Clock, User, Wrench } from "lucide-react";
import type { Sale } from "@/lib/types";

interface InstallationProgressSectionProps {
  sale: Sale;
}

export function InstallationProgressSection({
  sale,
}: InstallationProgressSectionProps) {
  return (
    <section className="space-y-3 sm:space-y-4">
      <h3 className="flex items-center gap-2 font-semibold text-orange-600 border-b pb-2 text-sm sm:text-base">
        <Wrench className="h-4 w-4" />
        {sale.serviceType === "technical_visit"
          ? "Estado del Servicio Técnico"
          : "Estado de Instalación"}
      </h3>
      <div className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
              <User className="h-4 w-4 text-orange-600" />
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                Iniciado por:
              </span>
              <span className="font-semibold text-orange-800">
                {sale.startedBy
                  ? `${sale.startedBy.firstName} ${sale.startedBy.lastName}`
                  : "Usuario no disponible"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
              <Clock className="h-4 w-4 text-orange-600" />
            </div>
            <div>
              <span className="text-muted-foreground block text-xs">
                Fecha y hora de inicio:
              </span>
              <span className="font-semibold text-orange-800">
                {sale.startedAt
                  ? new Date(sale.startedAt).toLocaleString("es-ES", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })
                  : "Fecha no disponible"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
