import { Loader2 } from "lucide-react";

interface PermissionsLoadingProps {
  message?: string;
}

export function PermissionsLoading({ message = "Cargando..." }: PermissionsLoadingProps) {
  return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}
