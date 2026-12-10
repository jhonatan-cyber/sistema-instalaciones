"use client"

import React, { Component, ReactNode } from 'react';
import { logger } from "@/lib/server/logger";
import { toast } from 'sonner';
interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

// Componente de error boundary optimizado para móviles
export class MobileErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo
    });

    // Logging detallado en desarrollo
    if (process.env.NODE_ENV === 'development') {
      logger.error('🚨 Error Boundary - Error capturado');
      logger.error('Error:', error);
      logger.error('Error Info:', errorInfo);
      logger.error('Stack:', error.stack);
    }

    if (process.env.NODE_ENV === 'production') {
      logger.error('Error en producción:', error.message);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  private handleReportError = () => {
    const error = this.state.error;
    const errorInfo = this.state.errorInfo;
    const details = [
      `Error: ${error?.message ?? 'Desconocido'}`,
      error?.stack && `Stack:\n${error.stack}`,
      errorInfo?.componentStack && `Component Stack:${errorInfo.componentStack}`,
    ].filter(Boolean).join('\n\n');

    navigator.clipboard.writeText(details).then(
      () => toast.success('Error copiado al portapapeles. Pégalo en el canal de soporte.'),
      () => toast.error('No se pudo copiar el error automáticamente.'),
    );
  };

  render() {
    if (this.state.hasError) {
      // Si se proporciona un fallback personalizado, usarlo
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // UI de error optimizada para móviles
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50 dark:bg-gray-900">
          <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center">
            {/* Icono de error */}
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>

            {/* Título */}
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              ¡Ups! Algo salió mal
            </h1>

            {/* Mensaje de error */}
            <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm leading-relaxed">
              Ha ocurrido un error inesperado. Nuestros desarrolladores han sido notificados.
            </p>

            {/* Información de error en desarrollo */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <div className="bg-gray-100 dark:bg-gray-700 rounded p-3 mb-4 text-left">
                <p className="text-xs font-mono text-gray-800 dark:text-gray-200 mb-2">
                  <strong>Error:</strong> {this.state.error.message}
                </p>
                {this.state.error.stack && (
                  <details className="text-xs">
                    <summary className="cursor-pointer text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
                      Ver stack trace
                    </summary>
                    <pre className="mt-2 text-xs font-mono text-red-600 dark:text-red-400 whitespace-pre-wrap overflow-auto max-h-32">
                      {this.state.error.stack}
                    </pre>
                  </details>
                )}
              </div>
            )}

{/* Botones de acción */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={this.handleRetry}
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm"
                >
                  Intentar nuevamente
                </button>

                <button
                  onClick={this.handleReportError}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm"
                >
                  Reportar error
                </button>
              </div>

              {/* Información adicional */}
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
                Si el problema persiste, intenta reiniciar la aplicación.
              </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook para usar error boundary de forma programática
export function useErrorHandler() {
  return (error: Error, errorInfo?: React.ErrorInfo) => {
    logger.error("Error manejado programáticamente", {
      message: error.message,
      stack: error.stack,
      errorInfo,
    });

    // Aquí podríamos integrar con servicios de error reporting
    // Sentry.captureException(error, { contexts: { react: errorInfo } });
  };
}

// HOC para envolver componentes con error boundary
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode
) {
  const WrappedComponent = (props: P) => (
    <MobileErrorBoundary fallback={fallback}>
      <Component {...props} />
    </MobileErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}
