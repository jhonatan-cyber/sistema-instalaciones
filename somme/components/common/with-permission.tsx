import { ComponentType } from "react"
import { usePermissions } from "@/hooks/use-permissions"
import { NoPermission } from "./no-permission"

interface WithPermissionOptions {
  module: string
  action?: string
  fallback?: ComponentType
  message?: string
}

/**
 * HOC para proteger componentes con permisos
 */
export function withPermission<P extends object>(
  WrappedComponent: ComponentType<P>,
  options: WithPermissionOptions
) {
  const { module, action = "view", fallback: Fallback, message } = options

  return function PermissionProtectedComponent(props: P) {
    const { can } = usePermissions()

    if (!can(module, action)) {
      if (Fallback) {
        return <Fallback />
      }
      return <NoPermission message={message} />
    }

    return <WrappedComponent {...props} />
  }
}

/**
 * Hook para proteger componentes condicionalmente
 */
export function usePermissionGuard(module: string, action: string = "view") {
  const { can } = usePermissions()
  
  return {
    hasAccess: can(module, action),
    PermissionGuard: ({ children, fallback }: { 
      children: React.ReactNode
      fallback?: React.ReactNode 
    }) => {
      if (!can(module, action)) {
        return fallback || <NoPermission />
      }
      return <>{children}</>
    }
  }
}