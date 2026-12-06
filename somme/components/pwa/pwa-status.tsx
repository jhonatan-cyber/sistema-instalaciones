"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wifi, WifiOff, Download, RefreshCw, Database, RotateCw } from "lucide-react";
import { usePWAServiceWorker } from "@/lib/pwa-service-worker";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/lib/server/logger";
export function PWAStatus() {
  const { toast } = useToast();
  const { 
    isReady, 
    version, 
    isOnline, 
    updateAvailable, 
    updateApp, 
    serviceWorker 
  } = usePWAServiceWorker();
  
  const [isInstalled, setIsInstalled] = useState(false);
  const [offlineDataCount, setOfflineDataCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if app is installed
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isInWebAppiOS = (window.navigator as unknown as { standalone?: unknown }).standalone === true;
    const isInWebAppChrome = window.matchMedia('(display-mode: standalone)').matches;
    
    setIsInstalled(isStandalone || isInWebAppiOS || isInWebAppChrome);

    // Check offline data periodically
    const checkOfflineData = async () => {
      if (!isReady) {
        logger.warn('📋 Service Worker aún no está listo');
        return;
      }

      try {
        const data = await serviceWorker.getOfflineData();
        setOfflineDataCount(data?.length || 0);
      } catch (error) {
        // No hacer log de error si el SW no está listo
        if (error instanceof Error && !error.message.includes('no activo')) {
          logger.error('❌ Error verificando datos offline:', error);
        }
      }
    };

    // Esperar un poco antes de la primera verificación para que el SW se inicie
    const initialCheckTimeout = setTimeout(() => {
      checkOfflineData();
    }, 2000);

    const interval = setInterval(checkOfflineData, 30000); // Check every 30 seconds

    return () => {
      clearTimeout(initialCheckTimeout);
      clearInterval(interval);
    };
  }, [isReady, serviceWorker]);

  const handleUpdate = async () => {
    setIsLoading(true);
    try {
      await updateApp();
      toast({
        title: "Aplicación actualizada",
        description: "La aplicación se ha actualizado exitosamente"
      });
    } catch (error) {
      toast({
        title: "Error al actualizar",
        description: "No se pudo actualizar la aplicación",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForceSync = async () => {
    setIsLoading(true);
    try {
      const success = await serviceWorker.forceSync();
      if (success) {
        toast({
          title: "Sincronización completada",
          description: "Los datos se han sincronizado exitosamente"
        });
        // Refresh offline data count
        const data = await serviceWorker.getOfflineData();
        setOfflineDataCount(data.length);
      } else {
        throw new Error('Sync failed');
      }
    } catch (error) {
      toast({
        title: "Error en sincronización",
        description: "No se pudo sincronizar los datos",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearOfflineData = async () => {
    setIsLoading(true);
    try {
      const success = await serviceWorker.clearOfflineData();
      if (success) {
        setOfflineDataCount(0);
        toast({
          title: "Datos offline eliminados",
          description: "Se han eliminado todos los datos offline"
        });
      } else {
        throw new Error('Clear failed');
      }
    } catch (error) {
      toast({
        title: "Error al limpiar datos",
        description: "No se pudieron eliminar los datos offline",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isReady) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Online/Offline Status */}
      <Badge 
        variant={isOnline ? "default" : "destructive"}
        className="flex items-center gap-1"
      >
        {isOnline ? (
          <>
            <Wifi className="h-3 w-3" />
            En línea
          </>
        ) : (
          <>
            <WifiOff className="h-3 w-3" />
            Sin conexión
          </>
        )}
      </Badge>

      {/* PWA Installation Status */}
      {isInstalled && (
        <Badge variant="outline" className="flex items-center gap-1">
          <Download className="h-3 w-3" />
          PWA v{version}
        </Badge>
      )}

      {/* Offline Data Count */}
      {offlineDataCount > 0 && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Database className="h-3 w-3" />
          {offlineDataCount} datos offline
        </Badge>
      )}

      {/* Update Available */}
      {updateAvailable && (
        <Button
          size="sm"
          variant="outline"
          onClick={handleUpdate}
          disabled={isLoading}
          className="h-6 px-2 text-xs"
        >
          {isLoading ? (
            <RefreshCw className="h-3 w-3 animate-spin" />
          ) : (
            <Download className="h-3 w-3" />
          )}
          Actualizar
        </Button>
      )}

      {/* Force Sync Button */}
      {(offlineDataCount > 0 || !isOnline) && (
        <Button
          size="sm"
          variant="outline"
          onClick={handleForceSync}
          disabled={isLoading || !isOnline}
          className="h-6 px-2 text-xs"
        >
          {isLoading ? (
            <RefreshCw className="h-3 w-3 animate-spin" />
          ) : (
            <RotateCw className="h-3 w-3" />
          )}
          Sincronizar
        </Button>
      )}

      {/* Clear Offline Data Button (only show if there's offline data) */}
      {offlineDataCount > 0 && (
        <Button
          size="sm"
          variant="ghost"
          onClick={handleClearOfflineData}
          disabled={isLoading}
          className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
        >
          Limpiar datos offline
        </Button>
      )}
    </div>
  );
}
