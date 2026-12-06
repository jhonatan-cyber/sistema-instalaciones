"use client"

import { Info } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface PermissionsSyncNoticeProps {
  synchronizedPermissions?: string[]
}

export function PermissionsSyncNotice({ synchronizedPermissions = [] }: PermissionsSyncNoticeProps) {
  if (synchronizedPermissions.length === 0) {
    return null
  }

  return (
    <Alert className="border-blue-200 bg-blue-50">
      <Info className="h-4 w-4 text-blue-600" />
      <AlertTitle className="text-blue-800">Permisos Sincronizados Automáticamente</AlertTitle>
      <AlertDescription className="text-blue-700">
        <p className="mb-2">
          Los siguientes permisos se agregaron automáticamente para mantener la consistencia entre 
          los módulos de inventario y productos:
        </p>
        <ul className="list-disc list-inside space-y-1">
          {synchronizedPermissions.map((permission) => (
            <li key={permission} className="text-sm font-mono">
              {permission}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm">
          Esto asegura que el usuario tenga acceso completo y consistente al módulo de inventario.
        </p>
      </AlertDescription>
    </Alert>
  )
}