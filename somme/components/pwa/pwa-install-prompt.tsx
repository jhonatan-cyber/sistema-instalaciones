"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, X, Smartphone, CheckCircle } from "lucide-react";
import { usePWAServiceWorker } from "@/lib/pwa-service-worker";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/lib/server/logger";
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function PWAInstallPrompt() {
  const { toast } = useToast();
  const { isReady, version, serviceWorker } = usePWAServiceWorker();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [deferredPromptTime, setDeferredPromptTime] = useState<number>(0);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showManualPrompt, setShowManualPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [pwaStatus, setPwaStatus] = useState<{
    hasServiceWorker: boolean;
    hasManifest: boolean;
    isHttps: boolean;
    isLocalhost: boolean;
    isMobile: boolean;
    isIOS: boolean;
    isStandalone: boolean;
  }>({
    hasServiceWorker: false,
    hasManifest: false,
    isHttps: false,
    isLocalhost: false,
    isMobile: false,
    isIOS: false,
    isStandalone: false,
  });
  const [storageInfo, setStorageInfo] = useState({
    seen: 'no',
    time: 'no'
  });

  useEffect(() => {
    // Detectar si estamos en móvil
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    // Detectar iOS de forma más estricta - revisar plataforma también
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
    const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
  
    // Verificar criterios PWA
    const isHttps = window.location.protocol === 'https:';
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const hasServiceWorker = 'serviceWorker' in navigator;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    // Verificar si el manifest está presente
    const manifestLink = document.querySelector('link[rel="manifest"]');
    const hasManifest = manifestLink !== null;
    
    setPwaStatus({
      hasServiceWorker,
      hasManifest,
      isHttps,
      isLocalhost,
      isMobile,
      isIOS,
      isStandalone,
    });
    
    // Guardar info de localStorage
    const seenPrompt = localStorage.getItem('pwa-install-prompt-seen');
    const promptTime = localStorage.getItem('pwa-install-prompt-time');
    setStorageInfo({
      seen: seenPrompt || 'no',
      time: promptTime 
        ? new Date(parseInt(promptTime)).toLocaleTimeString()
        : 'no'
    });
    
 
    
    // Listen for the beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDeferredPromptTime(Date.now()); // Guardar cuándo se recibió el evento
      
      // En móvil, mostrar el prompt inmediatamente sin esperar a que ya haya sido visto
      if (isMobile) {

        setShowInstallPrompt(true);
      } else {
        // En desktop, mostrar con la lógica original
        setTimeout(() => {
          const hasSeenPrompt = localStorage.getItem('pwa-install-prompt-seen');
          const lastPromptTime = localStorage.getItem('pwa-install-prompt-time');
          const now = Date.now();
          
        
          
          // Show prompt if never seen, or if it's been more than 1 day
          if (!hasSeenPrompt || (lastPromptTime && now - parseInt(lastPromptTime) > 1 * 24 * 60 * 60 * 1000)) {
            setShowInstallPrompt(true);
          }
        }, 1000);
      }
    };

    // Listen for app installed event
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowInstallPrompt(false);
      setShowManualPrompt(false);
      setDeferredPrompt(null);
      
      toast({
        title: "¡App instalada exitosamente!",
        description: "Somme ERP se ha instalado en tu dispositivo",
        duration: 5000
      });

      // Store analytics about installation
      if (isReady) {
        serviceWorker.storeAnalytics('pwa_installed', {
          platform: navigator.platform,
          userAgent: navigator.userAgent,
          timestamp: Date.now()
        });
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Para iOS Safari, mostrar instrucciones manuales después de un tiempo
    if (isIOS && isSafari && isMobile) {

      setTimeout(() => {
        const hasSeenManualPrompt = localStorage.getItem('pwa-manual-prompt-seen');
        const lastManualPromptTime = localStorage.getItem('pwa-manual-prompt-time');
        const now = Date.now();
        
        // Mostrar si nunca se ha visto, o si han pasado más de 1 día
        if (!hasSeenManualPrompt || (lastManualPromptTime && now - parseInt(lastManualPromptTime) > 1 * 24 * 60 * 60 * 1000)) {
          setShowManualPrompt(true);
        }
      }, 1500);
    }

    // Para Android Chrome: mostrar instrucciones manuales SIEMPRE después de 2 segundos
    // (a menos que ya esté instalada)
    if (isMobile && !isIOS && !isStandalone) {

      setTimeout(() => {
       
        const hasSeenManualPrompt = localStorage.getItem('pwa-manual-prompt-seen');
        const lastManualPromptTime = localStorage.getItem('pwa-manual-prompt-time');
        const now = Date.now();
        
        const shouldShow = !hasSeenManualPrompt || (lastManualPromptTime && now - parseInt(lastManualPromptTime) > 1 * 24 * 60 * 60 * 1000);
        
      
        
        if (shouldShow) {
          
          setShowManualPrompt(true);
        } 
      }, 2000);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isReady, serviceWorker, toast]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      logger.error('❌ deferredPrompt no está disponible');
      toast({
        title: "Error",
        description: "El evento de instalación no está disponible",
        variant: "destructive"
      });
      return;
    }

    // Verificar que el evento no haya expirado (máximo 1 hora)
    const timeSinceEvent = Date.now() - deferredPromptTime;
    const ONE_HOUR = 60 * 60 * 1000;
    
    if (timeSinceEvent > ONE_HOUR) {
      logger.error('❌ deferredPrompt ha expirado:', { timeSinceEvent, maxTime: ONE_HOUR });
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
      toast({
        title: "Error",
        description: "El evento de instalación ha expirado. Por favor recarga la página.",
        variant: "destructive"
      });
      return;
    }

    // Verificar que el objeto tiene el método prompt
    if (typeof deferredPrompt.prompt !== 'function') {
      logger.error('❌ deferredPrompt.prompt no es una función:', deferredPrompt);
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
      toast({
        title: "Error",
        description: "El evento de instalación no es válido. Por favor recarga la página.",
        variant: "destructive"
      });
      return;
    }

    setIsInstalling(true);

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        
        
        // Store analytics about install attempt
        if (isReady) {
          serviceWorker.storeAnalytics('pwa_install_accepted', {
            platform: navigator.platform,
            userAgent: navigator.userAgent,
            timestamp: Date.now()
          });
        }
        
        toast({
          title: "Instalando aplicación...",
          description: "La app se está instalando en tu dispositivo"
        });
      } else {
        
        
        // Store analytics about install dismissal
        if (isReady) {
          serviceWorker.storeAnalytics('pwa_install_dismissed', {
            platform: navigator.platform,
            userAgent: navigator.userAgent,
            timestamp: Date.now()
          });
        }
      }
    } catch (error) {
      logger.error('Error showing install prompt:', error);
      // Limpiar el deferredPrompt si falla
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
      toast({
        title: "Error al instalar",
        description: "No se pudo mostrar el prompt de instalación",
        variant: "destructive"
      });
    } finally {
      setIsInstalling(false);
    }

    setDeferredPrompt(null);
    setShowInstallPrompt(false);
    
    // Remember that user has seen the prompt
    localStorage.setItem('pwa-install-prompt-seen', 'true');
    localStorage.setItem('pwa-install-prompt-time', Date.now().toString());
  };

  const handleDismiss = () => {
    setShowInstallPrompt(false);
    setDeferredPrompt(null); // Limpiar el evento cuando se descarta
    localStorage.setItem('pwa-install-prompt-seen', 'true');
    localStorage.setItem('pwa-install-prompt-time', Date.now().toString());
    
    // Store analytics about prompt dismissal
    if (isReady) {
      serviceWorker.storeAnalytics('pwa_prompt_dismissed', {
        platform: navigator.platform,
        userAgent: navigator.userAgent,
        timestamp: Date.now()
      });
    }
  };

  const handleManualDismiss = () => {
    setShowManualPrompt(false);
    localStorage.setItem('pwa-manual-prompt-seen', 'true');
    localStorage.setItem('pwa-manual-prompt-time', Date.now().toString());
    
    // Store analytics about manual prompt dismissal
    if (isReady) {
      serviceWorker.storeAnalytics('pwa_manual_prompt_dismissed', {
        platform: navigator.platform,
        userAgent: navigator.userAgent,
        timestamp: Date.now()
      });
    }
  };

  // Show installed status briefly
  if (isInstalled) {
    return (
      <div className="fixed bottom-4 right-4 z-50 max-w-sm">
        <Card className="border-2 border-green-500/20 bg-background/95 backdrop-blur-sm shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <div className="font-medium text-sm">PWA Instalada</div>
                <div className="text-xs text-muted-foreground">
                  Somme ERP v{version}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Mostrar prompt automático para Chrome/Edge
  if (showInstallPrompt && deferredPrompt) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-sm">
        <Card className="border-2 border-primary/20 bg-background/95 backdrop-blur-sm shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Smartphone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base">Instalar Somme ERP</CardTitle>
                  <CardDescription className="text-sm">
                    Accede más rápido desde tu dispositivo
                  </CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDismiss}
                className="h-8 w-8 p-0 hover:bg-muted"
                disabled={isInstalling}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex gap-2">
              <Button
                onClick={handleInstallClick}
                size="sm"
                className="flex-1"
                disabled={isInstalling}
              >
                <Download className="h-4 w-4 mr-2" />
                {isInstalling ? 'Instalando...' : 'Instalar'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDismiss}
                className="flex-1"
                disabled={isInstalling}
              >
                Ahora no
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Mostrar instrucciones manuales para iOS Safari o Android Chrome (fallback)
  if (showManualPrompt) {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-sm">
        <Card className="border-2 border-blue-500/20 bg-background/95 backdrop-blur-sm shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Download className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-base">Instalar Somme ERP</CardTitle>
                  <CardDescription className="text-sm">
                    {isIOS ? 'Agregar a pantalla de inicio' : 'Instalar aplicación'}
                  </CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleManualDismiss}
                className="h-8 w-8 p-0 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                {isIOS ? 'Para instalar la app en iOS:' : 'Para instalar la app en Android:'}
              </div>
              {isIOS ? (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
                      1
                    </div>
                    <span>Toca el botón de compartir (abajo)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
                      2
                    </div>
                    <span>Selecciona "Agregar a pantalla de inicio"</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
                      3
                    </div>
                    <span>Confirma tocando "Agregar"</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <p className="font-semibold text-sm mb-2">Opción 1: Instalador automático</p>
                    <Button
                      onClick={async () => {
                        try {
                          // Intentar disparar el evento beforeinstallprompt manualmente
                          const event = new Event('beforeinstallprompt', { bubbles: true, cancelable: true });
                          const defaultPrevented = !window.dispatchEvent(event);
                          
                          if (defaultPrevented) {

                            toast({
                              title: "Instalador lanzado",
                              description: "Sigue los pasos en el diálogo emergente"
                            });
                          } else {
                            // Si no funciona, intentar acceder a navigator.getInstalledRelatedApps
                            if ('getInstalledRelatedApps' in navigator) {
                              const apps = await (navigator as unknown as { getInstalledRelatedApps: () => Promise<unknown[]> }).getInstalledRelatedApps();
                            
                            }
                            
                            toast({
                              title: "Usa la opción 2",
                              description: "Abre el menú ⋮ del navegador"
                            });
                          }
                        } catch (error) {
                          logger.error('Error:', error);
                          toast({
                            title: "No disponible",
                            description: "Usa la opción 2 (menú del navegador)"
                          });
                        }
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      Instalar Ahora
                    </Button>
                  </div>
                  
                  <div className="border-t pt-3">
                    <p className="font-semibold text-sm mb-2">Opción 2: Instalación manual</p>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
                          1
                        </div>
                        <span>Abre el menú del navegador (⋮)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
                          2
                        </div>
                        <span>Selecciona "Instalar aplicación" o "Agregar a pantalla de inicio"</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
                          3
                        </div>
                        <span>Confirma la instalación</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleManualDismiss}
                className="w-full"
              >
                Entendido
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}