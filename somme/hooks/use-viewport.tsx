"use client";

import React, { useState, useEffect, createContext, useContext } from "react";

// Definir breakpoints
export const BREAKPOINTS = {
  mobile: 0,
  tablet: 640, // sm
  desktop: 1280, // xl
} as const;

export type ViewportMode = "mobile" | "tablet" | "desktop";

export interface ViewportConfig {
  mode: ViewportMode;
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  showTable: boolean;
  showCards: boolean;
  showStats: boolean;
}

// Hook para detectar el viewport actual
export function useViewport(): ViewportConfig {
  const [viewport, setViewport] = useState<ViewportConfig>({
    mode: "desktop",
    width: 1280,
    height: 720,
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    showTable: true,
    showCards: false,
    showStats: true,
  });

  useEffect(() => {
    const updateViewport = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      let mode: ViewportMode = "desktop";
      if (width < BREAKPOINTS.tablet) {
        mode = "mobile";
      } else if (width < BREAKPOINTS.desktop) {
        mode = "tablet";
      }

      const isMobile = mode === "mobile";
      const isTablet = mode === "tablet";
      const isDesktop = mode === "desktop";

      setViewport({
        mode,
        width,
        height,
        isMobile,
        isTablet,
        isDesktop,
        showTable: isDesktop,
        showCards: isMobile || isTablet,
        showStats: !isMobile, // Estadísticas en tablet y desktop
      });
    };

    // Ejecutar al montar
    updateViewport();

    // Escuchar cambios de tamaño
    window.addEventListener("resize", updateViewport);
    
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  return viewport;
}

// Context para compartir viewport globalmente
const ViewportContext = createContext<ViewportConfig | null>(null);

export function ViewportProvider({ children }: { children: React.ReactNode }) {
  const viewport = useViewport();
  
  return (
    <ViewportContext.Provider value={viewport}>
      {children}
    </ViewportContext.Provider>
  );
}

export function useViewportContext(): ViewportConfig {
  const context = useContext(ViewportContext);
  if (!context) {
    throw new Error("useViewportContext must be used within ViewportProvider");
  }
  return context;
}

// Hook simplificado para casos comunes
export function useResponsiveLayout() {
  const viewport = useViewport();
  
  return {
    // Clases CSS para mostrar/ocultar elementos
    tableClasses: viewport.showTable ? "block" : "hidden",
    cardsClasses: viewport.showCards ? "block" : "hidden",
    statsClasses: viewport.showStats ? "block" : "hidden",
    
    // Clases Tailwind completas
    tableResponsive: viewport.showTable ? "hidden xl:block" : "hidden",
    cardsResponsive: viewport.showCards ? "xl:hidden" : "hidden",
    statsResponsive: viewport.showStats ? "hidden sm:block" : "hidden",
    
    // Estados booleanos
    ...viewport,
  };
}