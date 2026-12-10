interface PermissionsEmptyStateProps {
  message?: string;
}

export function PermissionsEmptyState({ 
  message = "Selecciona un rol para gestionar sus permisos" 
}: PermissionsEmptyStateProps) {
  return (
    <div className="flex items-center justify-center h-48 sm:h-64 text-muted-foreground">
      <p className="text-sm sm:text-base text-center">{message}</p>
    </div>
  );
}
