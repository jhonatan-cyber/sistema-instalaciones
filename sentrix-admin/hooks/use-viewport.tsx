"use client";

import React, { useState, useEffect, createContext, useContext } from "react";


export const BREAKPOINTS = {
  mobile: 0,
  tablet: 640,
  desktop: 1280,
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
        showStats: !isMobile,
      });
    };


    updateViewport();


    window.addEventListener("resize", updateViewport);

    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  return viewport;
}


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


export function useResponsiveLayout() {
  const viewport = useViewport();

  return {

    tableClasses: viewport.showTable ? "block" : "hidden",
    cardsClasses: viewport.showCards ? "block" : "hidden",
    statsClasses: viewport.showStats ? "block" : "hidden",


    tableResponsive: viewport.showTable ? "hidden xl:block" : "hidden",
    cardsResponsive: viewport.showCards ? "xl:hidden" : "hidden",
    statsResponsive: viewport.showStats ? "hidden sm:block" : "hidden",


    ...viewport,
  };
}