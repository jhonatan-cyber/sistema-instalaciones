import { Shield, CheckCircle2, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Role } from "@/lib/types";

interface PermissionsHeaderProps {
  roles: Role[];
  selectedRole: string;
  onRoleChange: (role: string) => void;
  onSave: () => void;
  isSaving: boolean;
  permissionsCount: number;
  totalPermissions: number;
  roleDescription?: string;
  onSelectAll: () => void;
}

export function PermissionsHeader({
  roles,
  selectedRole,
  onRoleChange,
  onSave,
  isSaving,
  permissionsCount,
  totalPermissions,
  roleDescription,
  onSelectAll,
}: PermissionsHeaderProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle>Asignar Permisos</CardTitle>
            <CardDescription>
              Selecciona un rol y marca las acciones específicas que podrá
              realizar en cada módulo
            </CardDescription>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Select value={selectedRole} onValueChange={onRoleChange}>
              <SelectTrigger className="w-full rounded-full">
                <SelectValue placeholder="Seleccionar rol" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.name}>
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      <span className="capitalize">{role.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={onSave}
              disabled={!selectedRole || isSaving}
              className="bg-green-600 hover:bg-green-700 w-full sm:w-auto rounded-full"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      {selectedRole && (
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4">
            <div>
              <p className="text-sm font-medium">
                {permissionsCount} de {totalPermissions} permisos seleccionados
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {roleDescription || "Sin descripción"}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onSelectAll}
              className="w-full sm:w-auto rounded-full"
            >
              {permissionsCount === totalPermissions
                ? "Deseleccionar todos"
                : "Seleccionar todos"}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
