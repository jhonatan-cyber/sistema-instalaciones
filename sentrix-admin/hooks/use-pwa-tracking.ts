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


export function usePWATracking() {
  const pathname = usePathname();
  const { trackPageVisit, getUsageStats, getHighPriorityPages } = usePWAAnalytics();
  const lastPathRef = useRef<string>('');
  const isInitializedRef = useRef(false);


  const memoizedTrackPageVisit = useCallback((path: string) => {
    trackPageVisit(path);
  }, [trackPageVisit]);

  useEffect(() => {

    if (typeof window === 'undefined') return;


    if (!isInitializedRef.current) {
      isInitializedRef.current = true;
      lastPathRef.current = pathname;
      return;
    }


    if (pathname !== lastPathRef.current) {
      lastPathRef.current = pathname;


      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          memoizedTrackPageVisit(pathname);
        });
      } else {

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

    if (typeof window === 'undefined') return;


    const recordPerformanceMetrics = () => {
      if ('performance' in window) {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

        performanceRef.current = {
          navigationStart: 0,
          loadComplete: navigation.loadEventEnd,
        };


        if ('PerformanceObserver' in window) {

          const fcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const fcp = entries.find(entry => entry.name === 'first-contentful-paint');
            if (fcp) {
              performanceRef.current.firstContentfulPaint = fcp.startTime;
            }
          });

          try {
            fcpObserver.observe({ entryTypes: ['paint'] });
          } catch  {

          }


          const lcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const lastEntry = entries[entries.length - 1];
            if (lastEntry) {
              performanceRef.current.largestContentfulPaint = lastEntry.startTime;
            }
          });

          try {
            lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
          } catch  {

          }
        }
      }
    };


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
      isGoodPerformance: loadTime < 2000,
      performanceGrade: loadTime < 1000 ? 'A' : loadTime < 2000 ? 'B' : loadTime < 3000 ? 'C' : 'D'
    };
  };

  return useMemo(() => ({
    getPerformanceMetrics
  }), []);
}


export function usePWAConnection() {
  const connectionRef = useRef({
    isOnline: true,
    connectionType: 'unknown',
    effectiveType: 'unknown',
    downlink: 0,
    rtt: 0
  });

  useEffect(() => {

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


    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);


    if ('connection' in navigator) {
      (navigator as unknown as { connection?: NetworkConnectionInfo }).connection?.addEventListener?.('change', updateConnectionInfo);
    }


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