import { ReactElement, cloneElement } from "react"
import { usePermissions } from "@/hooks/use-permissions"

interface PermissionWrapperProps {
  module: string
  children: ReactElement
  fallback?: ReactElement
}

/**
 * Componente que envuelve automáticamente otros componentes con permisos
 * Inyecta las props canEdit, canDelete, canToggleStatus basadas en los permisos del usuario
 */
export function PermissionWrapper({ 
  module, 
  children, 
  fallback 
}: PermissionWrapperProps) {
  const { 
    canView, 
    canEdit, 
    canDelete, 
    canActivate, 
    canDeactivate, 
    canViewDetails,
    canToggleStatus 
  } = usePermissions()

  // Si no tiene permisos para ver, mostrar fallback o null
  if (!canView(module)) {
    return fallback || null
  }

  // Inyectar props de permisos al componente hijo
  const enhancedProps = {
    canEdit: canEdit(module),
    canDelete: canDelete(module),
    canActivate: canActivate(module),
    canDeactivate: canDeactivate(module),
    canViewDetails: canViewDetails(module),
    canToggleStatus: canToggleStatus(module),
  }

  return cloneElement(children, enhancedProps)
}

/**
 * Hook para obtener props de permisos para un módulo específico
 */
export function usePermissionProps(module: string) {
  const { 
    canView, 
    canEdit, 
    canDelete, 
    canActivate, 
    canDeactivate, 
    canViewDetails,
    canToggleStatus 
  } = usePermissions()

  return {
    hasAccess: canView(module),
    canEdit: canEdit(module),
    canDelete: canDelete(module),
    canActivate: canActivate(module),
    canDeactivate: canDeactivate(module),
    canViewDetails: canViewDetails(module),
    canToggleStatus: canToggleStatus(module),
  }
}