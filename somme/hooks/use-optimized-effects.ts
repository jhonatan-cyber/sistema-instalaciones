"use client";

import { useEffect, useRef, useCallback } from 'react';
import { logger } from "@/lib/server/logger";
/**
 * Hook optimizado para manejar efectos que pueden causar re-renders infinitos
 * Especialmente ÃƒÆ’Ã‚ºtil para pÃƒÆ’Ã‚¡ginas de mÃƒÆ’Ã‚³dulos que cargan datos
 */
export function useOptimizedEffects() {
  const mountedRef = useRef(false);
  const timersRef = useRef<{ [key: string]: NodeJS.Timeout }>({});
  const callbacksRef = useRef<{ [key: string]: () => void }>({});

  // Marcar como montado
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Limpiar todos los timers al desmontar
      Object.values(timersRef.current).forEach(timer => {
        if (timer) clearTimeout(timer);
      });
      timersRef.current = {};
    };
  }, []);

  /**
   * Ejecuta un callback solo si el componente estÃƒÆ’Ã‚¡ montado
   */
  const safeCallback = useCallback((callback: () => void) => {
    if (mountedRef.current) {
      callback();
    }
  }, []);

  /**
   * Programa un timeout que se limpia automÃƒÆ’Ã‚¡ticamente al desmontar
   */
  const safeTimeout = useCallback((callback: () => void, delay: number, key?: string) => {
    const timeoutKey = key || `timeout_${Date.now()}_${Math.random()}`;
    
    // Limpiar timeout anterior si existe
    if (timersRef.current[timeoutKey]) {
      clearTimeout(timersRef.current[timeoutKey]);
    }

    timersRef.current[timeoutKey] = setTimeout(() => {
      safeCallback(callback);
      delete timersRef.current[timeoutKey];
    }, delay);

    return timeoutKey;
  }, [safeCallback]);

  /**
   * Programa un interval que se limpia automÃƒÆ’Ã‚¡ticamente al desmontar
   */
  const safeInterval = useCallback((callback: () => void, delay: number, key?: string) => {
    const intervalKey = key || `interval_${Date.now()}_${Math.random()}`;
    
    // Limpiar interval anterior si existe
    if (timersRef.current[intervalKey]) {
      clearInterval(timersRef.current[intervalKey]);
    }

    timersRef.current[intervalKey] = setInterval(() => {
      safeCallback(callback);
    }, delay);

    return intervalKey;
  }, [safeCallback]);

  /**
   * Limpia un timer especÃƒÆ’Ã‚­fico
   */
  const clearTimer = useCallback((key: string) => {
    if (timersRef.current[key]) {
      clearTimeout(timersRef.current[key]);
      clearInterval(timersRef.current[key]);
      delete timersRef.current[key];
    }
  }, []);

  /**
   * Debounce una funciÃƒÆ’Ã‚³n para evitar llamadas excesivas
   */
  const debounce = useCallback((callback: (...args: unknown[]) => void, delay: number, key?: string) => {
    const debounceKey = key || `debounce_${Date.now()}_${Math.random()}`;
    
    return (...args: unknown[]) => {
      // Limpiar timeout anterior
      if (timersRef.current[debounceKey]) {
        clearTimeout(timersRef.current[debounceKey]);
      }

      timersRef.current[debounceKey] = setTimeout(() => {
        safeCallback(() => callback(...args));
        delete timersRef.current[debounceKey];
      }, delay);
    };
  }, [safeCallback]);

  /**
   * Throttle una funciÃƒÆ’Ã‚³n para limitar la frecuencia de llamadas
   */
  const throttle = useCallback((callback: (...args: unknown[]) => void, delay: number, key?: string) => {
    const throttleKey = key || `throttle_${Date.now()}_${Math.random()}`;
    let lastCall = 0;
    
    return (...args: unknown[]) => {
      const now = Date.now();
      if (now - lastCall >= delay) {
        lastCall = now;
        safeCallback(() => callback(...args));
      }
    };
  }, [safeCallback]);

  /**
   * Ejecuta un efecto solo una vez, incluso si las dependencias cambian
   */
  const useOnceEffect = useCallback((effect: () => void | (() => void), key?: string) => {
    const effectKey = key || 'once_effect';
    if (callbacksRef.current[effectKey]) return;
    callbacksRef.current[effectKey] = () => {};
    const cleanup = effect();
    if (typeof cleanup === 'function') {
      callbacksRef.current[`cleanup_${effectKey}`] = cleanup;
    }
  }, []); // Dependencias vacÃƒÆ’Ã‚­as intencionalmente

  return {
    safeCallback,
    safeTimeout,
    safeInterval,
    clearTimer,
    debounce,
    throttle,
    useOnceEffect,
    isMounted: () => mountedRef.current,
  };
}

/**
 * Hook especÃƒÆ’Ã‚­fico para optimizar la carga de datos en mÃƒÆ’Ã‚³dulos
 */
export function useOptimizedDataLoading<T>(
  loadFunction: () => Promise<T>,
  dependencies: unknown[] = [],
  options: {
    debounceMs?: number;
    retryAttempts?: number;
    retryDelay?: number;
  } = {}
) {
  const { safeCallback, debounce, safeTimeout } = useOptimizedEffects();
  const { debounceMs = 300, retryAttempts = 3, retryDelay = 1000 } = options;
  
  const loadingRef = useRef(false);
  const attemptsRef = useRef(0);
  const lastDepsRef = useRef<string>('');

  const debouncedLoad = useCallback(
    debounce(async () => {
      const currentDeps = JSON.stringify(dependencies);
      
      // Solo cargar si las dependencias realmente cambiaron
      if (currentDeps === lastDepsRef.current && attemptsRef.current === 0) {
        return;
      }
      
      lastDepsRef.current = currentDeps;
      
      if (loadingRef.current) return;
      
      loadingRef.current = true;
      attemptsRef.current = 0;

      const attemptLoad = async (): Promise<void> => {
        try {
          await loadFunction();
          attemptsRef.current = 0;
        } catch (error) {
          attemptsRef.current++;
          
          if (attemptsRef.current < retryAttempts) {
            safeTimeout(() => {
              attemptLoad();
            }, retryDelay * attemptsRef.current);
          } else {
            logger.error('Max retry attempts reached:', error);
          }
        } finally {
          safeCallback(() => {
            loadingRef.current = false;
          });
        }
      };

      await attemptLoad();
    }, debounceMs, 'data_loading'),
    [loadFunction, debounceMs, retryAttempts, retryDelay, safeCallback, safeTimeout, debounce]
  );

  useEffect(() => {
    debouncedLoad();
  }, dependencies);

  return {
    isLoading: () => loadingRef.current,
    retry: () => {
      attemptsRef.current = 0;
      debouncedLoad();
    }
  };
}
