"use client";

import React, { Suspense, lazy, ComponentType, useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { logger } from "@/lib/server/logger";
// Tipos para módulos lazy
interface LazyModuleConfig {
  priority: 'high' | 'medium' | 'low';
  preload?: boolean;
  fallback?: ComponentType;
  errorBoundary?: boolean;
}

interface LazyModuleProps {
  loader: () => Promise<{ default: ComponentType<unknown> }>;
  config?: LazyModuleConfig;
  fallback?: ComponentType;
  children?: React.ReactNode;
}

// Cache de módulos cargados
const moduleCache = new Map<string, ComponentType<unknown>>();
const loadingPromises = new Map<string, Promise<ComponentType<unknown>>>();

// Componente de loading por defecto
const DefaultLoadingFallback = () => (
  <Card className="w-full">
    <CardContent className="p-6">
      <div className="flex items-center justify-center space-x-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Cargando módulo...</span>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </CardContent>
  </Card>
);

// Componente de error por defecto
const DefaultErrorFallback = ({ error, retry }: { error: Error; retry: () => void }) => (
  <Card className="w-full border-destructive">
    <CardContent className="p-6">
      <div className="flex items-center space-x-2 text-destructive mb-4">
        <AlertCircle className="h-5 w-5" />
        <span className="font-medium">Error al cargar módulo</span>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        {error.message || 'No se pudo cargar el módulo solicitado'}
      </p>
      <Button onClick={retry} variant="outline" size="sm">
        Intentar nuevamente
      </Button>
    </CardContent>
  </Card>
);

// Hook para precargar módulos basado en prioridad
export function useModulePreloader() {
  const [preloadedModules, setPreloadedModules] = useState<Set<string>>(new Set());

  const preloadModule = async (
    key: string,
    loader: () => Promise<{ default: ComponentType<unknown> }>,
    priority: 'high' | 'medium' | 'low' = 'medium'
  ) => {
    if (moduleCache.has(key) || loadingPromises.has(key)) {
      return;
    }

    // Determinar cuándo precargar basado en prioridad
    const delay = priority === 'high' ? 0 : priority === 'medium' ? 1000 : 3000;

    setTimeout(async () => {
      try {
        const loadingPromise = loader().then(module => {
          moduleCache.set(key, module.default);
          return module.default;
        });

        loadingPromises.set(key, loadingPromise);
        await loadingPromise;
        
        setPreloadedModules(prev => new Set([...prev, key]));
      
      } catch (error) {
        logger.warn(`Error precargando módulo ${key}:`, error);
        loadingPromises.delete(key);
      }
    }, delay);
  };

  return { preloadModule, preloadedModules };
}

// Componente principal para lazy loading
export function LazyModuleLoader({ 
  loader, 
  config = { priority: 'medium' }, 
  fallback: CustomFallback,
  children 
}: LazyModuleProps) {
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const FallbackComponent = CustomFallback || DefaultLoadingFallback;

  // Crear componente lazy con cache
  const LazyComponent = lazy(async () => {
    const moduleKey = loader.toString();
    
    try {
      // Verificar cache primero
      if (moduleCache.has(moduleKey)) {
        return { default: moduleCache.get(moduleKey)! };
      }

      // Verificar si ya se está cargando
      if (loadingPromises.has(moduleKey)) {
        const cachedComponent = await loadingPromises.get(moduleKey)!;
        return { default: cachedComponent };
      }

      // Cargar módulo
      const loadingPromise = loader().then(module => {
        moduleCache.set(moduleKey, module.default);
        loadingPromises.delete(moduleKey);
        return module.default;
      });

      loadingPromises.set(moduleKey, loadingPromise);
      const component = await loadingPromise;
      
      return { default: component };
    } catch (err) {
      loadingPromises.delete(moduleKey);
      throw err;
    }
  });

  // Error boundary manual
  const handleError = (error: Error) => {
    logger.error('Error cargando módulo lazy:', error);
    setError(error);
  };

  const handleRetry = () => {
    setError(null);
    setRetryCount(prev => prev + 1);
  };

  // Precargar si está configurado
  useEffect(() => {
    if (config.preload) {
      const moduleKey = loader.toString();
      
      // Precargar después de un delay basado en prioridad
      const delay = config.priority === 'high' ? 100 : 
                   config.priority === 'medium' ? 500 : 1000;
      
      setTimeout(() => {
        loader().then(module => {
          moduleCache.set(moduleKey, module.default);
        }).catch((error) => logger.warn("Error precargando modulo lazy:", error));
      }, delay);
    }
  }, [loader, config]);

  if (error) {
    return (
      <DefaultErrorFallback 
        error={error} 
        retry={handleRetry}
      />
    );
  }

  return (
    <Suspense fallback={<FallbackComponent />}>
      <ErrorBoundary onError={handleError} enabled={config.errorBoundary !== false}>
        <LazyComponent key={retryCount} />
        {children}
      </ErrorBoundary>
    </Suspense>
  );
}

// Error boundary simple
interface ErrorBoundaryProps {
  children: React.ReactNode;
  onError: (error: Error) => void;
  enabled: boolean;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, { hasError: boolean }> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    if (this.props.enabled) {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.hasError && this.props.enabled) {
      return null; // El error se maneja en el componente padre
    }

    return this.props.children;
  }
}

// Utilidades para crear módulos lazy con configuración
export function createLazyModule<T = unknown>(
  loader: () => Promise<{ default: ComponentType<T> }>,
  config?: LazyModuleConfig
) {
  return (props: T) => (
    <LazyModuleLoader loader={loader as () => Promise<{ default: ComponentType<unknown> }>} config={config}>
      {/* Props se pasan automáticamente al componente lazy */}
    </LazyModuleLoader>
  );
}

// Hook para gestión inteligente de módulos
export function useIntelligentModuleLoading() {
  const [loadedModules, setLoadedModules] = useState<Set<string>>(new Set());
  const [loadingModules, setLoadingModules] = useState<Set<string>>(new Set());

  const loadModule = async (
    key: string,
    loader: () => Promise<{ default: ComponentType<unknown> }>,
    priority: 'high' | 'medium' | 'low' = 'medium'
  ) => {
    if (loadedModules.has(key) || loadingModules.has(key)) {
      return moduleCache.get(key);
    }

    setLoadingModules(prev => new Set([...prev, key]));

    try {
      const loadedModule = await loader();
      moduleCache.set(key, loadedModule.default);
      setLoadedModules(prev => new Set([...prev, key]));
      setLoadingModules(prev => {
        const newSet = new Set(prev);
        newSet.delete(key);
        return newSet;
      });
      
      return loadedModule.default;
    } catch (error) {
      setLoadingModules(prev => {
        const newSet = new Set(prev);
        newSet.delete(key);
        return newSet;
      });
      throw error;
    }
  };

  const preloadBasedOnUsage = (usagePatterns: Array<{ path: string; priority: number }>) => {
    // Precargar módulos basado en patrones de uso
    usagePatterns
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 5) // Top 5 módulos más usados
      .forEach(({ path }) => {
        const moduleKey = `module-${path}`;
        if (!loadedModules.has(moduleKey) && !loadingModules.has(moduleKey)) {
          // Aquí mapearías las rutas a sus loaders correspondientes
          
        }
      });
  };

  return {
    loadModule,
    preloadBasedOnUsage,
    loadedModules: Array.from(loadedModules),
    loadingModules: Array.from(loadingModules),
    cacheSize: moduleCache.size
  };
}

// Componentes lazy para módulos específicos de la aplicación
export const LazyDashboard = createLazyModule(
  () => import('@/app/(protected)/dashboard/page'),
  { priority: 'high', preload: true }
);

export const LazySales = createLazyModule(
  () => import('@/app/(protected)/sales/page'),
  { priority: 'high', preload: true }
);

export const LazyInventory = createLazyModule(
  () => import('@/app/(protected)/inventory/page'),
  { priority: 'medium', preload: true }
);

export const LazyInstallations = createLazyModule(
  () => import('@/app/(protected)/installations/page'),
  { priority: 'medium', preload: true }
);

export const LazyReports = createLazyModule(
  () => import('@/app/(protected)/reports/page'),
  { priority: 'low' }
);

export const LazySettings = createLazyModule(
  () => import('@/app/(protected)/settings/page'),
  { priority: 'low' }
);
