"use client";

import { useEffect, useState } from "react";
import { useAdaptiveDashboard } from "@/hooks/use-adaptive-dashboard";
import { ModuleWidgets } from "./adaptive/module-widgets";
import { TaskCenter } from "./task-center";
import { useDashboardAlerts } from "@/hooks/use-dashboard-alerts";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/common/page-transition";
import { RefreshIndicator } from "@/components/common/refresh-indicator";

export function AdaptiveDashboard() {
  const { dashboardData, isLoading, error, availableModules, refreshStats, isRefreshing } = useAdaptiveDashboard();
  const { alerts } = useDashboardAlerts(availableModules.length > 0);

  // Indicador de última actualización: se refresca al terminar cualquier fetch
  // (carga inicial, polling de 60s o refetch manual), igual que el dashboard
  // completo.
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    if (!isRefreshing && !isLoading && availableModules.length > 0) {
      setLastUpdated(new Date());
    }
  }, [isRefreshing, isLoading, availableModules.length]);

  if (error) {
    return (
      <Alert variant="destructive" className="mt-4">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span className="text-sm">{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshStats}
            className="w-full sm:w-auto"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Reintentar
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4 md:space-y-6">
        {/* Skeleton para estadísticas principales */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 sm:h-32" />
          ))}
        </div>

        {/* Skeleton para widgets adicionales */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 sm:h-32" />
          ))}
        </div>
      </div>
    );
  }

  if (availableModules.length === 0) {
    return (
      <Alert className="mx-4 sm:mx-0">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="text-sm">
          No tienes permisos para ver ningún módulo del dashboard.
          Contacta al administrador para obtener los permisos necesarios.
        </AlertDescription>
      </Alert>
    );
  }

  // Priorizar módulos para mostrar en la primera fila
  const priorityModules = ['installations', 'vehiculos', 'attendance', 'sales', 'inventory', 'expenses'];
  const primaryModules = availableModules.filter(module =>
    priorityModules.includes(module)
  ).slice(0, 4);

  // Módulos secundarios para la segunda fila
  const secondaryModules = availableModules.filter(module =>
    !priorityModules.includes(module)
  );

  const MODULE_NAMES_ES: Record<string, string> = {
    'sales': 'Ventas',
    'inventory': 'Inventario',
    'expenses': 'Gastos',
    'attendance': 'Asistencia',
    'commissions': 'Comisiones',
    'installations': 'Instalaciones',
    'quotations': 'Cotizaciones',
    'cash': 'Caja',
    'clients': 'Clientes',
    'suppliers': 'Proveedores',
    'vehiculos': 'Vehículos',
    'reports': 'Reportes',
    'users': 'Usuarios',
    'roles': 'Roles',
    'branches': 'Sucursales',
    'settings': 'Configuración'
  };

  return (
    <div className="space-y-4 md:space-y-6 px-4 sm:px-0">
      {/* Refresco manual: igual que el dashboard completo, fuerza un refetch
          con spinner mientras isFetching */}
      <RefreshIndicator
        isRefreshing={isRefreshing}
        onRefresh={refreshStats}
        lastUpdated={lastUpdated}
        className="justify-end"
      />

      {/* Estadísticas principales */}
      {primaryModules.length > 0 && (
        <FadeIn delay={0.1}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            {primaryModules.map((module) => (
              <ModuleWidgets
                key={module}
                module={module}
                data={dashboardData}
                isRefreshing={isRefreshing}
              />
            ))}
          </div>
        </FadeIn>
      )}

      {/* Centro de Tareas / Alertas */}
      {alerts.length > 0 && (
        <FadeIn delay={0.15}>
          <TaskCenter alerts={alerts} />
        </FadeIn>
      )}

      {/* Widgets secundarios */}
      {secondaryModules.length > 0 && (
        <FadeIn delay={0.2}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
            {secondaryModules.map((module) => (
              <ModuleWidgets
                key={module}
                module={module}
                data={dashboardData}
                isRefreshing={isRefreshing}
              />
            ))}
          </div>
        </FadeIn>
      )}

      {/* Información de módulos disponibles */}
      <FadeIn delay={0.3}>
        <div className="text-[10px] text-muted-foreground text-center px-4 pb-4 opacity-70">
          Mostrando datos de {availableModules.length} {availableModules.length !== 1 ? 'módulos' : 'módulo'}: {' '}
          <span className="font-medium">
            {availableModules.map(m => MODULE_NAMES_ES[m] || m).join(', ')}
          </span>
        </div>
      </FadeIn>
    </div>
  );
}