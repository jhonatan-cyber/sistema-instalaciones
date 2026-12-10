"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, MapPin, Phone, Users } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";

interface ClientsStatsProps {
  totalClients: number;
  clientsWithPhone: number;
  clientsWithAddress: number;
  totalPurchases: number;
}

export function ClientsStats({
  totalClients,
  clientsWithPhone,
  clientsWithAddress,
  totalPurchases,
}: ClientsStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-2 md:gap-2 md:grid-cols-2 lg:grid-cols-4">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0.5 sm:pb-1 md:pb-1 relative z-10 p-1.5 sm:p-1 md:p-1">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Total de Clientes
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1 sm:p-1 md:p-1.5 rounded-lg sm:rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
              <Users className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-primary" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-foreground mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
            {formatNumber(totalClients)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            clientes registrados
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-green-500/20 bg-gradient-to-br from-card to-green-500/5 transition-all duration-300 hover:border-green-500/40 hover:shadow-md hover:shadow-green-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-1 md:pb-1 relative z-10 p-1 sm:p-1 md:p-1">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Con Teléfono
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-green-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-green-500/20 to-green-400/10 dark:from-green-500/30 dark:to-green-400/20 p-1 sm:p-1 md:p-1 rounded-lg sm:rounded-lg border border-green-500/20 group-hover:scale-105 transition-transform duration-300">
              <Phone className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-green-600 dark:text-green-400 mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
            {formatNumber(clientsWithPhone)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {totalClients > 0 ? (
              <>
                <span className="font-semibold text-green-600 dark:text-green-400">
                  {Math.round((clientsWithPhone / totalClients) * 100)}%
                </span>{" "}
                del total
              </>
            ) : (
              "sin clientes"
            )}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-blue-500/20 bg-gradient-to-br from-card to-blue-500/5 transition-all duration-300 hover:border-blue-500/40 hover:shadow-md hover:shadow-blue-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-1 md:pb-1 relative z-10 p-1 sm:p-1 md:p-1">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Con Dirección
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-blue-500/20 to-blue-400/10 dark:from-blue-500/30 dark:to-blue-400/20 p-1 sm:p-1 md:p-1 rounded-lg sm:rounded-lg border border-blue-500/20 group-hover:scale-105 transition-transform duration-300">
              <MapPin className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-blue-600 dark:text-blue-400 mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
            {formatNumber(clientsWithAddress)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {totalClients > 0 ? (
              <>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {Math.round((clientsWithAddress / totalClients) * 100)}%
                </span>{" "}
                del total
              </>
            ) : (
              "sin clientes"
            )}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-purple-500/20 bg-gradient-to-br from-card to-purple-500/5 transition-all duration-300 hover:border-purple-500/40 hover:shadow-md hover:shadow-purple-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-1 md:pb-1 relative z-10 p-1 sm:p-1 md:p-1">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Total Compras
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-purple-500/20 to-purple-400/10 dark:from-purple-500/30 dark:to-purple-400/20 p-1 sm:p-1 md:p-1 rounded-lg sm:rounded-lg border border-purple-500/20 group-hover:scale-105 transition-transform duration-300">
              <DollarSign className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-purple-600 dark:text-purple-400 mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
            {formatCurrency(totalPurchases)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            en compras totales
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
