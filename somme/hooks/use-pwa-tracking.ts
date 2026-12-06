"use client";

import { useEffect, useRef, useMemo, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { usePWAAnalytics } from '@/lib/pwa-analytics';

type NetworkConnectionInfo = {
  type?: string
  effectiveType?: string
  downlink?: number
  rtt?: number
  addEventListener?: (type: string, listener: () => void) => void
  removeEventListener?: (type: string, listener: () => void) => void
}

// Hook para tracking automático de navegación PWA
export function usePWATracking() {
  const pathname = usePathname();
  const { trackPageVisit, getUsageStats, getHighPriorityPages } = usePWAAnalytics();
  const lastPathRef = useRef<string>('');
  const isInitializedRef = useRef(false);

  // Memoizar las funciones para evitar re-renders
  const memoizedTrackPageVisit = useCallback((path: string) => {
    trackPageVisit(path);
  }, [trackPageVisit]);

  useEffect(() => {
    // Solo ejecutar en el cliente y una vez inicializado
    if (typeof window === 'undefined') return;
    
    // Evitar tracking en la primera carga hasta que esté completamente inicializado
    if (!isInitializedRef.current) {
      isInitializedRef.current = true;
      lastPathRef.current = pathname;
      return;
    }

    // Solo trackear si la ruta cambió realmente
    if (pathname !== lastPathRef.current) {
      lastPathRef.current = pathname;
      
      // Usar requestIdleCallback si está disponible para no bloquear el hilo principal
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          memoizedTrackPageVisit(pathname);
        });
      } else {
        // Fallback con setTimeout
        setTimeout(() => {
          memoizedTrackPageVisit(pathname);
        }, 0);
      }
    }
  }, [pathname, memoizedTrackPageVisit]);

  return useMemo(() => ({
    getUsageStats,
    getHighPriorityPages,
    currentPath: pathname
  }), [getUsageStats, getHighPriorityPages, pathname]);
}

// Hook para analytics de rendimiento
export function usePWAPerformance() {
  const performanceRef = useRef<{
    navigationStart: number;
    loadComplete: number;
    firstContentfulPaint?: number;
    largestContentfulPaint?: number;
  }>({
    navigationStart: 0,
    loadComplete: 0
  });

  useEffect(() => {
    // Solo ejecutar en el cliente
    if (typeof window === 'undefined') return;

    // Registrar métricas de rendimiento
    const recordPerformanceMetrics = () => {
      if ('performance' in window) {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

        performanceRef.current = {
          navigationStart: 0,
          loadComplete: navigation.loadEventEnd,
        };

        // Web Vitals
        if ('PerformanceObserver' in window) {
          // First Contentful Paint
          const fcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const fcp = entries.find(entry => entry.name === 'first-contentful-paint');
            if (fcp) {
              performanceRef.current.firstContentfulPaint = fcp.startTime;
            }
          });

          try {
            fcpObserver.observe({ entryTypes: ['paint'] });
          } catch (e) {
            // Fallback si no es compatible
          }

          // Largest Contentful Paint
          const lcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const lastEntry = entries[entries.length - 1];
            if (lastEntry) {
              performanceRef.current.largestContentfulPaint = lastEntry.startTime;
            }
          });

          try {
            lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
          } catch (e) {
            // Fallback si no es compatible
          }
        }
      }
    };

    // Registrar métricas cuando la página esté completamente cargada
    if (document.readyState === 'complete') {
      recordPerformanceMetrics();
    } else {
      window.addEventListener('load', recordPerformanceMetrics);
    }

    return () => {
      window.removeEventListener('load', recordPerformanceMetrics);
    };
  }, []);

  const getPerformanceMetrics = () => {
    const metrics = performanceRef.current;
    const loadTime = metrics.loadComplete - metrics.navigationStart;

    return {
      loadTime,
      firstContentfulPaint: metrics.firstContentfulPaint,
      largestContentfulPaint: metrics.largestContentfulPaint,
      isGoodPerformance: loadTime < 2000, // Menos de 2 segundos
      performanceGrade: loadTime < 1000 ? 'A' : loadTime < 2000 ? 'B' : loadTime < 3000 ? 'C' : 'D'
    };
  };

  return useMemo(() => ({
    getPerformanceMetrics
  }), []);
}

// Hook para monitoreo de conexión y cache
export function usePWAConnection() {
  const connectionRef = useRef({
    isOnline: true, // Valor por defecto para SSR
    connectionType: 'unknown',
    effectiveType: 'unknown',
    downlink: 0,
    rtt: 0
  });

  useEffect(() => {
    // Solo ejecutar en el cliente
    if (typeof window === 'undefined') return;

    const updateConnectionInfo = () => {
      if ('connection' in navigator) {
        const connection = (navigator as unknown as { connection?: NetworkConnectionInfo }).connection;
        connectionRef.current = {
          isOnline: navigator.onLine,
          connectionType: connection?.type || 'unknown',
          effectiveType: connection?.effectiveType || 'unknown',
          downlink: connection?.downlink || 0,
          rtt: connection?.rtt || 0
        };
      } else {
        connectionRef.current.isOnline = navigator.onLine;
      }
    };

    const handleOnline = () => {
      updateConnectionInfo();
      // Notificar al service worker que volvió la conexión
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'CONNECTION_RESTORED',
          timestamp: Date.now()
        });
      }
    };

    const handleOffline = () => {
      updateConnectionInfo();
    };

    // Listeners de eventos
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listener para cambios de conexión (si está disponible)
    if ('connection' in navigator) {
      (navigator as unknown as { connection?: NetworkConnectionInfo }).connection?.addEventListener?.('change', updateConnectionInfo);
    }

    // Actualización inicial
    updateConnectionInfo();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);

      if ('connection' in navigator) {
        (navigator as unknown as { connection?: NetworkConnectionInfo }).connection?.removeEventListener?.('change', updateConnectionInfo);
      }
    };
  }, []);

  const getConnectionInfo = () => connectionRef.current;

  const getCacheStats = async () => {
    // Solo ejecutar en el cliente
    if (typeof window === 'undefined') return null;

    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      return new Promise((resolve) => {
        const channel = new MessageChannel();

        channel.port1.onmessage = (event) => {
          if (event.data.type === 'ANALYTICS_DATA') {
            resolve(event.data.data);
          }
        };

        navigator.serviceWorker.controller?.postMessage(
          { type: 'GET_ANALYTICS' },
          [channel.port2]
        );

        // Timeout después de 5 segundos
        setTimeout(() => resolve(null), 5000);
      });
    }

    return null;
  };

  return useMemo(() => ({
    getConnectionInfo,
    getCacheStats
  }), []);
}