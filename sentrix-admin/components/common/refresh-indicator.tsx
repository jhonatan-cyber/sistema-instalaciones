"use client";

import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/format-utils";

interface RefreshIndicatorProps {
  isRefreshing: boolean;
  onRefresh: () => void;
  lastUpdated?: Date | null;
  className?: string;
}

/**
 * Botón "Actualizar" + indicador de última actualización, compartido por el
 * dashboard completo y la vista adaptativa. Mientras `isRefreshing` el botón
 * queda deshabilitado con spinner y el texto "Actualizando..."; el indicador
 * "Última actualización: HH:MM" solo aparece si `lastUpdated` es un Date.
 */
export function RefreshIndicator({
  isRefreshing,
  onRefresh,
  lastUpdated,
  className,
}: RefreshIndicatorProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {lastUpdated && (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          Última actualización: {formatTime(lastUpdated)}
        </span>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="rounded-full"
      >
        <RefreshCw
          className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")}
        />
        {isRefreshing ? "Actualizando..." : "Actualizar"}
      </Button>
    </div>
  );
}
