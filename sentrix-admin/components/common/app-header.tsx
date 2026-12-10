"use client"

import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Settings, LogOut, Menu, User, ChevronDown, Download, Bell, BellOff, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ModeToggle } from "@/components/common/mode-toggle"
import { NotificationsDropdown } from "@/components/notifications/notifications-dropdown"
import { NotificationStatusIndicator } from "@/components/notifications/notification-status-indicator"
import { OnlineStatusPill, SyncQueueBadge } from "@/components/pwa/offline-sync-status"
import { showEnableNotificationsDialog } from "@/hooks/use-enable-notifications-dialog"
import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { usePWANotifications } from "@/lib/pwa-notifications"
import { useNotificationStatus } from "@/hooks/use-notification-status"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string; platform: string }>;
}
import { toast } from "sonner"
import { logger } from "@/lib/server/logger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface AppHeaderProps {
  onMenuClick?: () => void;
  hidden?: boolean;
  onShow?: () => void;
  onToggleSidebarCollapse?: () => void;
  sidebarCollapsed?: boolean;
}

export function AppHeader({ onMenuClick, hidden,  onToggleSidebarCollapse, sidebarCollapsed }: AppHeaderProps) {
  const { user, logout } = useAuth()
  const { subscribeToPush, requestPermission } = usePWANotifications()
  const { status: notificationStatus, refresh: refreshNotificationStatus } = useNotificationStatus()
  const router = useRouter()
  const [canInstall, setCanInstall] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  const roleName =
    typeof user?.role === "string"
      ? user.role.toLowerCase()
      : (
          user?.role as { name?: string } | null | undefined
        )?.name?.toLowerCase?.() ?? ""
  // Verificar si es administrador
  const isAdmin = roleName === "admin" || roleName === "administrador"
  const isInstallerRole =
    roleName.includes("instalador") ||
    roleName.includes("installer") ||
    roleName.includes("tecnico") ||
    roleName.includes("técnico")

  useEffect(() => {
    // Check if app is already installed
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isInWebAppiOS = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    
    if (isStandalone || isInWebAppiOS) {
      setCanInstall(false);
      return;
    }

    // Listen for the beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setCanInstall(true);
    };

    // Listen for app installed event
    const handleAppInstalled = () => {
      setCanInstall(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        logger.info('User accepted the install prompt');
        setCanInstall(false);
      }
    } catch (error) {
      logger.error('Error showing install prompt:', error);
    }

    setDeferredPrompt(null);
  };

  const handleTogglePushInstaller = async () => {
    try {
      if (!notificationStatus.isActive) {
        const permission = await requestPermission()
        if (permission !== "granted") {
          toast.error("Permiso de notificaciones denegado")
          return
        }
        const subscribed = await subscribeToPush()
        if (!subscribed) {
          localStorage.removeItem("notifications-subscribed")
          toast.error("No se pudo activar notificaciones push")
          return
        }
        localStorage.setItem("notifications-subscribed", "true")
        toast.success("Notificaciones push activadas")
      } else {
        const registration = await navigator.serviceWorker.ready
        const subscription = await registration.pushManager.getSubscription()
        if (subscription) {
          await subscription.unsubscribe()
        }
        localStorage.removeItem("notifications-subscribed")
        toast.success("Notificaciones push desactivadas")
      }
      await refreshNotificationStatus()
    } catch (error) {
      localStorage.removeItem("notifications-subscribed")
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo cambiar notificaciones push"
      toast.error("Error al cambiar notificaciones push", {
        description: message,
      })
    }
  }

  return (
    <header 
      className={cn(
        "sticky top-2 z-50 mx-2 md:mx-4 rounded-2xl bg-card shadow-xl border border-border/50 transition-transform duration-300 ease-out md:translate-y-0",
        hidden && "-translate-y-[calc(100%+1rem)]"
      )}
      style={{ 
        top: "calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 0.5rem)",
      }}
    >
      <div className="flex h-14 items-center justify-between px-4 md:px-6">
        {/* Sección izquierda: Botón hamburguesa (móvil) + Título */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Botón hamburguesa solo en móvil */}
            <button
              onClick={onMenuClick}
              className="md:hidden p-2 -ml-2 rounded-lg hover:bg-muted transition-colors"
              aria-label="Abrir menú"
            >
              <Menu size={24} className="text-foreground" />
            </button>

            {/* Botón de colapsar/expandir sidebar en desktop (lado izquierdo) */}
            <button
              onClick={onToggleSidebarCollapse}
              className="hidden md:inline-flex p-2 rounded-lg hover:bg-muted transition-colors"
              aria-label={sidebarCollapsed ? "Expandir sidebar" : "Colapsar sidebar"}
            >
              {sidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            </button>
        </div>

        {/* Sección derecha: Iconos y acciones */}
        <div className="flex items-center gap-2 md:gap-4 shrink-0">
          {/* Indicador de conexión y cola de sincronización */}
          <div className="hidden md:flex items-center gap-2">
            <OnlineStatusPill />
            <SyncQueueBadge />
          </div>

          {/* Indicador de estado de notificaciones - Solo en móvil */}
          <div className="md:hidden">
            <NotificationStatusIndicator 
              size="sm" 
              onClick={showEnableNotificationsDialog}
            />
          </div>

          
          {/* Botón de instalación PWA */}
          {canInstall && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Instalar aplicación"
              onClick={handleInstallApp}
              className="relative"
              title="Instalar aplicación"
            >
              <Download size={20} />
            </Button>
          )}

          {isInstallerRole && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={notificationStatus.isActive ? "Desactivar notificaciones push" : "Activar notificaciones push"}
              onClick={handleTogglePushInstaller}
              title={notificationStatus.isActive ? "Desactivar push" : "Activar push"}
            >
              {notificationStatus.isActive ? <Bell size={20} /> : <BellOff size={20} />}
            </Button>
          )}
          
          <ModeToggle />

          {user && <NotificationsDropdown />}

          {/* Dropdown de Perfil de Usuario - Versión móvil */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menú de usuario">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.image || ""} alt={`${user?.firstName} ${user?.lastName}`} />
                  <AvatarFallback>{user?.firstName?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.email}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground font-medium">
                    {user?.role}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/profile")}>
                <User className="mr-2 h-4 w-4" />
                <span>Mi Perfil</span>
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem onClick={() => router.push("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configuración</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar Sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Dropdown de Perfil de Usuario - Versión desktop */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="hidden md:flex items-center gap-3 pl-4 border-l border-border cursor-pointer hover:bg-muted/50 transition-colors rounded-lg pr-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.image || ""} alt={`${user?.firstName} ${user?.lastName}`} />
                  <AvatarFallback>{user?.firstName?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="text-sm">
                  <span className="text-sm font-medium flex items-center gap-1">
                    {user?.firstName} {user?.lastName}
                    <ChevronDown size={14} className="text-muted-foreground" />
                  </span>
                  <p className="text-xs text-muted-foreground">{user?.role}</p>
                </div>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/profile")}>
                <User className="mr-2 h-4 w-4" />
                <span>Mi Perfil</span>
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem onClick={() => router.push("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configuración</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar Sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
