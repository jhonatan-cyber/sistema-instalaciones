"use client"

import { AlertTriangle, RefreshCw } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"
import { toast } from "sonner"
import { useState } from "react"

interface PermissionsUpdatedNoticeProps {
  message?: string
  onPermissionsRefreshed?: () => void
}

export function PermissionsUpdatedNotice({ 
  message = "Tus permisos han sido actualizados recientemente",
  onPermissionsRefreshed
}: PermissionsUpdatedNoticeProps) {
  const { refreshPermissions } = usePermissions()
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefreshPermissions = async () => {
    setIsRefreshing(true)
    try {
      const success = await refreshPermissions()
      if (success) {
        toast.success("Permisos actualizados correctamente")
        onPermissionsRefreshed?.()
      } else {
        toast.error("Error al actualizar permisos. Intenta cerrar sesión y volver a iniciar.")
      }
    } catch (error) {
      toast.error("Error al actualizar permisos")
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <Alert className="border-amber-200 bg-amber-50">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="text-amber-800">Permisos Actualizados</AlertTitle>
      <AlertDescription className="text-amber-700 space-y-3">
        <p>{message}. Puedes actualizar tus permisos sin cerrar sesión.</p>
        <Button 
          onClick={handleRefreshPermissions}
          disabled={isRefreshing}
          variant="outline"
          size="sm"
          className="border-amber-300 text-amber-800 hover:bg-amber-100"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Actualizando...' : 'Actualizar Permisos'}
        </Button>
      </AlertDescription>
    </Alert>
  )
}