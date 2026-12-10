"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WifiOff, RefreshCw, Home } from "lucide-react";
import { useRouter } from "next/navigation";
import { PWASettings } from "@/components/settings/pwa-settings";

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Redirigir automáticamente cuando vuelva la conexión
      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Verificar estado inicial
    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [router]);

  const handleRetry = () => {
    if (navigator.onLine) {
      router.push('/dashboard');
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 gap-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            {isOnline ? (
              <RefreshCw className="h-8 w-8 text-green-600 animate-spin" />
            ) : (
              <WifiOff className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          <CardTitle className="text-xl">
            {isOnline ? "Reconectando..." : "Sin conexión a internet"}
          </CardTitle>
          <CardDescription>
            {isOnline
              ? "Se ha restablecido la conexión. Redirigiendo..."
              : "Parece que no tienes conexión a internet. Verifica tu conexión e intenta nuevamente."
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isOnline && (
            <>
              <div className="text-sm text-muted-foreground space-y-2">
                <p>Mientras tanto, puedes:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Verificar tu conexión WiFi o datos móviles</li>
                  <li>Intentar recargar la página</li>
                  <li>Contactar a tu administrador de red</li>
                </ul>
              </div>

              <div className="flex flex-col gap-2">
                <Button onClick={handleRetry} className="w-full">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Intentar nuevamente
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push('/')}
                  className="w-full"
                >
                  <Home className="h-4 w-4 mr-2" />
                  Ir al inicio
                </Button>
              </div>
            </>
          )}

          {isOnline && (
            <div className="text-center">
              <div className="animate-pulse text-green-600 font-medium">
                Conexión restablecida ✓
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Centro de Control PWA */}
      <div className="w-full max-w-md">
        <h3 className="text-sm font-semibold mb-4 text-center text-muted-foreground uppercase tracking-widest">
          Centro de Control Offline
        </h3>
        <PWASettings />
      </div>
    </div>
  );
}