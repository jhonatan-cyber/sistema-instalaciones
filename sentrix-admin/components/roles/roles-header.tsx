"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

interface RolesHeaderProps {
  onCreateRole: () => void;
}

export function RolesHeader({ onCreateRole }: RolesHeaderProps) {
  const { hasPermission } = useAuth();

  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Roles</h1>
        <p className="text-muted-foreground">
          Gestiona los roles del sistema y sus permisos
        </p>
      </div>
      {hasPermission("roles", "create") && (
        <Button onClick={onCreateRole} className="rounded-full w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Rol
        </Button>
      )}
    </div>
  );
}