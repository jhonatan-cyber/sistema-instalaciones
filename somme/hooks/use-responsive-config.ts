"use client";

import { useViewport, ViewportMode } from "./use-viewport";

// Configuraciones personalizadas por módulo
export interface ResponsiveConfig {
  showStats: {
    mobile: boolean;
    tablet: boolean;
    desktop: boolean;
  };
  showTable: {
    mobile: boolean;
    tablet: boolean;
    desktop: boolean;
  };
  showCards: {
    mobile: boolean;
    tablet: boolean;
    desktop: boolean;
  };
  customBreakpoints?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
}

// Configuraciones predefinidas
export const RESPONSIVE_CONFIGS = {
  // Configuración estándar (actual)
  standard: {
    showStats: { mobile: false, tablet: true, desktop: true },
    showTable: { mobile: false, tablet: false, desktop: true },
    showCards: { mobile: true, tablet: true, desktop: false },
  },
  
  // Configuración compacta (stats solo en desktop)
  compact: {
    showStats: { mobile: false, tablet: false, desktop: true },
    showTable: { mobile: false, tablet: false, desktop: true },
    showCards: { mobile: true, tablet: true, desktop: false },
  },
  
  // Configuración híbrida (tabla desde tablet)
  hybrid: {
    showStats: { mobile: false, tablet: true, desktop: true },
    showTable: { mobile: false, tablet: true, desktop: true },
    showCards: { mobile: true, tablet: false, desktop: false },
  },
  
  // Configuración móvil-first (siempre cards)
  mobileFirst: {
    showStats: { mobile: true, tablet: true, desktop: true },
    showTable: { mobile: false, tablet: false, desktop: false },
    showCards: { mobile: true, tablet: true, desktop: true },
  },
  
  // Configuración desktop-only (tabla siempre)
  desktopOnly: {
    showStats: { mobile: true, tablet: true, desktop: true },
    showTable: { mobile: true, tablet: true, desktop: true },
    showCards: { mobile: false, tablet: false, desktop: false },
  },
} as const;

export type ResponsiveConfigName = keyof typeof RESPONSIVE_CONFIGS;

// Hook para usar configuraciones personalizadas
export function useResponsiveConfig(
  configName: ResponsiveConfigName = "standard",
  customConfig?: Partial<ResponsiveConfig>
) {
  const viewport = useViewport();
  const config = { ...RESPONSIVE_CONFIGS[configName], ...customConfig };
  
  const currentConfig = {
    showStats: config.showStats[viewport.mode],
    showTable: config.showTable[viewport.mode],
    showCards: config.showCards[viewport.mode],
  };

  return {
    ...viewport,
    config: currentConfig,
    
    // Clases CSS generadas
    statsClasses: currentConfig.showStats ? "block" : "hidden",
    tableClasses: currentConfig.showTable ? "block" : "hidden",
    cardsClasses: currentConfig.showCards ? "block" : "hidden",
    
    // Clases Tailwind responsivas (para compatibilidad)
    statsResponsive: getResponsiveClasses(config.showStats),
    tableResponsive: getResponsiveClasses(config.showTable),
    cardsResponsive: getResponsiveClasses(config.showCards),
  };
}

// Función auxiliar para generar clases responsivas
function getResponsiveClasses(config: { mobile: boolean; tablet: boolean; desktop: boolean }) {
  const classes = [];
  
  // Base: móvil
  if (!config.mobile) classes.push("hidden");
  
  // Tablet (sm)
  if (config.tablet && !config.mobile) classes.push("sm:block");
  if (!config.tablet && config.mobile) classes.push("sm:hidden");
  
  // Desktop (xl)
  if (config.desktop && !config.tablet) classes.push("xl:block");
  if (!config.desktop && config.tablet) classes.push("xl:hidden");
  
  return classes.join(" ") || "block";
}

// Hook simplificado para casos específicos
export function useModuleLayout(moduleName: string) {
  // Aquí podrías cargar configuraciones específicas por módulo
  // desde localStorage, API, etc.
  
  const savedConfig = typeof window !== "undefined" 
    ? localStorage.getItem(`layout-${moduleName}`)
    : null;
    
  const configName = (savedConfig as ResponsiveConfigName) || "standard";
  
  return useResponsiveConfig(configName);
}

// Función para guardar configuración de módulo
export function saveModuleLayout(moduleName: string, configName: ResponsiveConfigName) {
  if (typeof window !== "undefined") {
    localStorage.setItem(`layout-${moduleName}`, configName);
  }
}