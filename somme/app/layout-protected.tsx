"use client";

import type React from "react";
import { Sidebar } from "@/components/common/sidebar";
import { AppHeader } from "@/components/common/app-header";
import { GlobalBarcodeScanner } from "@/components/features/global-barcode-scanner";
import { useAuth } from "@/lib/auth-context";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Loader2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { clearInvalidUserData } from "@/lib/user-validation";
import { usePWATracking } from "@/hooks/use-pwa-tracking";
import { PWAInstallPrompt } from "@/components/pwa/pwa-install-prompt";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const hasRedirected = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [hideNavbar, setHideNavbar] = useState(false);
  const [sessionExpiredOpen, setSessionExpiredOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const isInitialized = useRef(false);

  // Memoizar funciones para evitar re-renders
  const toggleSidebar = useCallback(() => {
    const newState = !sidebarOpen;
    setSidebarOpen(newState);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setHideNavbar(newState);
    }
  }, [sidebarOpen]);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    setHideNavbar(false);
  }, []);

  const handleMenuClick = useCallback(() => {
    toggleSidebar();
  }, [toggleSidebar]);

  const handleShow = useCallback(() => {
    setHideNavbar(false);
  }, []);

  const handleOverlayClick = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  // PWA Analytics tracking
  usePWATracking();

  // Inicializar sistema y limpiar datos inválidos - solo una vez
  useEffect(() => {
    if (typeof window !== "undefined" && !isInitialized.current) {
      isInitialized.current = true;
      clearInvalidUserData(); // Limpiar datos de usuario inválidos al cargar
    }
  }, []);

  // Manejar redirección - solo cuando sea necesario
  useEffect(() => {
    // Evitar múltiples redirecciones
    if (!isLoading && !user && !hasRedirected.current) {
      hasRedirected.current = true;
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  // Memoizar el contenido de carga
  const loadingContent = useMemo(() => (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-2">
        <Loader2 size={32} className="animate-spin text-primary" />
        <p className="text-muted-foreground">Cargando…</p>
      </div>
    </div>
  ), []);

  // Memoizar el overlay del sidebar
  const sidebarOverlay = useMemo(() => (
    sidebarOpen && (
      <button
        type="button"
        aria-label="Cerrar menú"
        className="md:hidden fixed inset-0 bg-black/50 z-40"
        onClick={handleOverlayClick}
      />
    )
  ), [sidebarOpen, handleOverlayClick]);

  useEffect(() => {
    const onSessionExpired = () => setSessionExpiredOpen(true);
    window.addEventListener("session-expired", onSessionExpired as EventListener);
    return () => window.removeEventListener("session-expired", onSessionExpired as EventListener);
  }, []);

  const handleSessionExpiredAccept = useCallback(() => {
    setSessionExpiredOpen(false);
    router.replace("/login");
  }, [router]);

  if (isLoading) {
    return loadingContent;
  }

  if (!user) {
    return null; // Evitar flash de contenido antes de redirigir
  }

  return (
    <div
      className="flex h-screen bg-background overflow-hidden max-w-[100vw]"
      style={{
        paddingBottom:
          "var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))",
      }}
    >
      <a href="#main-content" className="sr-only z-[100] rounded-md bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:ring-2 focus:ring-ring">Saltar al contenido principal</a>
      {/* Escáner global de códigos de barras */}
      <GlobalBarcodeScanner />

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />

      <Sidebar isOpen={sidebarOpen} setIsOpen={closeSidebar} collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden px-2 pt-2">
        <AppHeader 
          onMenuClick={handleMenuClick} 
          hidden={hideNavbar}
          onShow={handleShow}
          onToggleSidebarCollapse={() => setSidebarCollapsed((s) => !s)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 min-h-0 overflow-hidden pt-2"
          style={{
            paddingBottom:
              "var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))",
          }}
        >
          <div className="h-full overflow-y-auto overflow-x-hidden p-3 md:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
                transition={{
                  duration: 0.3,
                  ease: "easeOut",
                }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
      {/* Overlay para cerrar sidebar en móvil */}
      {sidebarOverlay}
      <Dialog open={sessionExpiredOpen}>
        <DialogContent className="max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Sesión expirada</DialogTitle>
            <DialogDescription>
              Tu sesión venció. Debes iniciar sesión nuevamente para continuar.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={handleSessionExpiredAccept}>Aceptar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
