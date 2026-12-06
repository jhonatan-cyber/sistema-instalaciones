import { Shield } from "lucide-react"

interface NoPermissionProps {
  message?: string
  module?: string
}

export function NoPermission({ 
  message = "No tienes permisos para ver esta página.",
  module 
}: NoPermissionProps) {
  const displayMessage = module 
    ? `No tienes permisos para acceder a ${module}.` 
    : message

  return (
    <div className="flex items-center justify-center h-48 sm:h-64 px-4">
      <div className="text-center space-y-3 sm:space-y-4 max-w-md">
        <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 bg-muted rounded-full flex items-center justify-center">
          <Shield className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-muted-foreground">Sin acceso</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">{displayMessage}</p>
        </div>
      </div>
    </div>
  )
}